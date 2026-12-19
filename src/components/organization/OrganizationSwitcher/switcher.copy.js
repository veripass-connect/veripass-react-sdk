import { merge } from '../../auth/access/shared/access.copy.js';

/**
 * Texts of the organization switcher, per locale. A host picks the language with the `locale` prop
 * (`en` by default) and replaces any text with `ui.copy`, by the same keys. `{name}` marks are filled
 * by `fill`: `{organization}` is the organization the text is about, `{active}` the one the person is
 * in, `{count}` a number.
 */
export const SWITCHER_COPY = {
  en: {
    switchOrganization: 'Change organization',
    triggerCondensed: 'Organization: {organization}. Change',
    organizations: 'Organizations',
    searchOrganizations: 'Search organizations',
    current: 'Current',
    recent: 'Recent',
    all: 'All',
    allCount: 'All ({count})',
    manage: 'Manage',
    noOrganizations: 'No organization has that name.',
    noneYet: 'There are no organizations yet.',
    loading: 'Loading your organizations',
    changing: 'Changing to {organization}',
    switchFailed: 'We could not change to {organization}. You are still in {active}.',
    loadFailed: 'We could not load the organizations. Close this and try again.',
    createOrganization: 'Create an organization',
    seeAll: 'See all my organizations',
    pendingIn: '{count} pending',
    defaultOrganization: 'Organization',
    defaultRole: 'Member',
    myAccount: 'My account',
    adminModes: 'Where you work as an administrator',
    globalAdministratorRole: 'Global administrator',
    globalMode: 'Global',
    globalModeDescription: 'Work across every organization',
    fixedMode: 'Fixed context',
    fixedModeDescription: 'Work inside one organization',
    fixedContextLabel: 'Fixed context',
  },
  es: {
    switchOrganization: 'Cambiar de organización',
    triggerCondensed: 'Organización: {organization}. Cambiar',
    organizations: 'Organizaciones',
    searchOrganizations: 'Buscar organización',
    current: 'Actual',
    recent: 'Recientes',
    all: 'Todas',
    allCount: 'Todas ({count})',
    manage: 'Gestionar',
    noOrganizations: 'Ninguna organización se llama así.',
    noneYet: 'Aún no hay organizaciones.',
    loading: 'Cargando tus organizaciones',
    changing: 'Cambiando a {organization}',
    switchFailed: 'No pudimos cambiar a {organization}. Sigues en {active}.',
    loadFailed: 'No pudimos cargar las organizaciones. Cierra esto e inténtalo de nuevo.',
    createOrganization: 'Crear una organización',
    seeAll: 'Ver todas mis organizaciones',
    pendingIn: '{count} pendientes',
    defaultOrganization: 'Organización',
    defaultRole: 'Miembro',
    myAccount: 'Mi cuenta',
    adminModes: 'Dónde trabajas como administrador',
    globalAdministratorRole: 'Administrador global',
    globalMode: 'Global',
    globalModeDescription: 'Trabajar en todas las organizaciones',
    fixedMode: 'Contexto fijo',
    fixedModeDescription: 'Trabajar dentro de una organización',
    fixedContextLabel: 'Contexto fijo',
  },
};

/** The texts of a locale with the host's replacements on top. Keys the SDK does not know are ignored. */
export function switcherCopyOf({ locale = 'en', copy = null } = {}) {
  const base = SWITCHER_COPY[locale] || SWITCHER_COPY[String(locale || '').slice(0, 2)] || SWITCHER_COPY.en;

  return merge(base, copy);
}
