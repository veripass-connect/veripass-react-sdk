/**
 * What a role allows, asked to the service: the catalog of permissions is asked once and kept, and
 * a role an organization created adds one request for its own claims.
 */
import { LOAD_STATES, isRefused, itemsOf } from './people-flow.js';
import { permissionNamesOf } from '../manager/user-access-map.js';

/**
 * @param {{ claimService: Object }} services
 * @returns {Function} `({ roleId, slug })` answers `{ state, names, titles }`.
 */
export function permissionsLoaderOf(services) {
  let catalogs = null;

  return async ({ roleId, slug }) => {
    if (!catalogs) {
      const answer = await services.claimService.getByParameters({ queryselector: 'catalogs' });

      if (!answer?.success) {
        return { state: isRefused(answer) ? LOAD_STATES.refused : LOAD_STATES.failed, names: [], titles: {} };
      }

      catalogs = answer.result;
    }

    const isBuiltIn = Array.isArray(catalogs?.role_permissions?.[slug]);
    const claims = isBuiltIn ? null : await services.claimService.getByParameters({ queryselector: 'role-id', search: roleId });

    if (claims && !itemsOf(claims)) {
      return { state: isRefused(claims) ? LOAD_STATES.refused : LOAD_STATES.failed, names: [], titles: {} };
    }

    return {
      state: LOAD_STATES.ready,
      names: permissionNamesOf({ slug, catalogs, claims: itemsOf(claims) || [] }),
      titles: catalogs?.permissions || {},
    };
  };
}
