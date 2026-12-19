import { useCallback, useMemo, useRef, useState } from 'react';

import { ACTION_OUTCOMES, readActionAnswer, readList } from '@components/security/account/shared/security-flow';
import { useSecurityList } from '@components/security/account/shared/useSecurityBase.hook';

import { keyPayloadOf, readChoices, readProductKeys } from '../shared/organization-applications-flow';

export const KEY_VIEWS = Object.freeze({ create: 'create', created: 'created', revoke: 'revoke' });

const CLOSED = Object.freeze({ view: null, key: '', kind: '', target: null, isBusy: false, error: false });
const NO_CHOICES = Object.freeze({ isReady: false, projects: [], products: [] });

/**
 * The keys that identify the products of an organization to the service. A key is shown once;
 * creating and revoking ask for a recent proof. A key is never rotated: a new one replaces it.
 *
 * @param {Object} args `services`, `guard`, `organizationId`, `locale` (see `useOrganizationClients`).
 * @param {Function} [args.onChanged] Called with `'created'` or `'revoked'`.
 */
export function useOrganizationKeys({ services, guard, organizationId, locale = 'en', onChanged = null }) {
  const load = useCallback(
    () => services.apiKeyService.list({ queryselector: 'organization-id', search: organizationId, exclude_status: 'deleted' }),
    [services, organizationId],
  );
  const list = useSecurityList(load);
  const [dialog, setDialog] = useState(CLOSED);
  const [choices, setChoices] = useState(NO_CHOICES);
  const areChoicesAsked = useRef(false);
  const keys = useMemo(() => readProductKeys(list.items, { locale }), [list.items, locale]);

  /** The projects and the products a key can belong to, asked the first time the dialog opens. */
  const loadChoices = useCallback(async () => {
    if (areChoicesAsked.current) {
      return;
    }

    areChoicesAsked.current = true;

    const query = { queryselector: 'organization-id', search: organizationId, exclude_status: 'deleted' };
    const [projects, products] = await Promise.all([
      services.projectService.getByParameters(query),
      services.productService.getByParameters(query),
    ]);

    setChoices({
      isReady: true,
      projects: readChoices(readList(projects).items),
      products: readChoices(readList(products).items),
    });
  }, [services, organizationId]);

  const close = useCallback(() => setDialog(CLOSED), []);
  const openCreate = useCallback(() => {
    setDialog({ ...CLOSED, view: KEY_VIEWS.create });
    loadChoices();
  }, [loadChoices]);
  const openRevoke = useCallback((target) => setDialog({ ...CLOSED, view: KEY_VIEWS.revoke, target }), []);

  const create = useCallback(
    async (draft) => {
      setDialog((current) => ({ ...current, isBusy: true, error: false }));

      const answer = await guard(() => services.apiKeyService.issue(keyPayloadOf({ draft, organizationId })));

      if (answer?.isCancelled) {
        setDialog((current) => ({ ...current, isBusy: false }));
        return;
      }

      const read = readActionAnswer(answer);

      if (read.outcome !== ACTION_OUTCOMES.done || !read.result?.key) {
        setDialog((current) => ({ ...current, isBusy: false, error: true }));
        return;
      }

      setDialog({ ...CLOSED, view: KEY_VIEWS.created, key: read.result.key, kind: draft.kind });
      await list.reload();
      onChanged?.('created');
    },
    [services, guard, list, organizationId, onChanged],
  );

  const revoke = useCallback(async () => {
    const target = dialog.target;

    if (!target) {
      return;
    }

    setDialog((current) => ({ ...current, isBusy: true, error: false }));

    const answer = await guard(() => services.apiKeyService.revoke({ id: target.id }));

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

  return { state: list.state, keys, choices, dialog, openCreate, openRevoke, create, revoke, close, reload: list.reload };
}
