import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { ACTION_OUTCOMES, readActionAnswer, readList } from '@components/security/account/shared/security-flow';
import { useSecurityList } from '@components/security/account/shared/useSecurityBase.hook';

import {
  RULE_OUTCOMES,
  newRule,
  readRule,
  readRuleAnswer,
  readRuleCatalogs,
  rulePayloadOf,
} from '../shared/organization-security-flow';

export const RULE_VIEWS = Object.freeze({ record: 'record', remove: 'remove' });
export const RULE_ERRORS = Object.freeze({ lockOut: 'lock_out', refused: 'refused', failed: 'failed' });

const ROLE_PAGE = 100;
const CLOSED = Object.freeze({ view: null, rule: null, isBusy: false, error: '' });
const NO_CATALOGS = Object.freeze({ ok: false, devices: [], risks: [], methods: [], maxRules: 0 });
const NO_CHOICES = Object.freeze({ roles: [], permissions: [] });

const errorOf = (outcome) =>
  ({ [RULE_OUTCOMES.lockOut]: RULE_ERRORS.lockOut, [RULE_OUTCOMES.refused]: RULE_ERRORS.refused })[outcome] || RULE_ERRORS.failed;

/**
 * The access rules of an organization: the list, adding one, changing it, switching it and
 * deleting it. A rule only restricts; the service refuses one that would lock out its author.
 *
 * @param {Object} args `services`, `guard`, `organizationId` (see `useOrganizationProviders`).
 * @param {Function} [args.onChanged] Called with `'added'`, `'saved'`, `'switched'` or `'removed'`.
 */
export function useOrganizationRules({ services, guard, organizationId, onChanged = null }) {
  const load = useCallback(
    () => services.accessRuleService.get({ queryselector: 'organization-id', search: organizationId }),
    [services, organizationId],
  );
  const list = useSecurityList(load);
  const [catalogs, setCatalogs] = useState(NO_CATALOGS);
  const [choices, setChoices] = useState(NO_CHOICES);
  const [dialog, setDialog] = useState(CLOSED);
  const [switching, setSwitching] = useState({ id: '', hasFailed: false });
  const areChoicesAsked = useRef(false);
  const rules = useMemo(() => list.items.map(readRule), [list.items]);
  const isFull = catalogs.maxRules > 0 && rules.length >= catalogs.maxRules;

  useEffect(() => {
    let isAlive = true;

    areChoicesAsked.current = false;
    setChoices(NO_CHOICES);
    services.accessRuleService.get({ queryselector: 'catalogs', organization_id: organizationId }).then((answer) => {
      if (isAlive) {
        setCatalogs(readRuleCatalogs(answer));
      }
    });

    return () => {
      isAlive = false;
    };
  }, [services, organizationId]);

  /** The roles and the permissions a rule can be narrowed to, asked the first time a record opens. */
  const loadChoices = useCallback(async () => {
    if (areChoicesAsked.current) {
      return;
    }

    areChoicesAsked.current = true;

    const [roles, permissions] = await Promise.all([
      services.roleService.getByParameters({ queryselector: 'organization-id', search: organizationId, pageSize: ROLE_PAGE }),
      services.claimService.getByParameters({ queryselector: 'catalogs', organization_id: organizationId }),
    ]);

    setChoices({
      roles: readList(roles)
        .items.filter((role) => role.slug)
        .map((role) => ({ value: role.slug, label: role.name || role.title || role.slug })),
      permissions: Object.values(permissions?.result?.permissions || {})
        .filter((permission) => permission?.name && !permission.deprecated)
        .map((permission) => ({ value: permission.name, label: permission.title || permission.name })),
    });
  }, [services, organizationId]);

  const close = useCallback(() => setDialog(CLOSED), []);
  const openRemove = useCallback((rule) => setDialog({ ...CLOSED, view: RULE_VIEWS.remove, rule }), []);
  const open = useCallback(
    (rule = null) => {
      setDialog({ ...CLOSED, view: RULE_VIEWS.record, rule: rule || newRule() });
      loadChoices();
    },
    [loadChoices],
  );

  const send = useCallback(
    (rule) => {
      const payload = rulePayloadOf({ rule, organizationId });

      return guard(() => (rule.id ? services.accessRuleService.update(payload) : services.accessRuleService.create(payload)));
    },
    [services, guard, organizationId],
  );

  const save = useCallback(
    async (rule) => {
      setDialog((current) => ({ ...current, isBusy: true, error: '' }));

      const answer = await send(rule);

      if (answer?.isCancelled) {
        setDialog((current) => ({ ...current, isBusy: false }));
        return false;
      }

      const read = readRuleAnswer(answer);

      if (read.outcome !== RULE_OUTCOMES.done) {
        setDialog((current) => ({ ...current, isBusy: false, error: errorOf(read.outcome) }));
        return false;
      }

      setDialog(CLOSED);
      await list.reload();
      onChanged?.(rule.id ? 'saved' : 'added');

      return true;
    },
    [send, list, onChanged],
  );

  /** Switching a rule from the list sends the whole rule with the switch moved. */
  const switchRule = useCallback(
    async (rule, isOn) => {
      setSwitching({ id: rule.id, hasFailed: false });

      const answer = await send({ ...rule, isOn });

      if (answer?.isCancelled) {
        setSwitching({ id: '', hasFailed: false });
        return;
      }

      const hasFailed = readRuleAnswer(answer).outcome !== RULE_OUTCOMES.done;

      setSwitching({ id: '', hasFailed });

      if (hasFailed) {
        return;
      }

      await list.reload();
      onChanged?.('switched');
    },
    [send, list, onChanged],
  );

  const remove = useCallback(async () => {
    const target = dialog.rule;

    if (!target) {
      return;
    }

    setDialog((current) => ({ ...current, isBusy: true, error: '' }));

    const answer = await guard(() => services.accessRuleService.remove({ id: target.id }));

    if (answer?.isCancelled) {
      setDialog((current) => ({ ...current, isBusy: false }));
      return;
    }

    if (readActionAnswer(answer).outcome !== ACTION_OUTCOMES.done) {
      setDialog((current) => ({ ...current, isBusy: false, error: RULE_ERRORS.failed }));
      return;
    }

    setDialog(CLOSED);
    await list.reload();
    onChanged?.('removed');
  }, [services, guard, list, dialog.rule, onChanged]);

  return {
    state: list.state,
    rules,
    catalogs,
    choices,
    isFull,
    dialog,
    switching,
    open,
    openRemove,
    save,
    switchRule,
    remove,
    close,
    reload: list.reload,
  };
}
