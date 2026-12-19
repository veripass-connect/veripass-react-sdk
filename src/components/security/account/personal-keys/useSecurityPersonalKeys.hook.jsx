import { useCallback, useMemo, useState } from 'react';

import { ACTION_OUTCOMES, LIST_STATES, readActionAnswer, readKeyOptions, readPersonalKey } from '../shared/security-flow';
import { useSecurityBase, useSecurityList } from '../shared/useSecurityBase.hook';

export const KEY_VIEWS = Object.freeze({ create: 'create', created: 'created', revoke: 'revoke' });

const NO_OPTIONS = Object.freeze({
  state: LIST_STATES.loading,
  organizations: [],
  scopes: [],
  lifetime: { defaultDays: 90, maxDays: 365 },
  organizationId: '',
});
const CLOSED = Object.freeze({
  view: null,
  options: NO_OPTIONS,
  key: '',
  organizationName: '',
  target: null,
  isBusy: false,
  error: false,
});

/**
 * The personal keys of the signed-in person: the list, creating one (shown once) and revoking one.
 * Creating asks for a recent proof; a revoked key stops working at once.
 *
 * @param {Object} args `services`, `apiKey`, `environment`, `proof` (see `useSecurityBase`).
 * @param {Function} [args.onChanged] Called with `'created'` or `'revoked'` once the list changed.
 */
export function useSecurityPersonalKeys({ onChanged = null, ...args } = {}) {
  const { services, guard, proofDialog } = useSecurityBase(args);
  const load = useCallback(() => services.personalApiKeyService.get({ queryselector: 'mine' }), [services]);
  const list = useSecurityList(load);
  const [dialog, setDialog] = useState(CLOSED);
  const keys = useMemo(() => list.items.map(readPersonalKey), [list.items]);

  const loadOptions = useCallback(
    async (organizationId = '') => {
      const options = readKeyOptions(
        await services.personalApiKeyService.get({
          queryselector: 'options',
          ...(organizationId ? { organization_id: organizationId } : {}),
        }),
      );
      const chosen = organizationId || options.organizations[0]?.value || '';

      setDialog((current) =>
        current.view === KEY_VIEWS.create
          ? {
              ...current,
              options: { ...options, state: options.ok ? LIST_STATES.ready : LIST_STATES.failed, organizationId: chosen },
            }
          : current,
      );
    },
    [services],
  );

  const close = useCallback(() => setDialog(CLOSED), []);
  const openRevoke = useCallback((key) => setDialog({ ...CLOSED, view: KEY_VIEWS.revoke, target: key }), []);
  const openCreate = useCallback(() => {
    setDialog({ ...CLOSED, view: KEY_VIEWS.create });
    loadOptions();
  }, [loadOptions]);

  /** The permissions a key may get depend on the organization: they are asked again when it changes. */
  const chooseOrganization = useCallback(
    (organizationId) => {
      setDialog((current) => ({
        ...current,
        options: { ...current.options, organizationId, scopes: [], state: LIST_STATES.loading },
      }));
      loadOptions(organizationId);
    },
    [loadOptions],
  );

  const create = useCallback(
    async ({ name, organizationId, scopes, days }) => {
      setDialog((current) => ({ ...current, isBusy: true, error: false }));

      const answer = await guard(() =>
        services.personalApiKeyService.create({ name, scopes, organization_id: organizationId, expires_in_days: days }),
      );

      if (answer?.isCancelled) {
        setDialog((current) => ({ ...current, isBusy: false }));
        return;
      }

      const read = readActionAnswer(answer);

      if (read.outcome !== ACTION_OUTCOMES.done || !read.result?.key) {
        setDialog((current) => ({ ...current, isBusy: false, error: true }));
        return;
      }

      setDialog((current) => ({
        ...CLOSED,
        view: KEY_VIEWS.created,
        key: read.result.key,
        organizationName:
          current.options.organizations.find((organization) => organization.value === organizationId)?.label || '',
      }));
      await list.reload();
      onChanged?.('created');
    },
    [services, guard, list, onChanged],
  );

  const revoke = useCallback(async () => {
    const target = dialog.target;

    if (!target) {
      return;
    }

    setDialog((current) => ({ ...current, isBusy: true, error: false }));

    const answer = await guard(() => services.personalApiKeyService.remove({ id: target.id }));

    if (answer?.isCancelled) {
      setDialog((current) => ({ ...current, isBusy: false }));
      return;
    }

    if (readActionAnswer(answer).outcome !== ACTION_OUTCOMES.done) {
      setDialog((current) => ({ ...current, isBusy: false, error: true }));
      return;
    }

    setDialog(CLOSED);
    await list.reload();
    onChanged?.('revoked');
  }, [services, guard, list, dialog.target, onChanged]);

  return {
    state: list.state,
    keys,
    dialog,
    openCreate,
    chooseOrganization,
    create,
    openRevoke,
    revoke,
    close,
    reload: list.reload,
    proofDialog,
  };
}
