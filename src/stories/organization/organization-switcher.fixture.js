import { RECENTS_STORAGE_KEY } from '@components/organization/OrganizationSwitcher/switcher-recents';

/**
 * Stands in for the session and the services of the organization switcher: every call is answered
 * from a script and written down, so a story reaches any state without a backend. Stories only.
 */
const wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

export const ok = (result) => ({ success: true, status: 200, result });
export const refused = (status, message = '') => ({ success: false, status, message, result: null });
/** An answer that never comes: the screen stays where a request left it. */
export const NEVER = new Promise(() => {});

export const PERSON_ID = 'usr-story';
export const HOST = { id: 'org-host', profile: { display_name: 'Nova' } };

export const ACME = { id: 'org-acme', name: 'Acme S.A.S.', role: 'Administrator' };
export const ANDINA = { id: 'org-andina', name: 'Andina Logística', role: 'Member' };
export const BOREAL = { id: 'org-boreal', name: 'Boreal Estudio' };
export const CONDOR = { id: 'org-condor', name: 'Cóndor Pagos', role: 'Member' };
export const NOVA_SALUD = { id: 'org-nova', name: 'Nova Salud', role: 'Administrator' };
export const ACME_LABS = { id: 'org-acme-labs', name: 'Acme Labs' };
export const ACME_COLOMBIA = { id: 'org-acme-colombia', name: 'Acme Colombia' };
/** Links the service should not send and the switcher must not list. */
export const DELETED = { id: 'org-deleted', name: 'Zafiro Cerrada', status: 'deleted' };
export const SWITCHED_OFF = { id: 'org-off', name: 'Yunque Inactiva', status: 'inactive' };

export const FIVE = [NOVA_SALUD, CONDOR, DELETED, BOREAL, ACME, SWITCHED_OFF, ANDINA];
export const FIVE_NAMES = [ACME, ANDINA, BOREAL, CONDOR, NOVA_SALUD].map((organization) => organization.name);

const STEMS = ['Andina', 'Boreal', 'Cóndor', 'Delta', 'Éter', 'Faro', 'Glaciar', 'Horizonte', 'Índigo', 'Jade'];

/** Acme and 49 more, in no order, to try a long list. `org-12` is "Boreal 2". */
export const fiftyOrganizations = () => [
  ...Array.from({ length: 49 }, (unused, index) => ({
    id: `org-${index + 1}`,
    name: `${STEMS[index % STEMS.length]} ${Math.floor(index / STEMS.length) + 1}`,
  })).reverse(),
  ACME,
];

const linkOf = ({ id, name, role = '', status = 'active', logo = '' }) => ({
  id: `membership-${id}`,
  organization_id: id,
  status: { name: status },
  context: {
    organization: { profile: { display_name: name, ...(logo ? { logo_url: logo } : {}) } },
    ...(role ? { role: { name: role } } : {}),
  },
});

/** The session of a person, as the service sends it. */
export const sessionOf = ({ organizations = FIVE, activeId = ACME.id } = {}) => ({
  identity: PERSON_ID,
  token: 'story-access-token',
  payload: { app_id: 'app-host', organization_id: activeId, roles: [], profile: { display_name: 'Laura Gómez' } },
  host_organization: HOST,
  memberships: {
    active: { id: `membership-${activeId}`, organization_id: activeId, is_host_context: activeId === HOST.id },
    items: organizations.map(linkOf),
  },
});

export const SWITCHED_SESSION = sessionOf({ activeId: NOVA_SALUD.id });

/** What a host administrator gets when listing the organizations of the app: two to work in and three not to list. */
export const ADMIN_LINKS = [
  { organization_id: 'org-zeta', organization: { identity: 'zeta-id', slug: 'zeta', display_name: 'Zeta Logistics' } },
  { organization_id: 'org-alpha', organization: { identity: 'alpha-id', slug: 'alpha', display_name: 'Alpha Foods' } },
  {
    organization_id: 'org-unlinked',
    status: { name: 'deleted' },
    organization: { identity: 'unlinked-id', slug: 'unlinked', display_name: 'Unlinked Works' },
  },
  { organization_id: 'org-erased', organization: null },
  { organization_id: HOST.id, organization: { identity: 'host-id', slug: 'nova', display_name: 'Nova' } },
];

const DEFAULTS = {
  switchContext: ok(SWITCHED_SESSION),
  organizations: ok({ items: ADMIN_LINKS }),
};

/**
 * The services of a story. `script` replaces the answer of a call by name (`switchContext`,
 * `organizations`) with an answer or a function of what was sent and of the attempt; `delay` is how
 * long each takes. `calls` keeps what the switcher sent.
 */
export function switcherServices(script = {}) {
  const calls = [];
  const attempts = {};
  const answer = async (name, payload) => {
    attempts[name] = (attempts[name] || 0) + 1;

    const attempt = attempts[name];
    const read = (scripted) => (typeof scripted === 'function' ? scripted(payload, attempt) : scripted);

    calls.push({ name, payload });
    await wait(script.delay ?? 120);

    const scripted = read(script[name]);

    return scripted === undefined ? read(DEFAULTS[name]) : scripted;
  };

  return {
    calls,
    /** Forgets what was sent, before a story draws again. */
    reset() {
      calls.length = 0;
      Object.keys(attempts).forEach((name) => delete attempts[name]);
    },
    authService: { switchContext: (payload) => answer('switchContext', payload) },
    organizationApplicationService: { getByParameters: (payload) => answer('organizations', payload) },
  };
}

export const callsOf = (services, name) => services.calls.filter((call) => call.name === name).map((call) => call.payload);

/** What the browser remembers of the person, as the switcher keeps it. */
export const readRecents = () => JSON.parse(window.localStorage.getItem(RECENTS_STORAGE_KEY));

export function rememberRecents(organizationIds = null) {
  window.localStorage.removeItem(RECENTS_STORAGE_KEY);

  if (organizationIds) {
    window.localStorage.setItem(RECENTS_STORAGE_KEY, JSON.stringify({ version: 1, people: { [PERSON_ID]: organizationIds } }));
  }
}

/** A logo that needs no network. */
export const LOGO =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28"><rect width="28" height="28" fill="#0f5f59"/></svg>',
  );
