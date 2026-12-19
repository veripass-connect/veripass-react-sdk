/**
 * Stands in for the services of the screens where a person starts in an organization: every call is
 * answered from a script and written down, so a story reaches any state without a backend. Stories only.
 */
const wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

export const ok = (result) => ({ success: true, status: 200, result });
export const refused = (status, message = '') => ({ success: false, status, message, result: null });
export const TIMEOUT = { success: false, isTimeout: true, message: 'timeout of 120000ms exceeded' };

export const EMAIL = 'laura.gomez@acme.co';
export const HOST = { name: 'Nova' };
export const SESSION = {
  token: 'story-access-token',
  identity: 'usr-story',
  memberships: { active: { organization_id: 'org-acme' } },
};
export const NAMED_USER = {
  id: 'usr-story',
  token: 'story-partial-token',
  payload: {
    profile: { first_name: 'Laura', last_name: 'Gómez', display_name: 'Laura Gómez', primary_email_address: EMAIL },
  },
};
export const UNNAMED_USER = { id: 'usr-new', payload: { profile: { primary_email_address: EMAIL } } };

const VALID_UNTIL = Date.UTC(2026, 11, 24, 17);

export const INVITED = {
  organization: { id: 'org-acme', slug: 'acme', display_name: 'Acme S.A.S.' },
  reason: 'invitation',
  invitation: { id: 'inv-acme', invited_by_name: 'Marta Ruiz', position_title: 'Analyst', valid_until: VALID_UNTIL },
  domain: null,
};
export const BY_DOMAIN = {
  organization: { id: 'org-labs', slug: 'acme-labs', display_name: 'Acme Labs' },
  reason: 'domain',
  invitation: null,
  domain: 'acme.co',
};

const NAMES = ['Andina', 'Boreal', 'Cóndor', 'Delta', 'Éter', 'Faro', 'Glaciar', 'Horizonte', 'Índigo', 'Jade'];

/** A list of organizations a person may join by the domain of their email, to try long lists. */
export const organizationsOf = (count) =>
  Array.from({ length: count }, (unused, index) => ({
    organization: {
      id: `org-${index + 1}`,
      slug: `${NAMES[index % NAMES.length].toLowerCase()}-${index + 1}`,
      display_name: `${NAMES[index % NAMES.length]} ${index + 1}`,
    },
    reason: 'domain',
    invitation: null,
    domain: 'acme.co',
  }));

const DEFAULTS = {
  joinable: ok({ items: [] }),
  invitation: ok(INVITED),
  accept: ok(SESSION),
  decline: ok({ declined: true }),
  slug: (slug) => ok({ slug, is_valid: true, is_available: true, suggestion: null }),
  provision: ({ organization, application }) =>
    ok({
      organization: { id: 'org-new', profile: { display_name: organization.display_name, slug: organization.slug } },
      application: application ? { id: 'app-new', ...application } : null,
    }),
  createOrganization: ({ profile }) => ok({ id: 'org-new', identity: 'org-new-identity', profile }),
  profile: ok({ id: 'usr-new' }),
  join: ok(SESSION),
  solo: ok({ host: { organizationId: 'org-host' }, applicationRoleAssignment: { id: 'role-1' }, organizationMembership: null }),
  switchContext: ok({ ...SESSION, memberships: { active: { organization_id: 'org-new' } } }),
};

/**
 * The services of a story. `script` replaces the answer of a call by name (`joinable`, `invitation`,
 * `accept`, `decline`, `slug`, `provision`, `createOrganization`, `profile`, `join`, `solo`,
 * `switchContext`) with an answer or a function of what was sent; `delay` is how long each takes.
 * `calls` keeps what the screen sent.
 */
export function startServices(script = {}) {
  const calls = [];
  const attempts = {};
  const answer = async (name, payload) => {
    attempts[name] = (attempts[name] || 0) + 1;

    const attempt = attempts[name];
    const read = (scripted) => (typeof scripted === 'function' ? scripted(payload, attempt) : scripted);

    calls.push({ name, payload });
    await wait(script.delay ?? 120);

    const scripted = read(script[name]);

    // A script that answers nothing for this call leaves the usual answer.
    return scripted === undefined ? read(DEFAULTS[name]) : scripted;
  };

  return {
    calls,
    /** Forgets what was sent, before a story draws again. */
    reset() {
      calls.length = 0;
      Object.keys(attempts).forEach((name) => delete attempts[name]);
    },
    admissionService: {
      getJoinable: () => answer('joinable', null),
      getInvitation: (payload) => answer('invitation', payload),
      acceptInvitation: (payload) => answer('accept', payload),
      declineInvitation: (payload) => answer('decline', payload),
    },
    organizationService: {
      getSlugAvailability: (slug) => answer('slug', slug),
      create: (payload) => answer('createOrganization', payload),
    },
    provisioningService: { provisionWorkspace: (payload) => answer('provision', payload) },
    userProfileService: { update: (payload) => answer('profile', payload) },
    authService: {
      joinOrganization: (payload) => answer('join', payload),
      registerApp: (payload) => answer('solo', payload),
      switchContext: (payload) => answer('switchContext', payload),
    },
  };
}

export const callsOf = (services, name) => services.calls.filter((call) => call.name === name).map((call) => call.payload);
