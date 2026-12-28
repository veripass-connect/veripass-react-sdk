/**
 * Stands in for the services of the team and account screens: an organization kept in memory
 * that answers what the real services answer, so a story reaches any state and its changes stay.
 * The stand-ins of the security family travel in the same object. Stories only.
 */
import { verificationServicesOf } from '../identity/person-verification/person-verification-service.fixture';
import { securityServicesOf } from '../security/account/security-service.fixture';
import { organizationServicesOf } from '../security/organization/organization-security.fixture';

const HOUR = 60 * 60 * 1000;
const STATUS_FORBIDDEN = 403;
const STATUS_FAILED = 500;

export const ACME = { id: 'org-acme', name: 'Acme S.A.S.' };
export const ANDINA = { id: 'org-andina', name: 'Andina Logística' };
export const BOREAL = { id: 'org-boreal', name: 'Boreal Estudio' };
export const LAURA_ID = 'user-laura';
export const DIEGO_ID = 'user-diego';
export const MARTA_DOCUMENT = '1032456789';
export const KNOWN_DOCUMENT = '52418807';
export const LAURA_VIEWER = { ids: [LAURA_ID, 'vp-laura'], isAdmin: true };

const CHROME_MAC =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const SAFARI_IPHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.1 Mobile/15E148 Safari/604.1';

const dayAt = (year, month, day, hour = 10, minute = 0) => new Date(year, month - 1, day, hour, minute, 0).getTime();
const ok = (result) => ({ success: true, status: 200, result, transport: {} });
const failed = (status) => ({ success: false, status, result: null, transport: {} });
const listOf = (items) => ok({ items, totalItems: items.length });
const statusOf = (name) => ({ id: name === 'active' ? 2 : 3, name, title: name.charAt(0).toUpperCase() + name.slice(1) });
const isPlainObject = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);
const copyOf = (value) => JSON.parse(JSON.stringify(value));

/** The way the service joins a change into what it keeps: objects key by key, anything else whole. */
const joined = (stored, changes) =>
  Object.entries(changes).reduce(
    (next, [key, value]) => ({
      ...next,
      [key]: isPlainObject(value) && isPlainObject(next[key]) ? joined(next[key], value) : value,
    }),
    { ...stored },
  );

const phoneOf = (number) => ({
  country: { dial_code: '57', iso_code: 'CO', country_name: 'Colombia' },
  phone_number: number,
  international_phone_number: `+57${number}`,
});

const personOf = ({ id, identity, first, last, display, username, email, phone, document, isVerified = false, created }) => ({
  id,
  identity,
  created: { timestamp: created },
  profile: {
    first_name: first,
    last_name: last,
    display_name: display,
    username,
    primary_email_address: email,
    primary_phone_number: phone ? phoneOf(phone) : null,
    primary_national_id: document
      ? { identification: document, type: 'Cédula de ciudadanía', issuing_country: { iso_code: 'CO', country_name: 'Colombia' } }
      : null,
    is_verified: isVerified,
    profile_picture_url: '',
  },
  contact: {},
  information: {},
  information_sensitive: {},
  user_metadata: {},
  settings: {},
});

const LAURA = {
  ...personOf({
    id: LAURA_ID,
    identity: 'vp-laura',
    first: 'Laura Marcela',
    last: 'Rojas Pineda',
    display: 'Laura Rojas',
    username: 'laura.rojas',
    email: 'laura.rojas@acme.co',
    phone: '300 555 0142',
    document: '1020456789',
    isVerified: true,
    created: dayAt(2026, 11, 2),
  }),
  contact: {
    email_addresses: [{ entry: 'laura@rojas.co' }],
    phone_numbers: [],
    addresses: [],
    social_media_profiles: [{ entry: 'linkedin.com/in/laurarojas' }],
    personal_websites: [],
    professional_portfolios: [],
    web3_wallets: [],
    gaming_usernames: [],
    online_marketplace_usernames: [],
  },
  information: {
    birthdate: '1994-03-14',
    gender: 'female',
    principal_nationality: { iso_code: 'CO', country_name: 'Colombia' },
    residence: {
      country: 'Colombia',
      country_code: 'CO',
      region: 'Bogotá D.C.',
      city: 'Bogotá',
      postal_code: '110231',
      address_line_1: 'Carrera 37a # 25b-74',
      address_line_2: 'Oficina 1308',
    },
  },
  information_sensitive: {
    country_birth: 'Colombia',
    marital_status: 'Soltera',
    children: 'Ninguno',
    pets: '1 perro',
    residence_housing_type: 'Arriendo',
    disability_status: 'Ninguna',
    primary_language: 'Español',
  },
  user_metadata: {
    public_metadata: { plan: 'empresa', zona_horaria: 'America/Bogota' },
    private_metadata: { centro_de_costo: 'FIN-204', codigo_nomina: '00417', permisos: { nomina: true } },
    unsafe_metadata: {},
  },
  settings: {
    language_preference: 'es',
    marketing_preferences: { product_news: false },
    notification_preferences: { activity: true },
  },
};

const DIEGO = personOf({
  id: DIEGO_ID,
  identity: 'vp-diego',
  first: 'Diego',
  last: 'Mora',
  display: 'Diego Mora',
  username: 'diego.mora',
  email: 'diego.mora@acme.co',
  phone: '310 555 0170',
  document: '80123456',
  created: dayAt(2026, 11, 2),
});

const KNOWN = personOf({
  id: 'user-carlos',
  identity: 'vp-carlos',
  first: 'Carlos',
  last: 'Peña',
  display: 'Carlos Peña',
  username: 'carlos.pena',
  email: 'carlos.pena@andina.co',
  phone: '315 555 0111',
  document: KNOWN_DOCUMENT,
  created: dayAt(2026, 10, 1),
});

const directoryEntry = (id, first, last, email) => ({
  veripass_identity: id,
  display_name: `${first} ${last}`,
  first_name: first,
  last_name: last,
  username: email.split('@')[0],
  email,
  avatar_url: '',
});

const DIRECTORY = [
  directoryEntry(LAURA_ID, 'Laura', 'Rojas', 'laura.rojas@acme.co'),
  directoryEntry(DIEGO_ID, 'Diego', 'Mora', 'diego.mora@acme.co'),
  directoryEntry('user-ana', 'Ana', 'Beltrán', 'ana.beltran@acme.co'),
  directoryEntry('user-camila', 'Camila', 'Ortiz', 'camila.ortiz@acme.co'),
  directoryEntry('user-felipe', 'Felipe', 'Cárdenas', 'felipe.cardenas@acme.co'),
  directoryEntry('user-ines', 'Inés', 'Duarte', 'ines.duarte@acme.co'),
  directoryEntry('user-julian', 'Julián', 'Vargas', 'julian.vargas@acme.co'),
  directoryEntry('user-sofia', 'Sofía', 'Henao', 'sofia.henao@acme.co'),
];

const teamOf = (id, name, slug, description, status = 'active') => ({
  id,
  organization_id: ACME.id,
  name,
  slug,
  description,
  status: statusOf(status),
  created: { timestamp: dayAt(2026, 11, 20) },
});

const TEAMS = [
  teamOf('team-finance', 'Finanzas', 'finanzas', 'Tesorería, cuentas por pagar y cierre mensual.'),
  teamOf('team-operations', 'Operaciones', 'operaciones', 'Despachos y atención a clientes.'),
  teamOf('team-product', 'Producto', 'producto', ''),
  teamOf('team-legal', 'Jurídica', 'juridica', 'Contratos y cumplimiento.', 'inactive'),
];

const teamLink = (id, teamId, userId, role = 'member') => ({
  id,
  team_id: teamId,
  user_id: userId,
  organization_id: ACME.id,
  role,
  status: statusOf('active'),
});

const TEAM_LINKS = [
  teamLink('tm-1', 'team-finance', LAURA_ID, 'lead'),
  teamLink('tm-2', 'team-finance', DIEGO_ID),
  teamLink('tm-3', 'team-finance', 'user-ana'),
  teamLink('tm-4', 'team-finance', 'user-camila'),
  teamLink('tm-5', 'team-finance', 'user-felipe'),
  teamLink('tm-6', 'team-finance', 'user-ines'),
  teamLink('tm-7', 'team-operations', 'user-julian', 'lead'),
  teamLink('tm-8', 'team-operations', LAURA_ID),
  teamLink('tm-9', 'team-operations', 'user-sofia'),
  teamLink('tm-10', 'team-legal', 'user-ana', 'lead'),
];

const teamRole = (id, teamId, roleId, roleSlug, appId = '') => ({
  id,
  team_id: teamId,
  role_id: roleId,
  role_slug: roleSlug,
  app_id: appId,
  organization_id: ACME.id,
  status: statusOf('active'),
});

/** What the teams give: Finance two roles, Operations one, the others none. */
const TEAM_ROLES = [
  teamRole('tr-1', 'team-finance', 'role-approver', 'aprobadora', 'app-payments'),
  teamRole('tr-2', 'team-finance', 'role-staff', 'organization_staff'),
  teamRole('tr-3', 'team-operations', 'role-staff', 'organization_staff'),
];
/** The role the stand-in refuses to give: it allows more than who looks holds. */
const ROLE_ABOVE_THE_VIEWER = 'role-admin';

const PROJECTS = [
  { id: 'project-operation', organization_id: ACME.id, name: 'Operación', slug: 'operacion', status: statusOf('active') },
  {
    id: 'project-backoffice',
    organization_id: ACME.id,
    name: 'Administración',
    slug: 'administracion',
    status: statusOf('active'),
  },
];

const APPLICATIONS = [
  {
    id: 'app-payments',
    organization_id: ACME.id,
    project_id: 'project-operation',
    name: 'Pagos',
    slug: 'pagos',
    status: statusOf('active'),
  },
  {
    id: 'app-accounting',
    organization_id: ACME.id,
    project_id: 'project-backoffice',
    name: 'Contabilidad',
    slug: 'contabilidad',
    status: statusOf('active'),
  },
];

const roleOf = (id, name, slug, appId = '') => ({
  id,
  organization_id: ACME.id,
  app_id: appId,
  name,
  slug,
  status: statusOf('active'),
});

const ROLES = [
  roleOf('role-admin', 'Organization admin', 'organization_admin'),
  // As the catalog of the service: the role a person starts with.
  { ...roleOf('role-member', 'Member', 'member'), is_default: true },
  roleOf('role-auditor', 'Organization auditor', 'organization_auditor'),
  roleOf('role-staff', 'Organization staff', 'organization_staff'),
  roleOf('role-approver', 'Aprobadora de pagos', 'aprobadora', 'app-payments'),
  roleOf('role-treasurer', 'Tesorera', 'tesorera', 'app-payments'),
  roleOf('role-reader', 'Lectora', 'lectora', 'app-accounting'),
];

const permissionOf = (name, title) => [name, { id: `perm_${name.replace('.', '_')}`, name, title }];

const CATALOGS = {
  permissions: Object.fromEntries([
    permissionOf('members.read', 'See members'),
    permissionOf('members.manage', 'Manage members'),
    permissionOf('teams.read', 'See teams'),
    permissionOf('teams.manage', 'Manage teams'),
    permissionOf('roles.read', 'See roles'),
    permissionOf('roles.manage', 'Manage roles'),
    permissionOf('audit.read', 'See the audit log'),
    permissionOf('payments.read', 'See payments'),
    permissionOf('payments.approve', 'Approve payments'),
  ]),
  role_permissions: {
    organization_owner: [
      'members.read',
      'members.manage',
      'teams.read',
      'teams.manage',
      'roles.read',
      'roles.manage',
      'audit.read',
    ],
    organization_admin: [
      'members.read',
      'members.manage',
      'teams.read',
      'teams.manage',
      'roles.read',
      'roles.manage',
      'audit.read',
    ],
    organization_auditor: ['members.read', 'teams.read', 'roles.read', 'audit.read'],
    organization_staff: ['organization.read', 'members.read', 'teams.read'],
    // The least a person can be in an organization: a guest holds nothing of the catalog.
    member: [],
  },
};

const CLAIMS = [
  { id: 'claim-1', role_id: 'role-treasurer', name: 'payments.read', slug: 'payments.read', status: statusOf('active') },
  { id: 'claim-2', role_id: 'role-treasurer', name: 'payments.approve', slug: 'payments.approve', status: statusOf('active') },
  { id: 'claim-4', role_id: 'role-approver', name: 'payments.approve', slug: 'payments.approve', status: statusOf('active') },
  { id: 'claim-3', role_id: 'role-reader', name: 'accounting.read', slug: 'accounting.read', status: statusOf('active') },
];

const ACCESS_PROFILES = [
  {
    id: 'profile-treasury',
    organization_id: ACME.id,
    name: 'Analista de tesorería',
    description: 'Pagos y lectura de contabilidad.',
    status: statusOf('active'),
    bindings: [
      { project_id: 'project-operation', app_id: 'app-payments', role_id: 'role-treasurer' },
      { project_id: 'project-backoffice', app_id: 'app-accounting', role_id: 'role-reader' },
    ],
  },
  {
    id: 'profile-audit',
    organization_id: ACME.id,
    name: 'Auditoría',
    description: '',
    status: statusOf('active'),
    bindings: [{ role_id: 'role-auditor' }],
  },
];

const membershipOf = (id, userId, organization, created) => ({
  id,
  user_id: userId,
  organization_id: organization.id,
  status: statusOf('active'),
  created: { timestamp: created },
  organization: { id: organization.id, name: organization.name, profile: { display_name: organization.name, logo_url: '' } },
});

const MEMBERSHIPS = [
  membershipOf('om-1', LAURA_ID, ACME, dayAt(2026, 11, 2)),
  membershipOf('om-2', LAURA_ID, ANDINA, dayAt(2026, 11, 10)),
  membershipOf('om-3', LAURA_ID, BOREAL, dayAt(2026, 11, 15)),
  membershipOf('om-4', DIEGO_ID, ACME, dayAt(2026, 11, 2)),
];

const assignmentOf = (id, userId, organizationId, roleId, roleSlug, appId, from) => ({
  id,
  user_id: userId,
  organization_id: organizationId,
  role_id: roleId,
  role_slug: roleSlug,
  app_id: appId,
  valid_from: from,
  valid_until: null,
  status: statusOf('active'),
  created: { timestamp: from },
});

const ASSIGNMENTS = [
  assignmentOf('ra-1', LAURA_ID, ACME.id, 'role-admin', 'organization_admin', '', dayAt(2026, 12, 3)),
  assignmentOf('ra-2', LAURA_ID, ACME.id, 'role-treasurer', 'tesorera', 'app-payments', dayAt(2026, 12, 10)),
  assignmentOf('ra-3', LAURA_ID, ANDINA.id, 'role-andina-member', 'member', '', dayAt(2026, 11, 10)),
  assignmentOf('ra-4', LAURA_ID, BOREAL.id, 'role-boreal-auditor', 'organization_auditor', '', dayAt(2026, 11, 15)),
  assignmentOf('ra-5', DIEGO_ID, ACME.id, 'role-member', 'member', '', dayAt(2026, 11, 2)),
];

const eventOf = (id, userId, title, userAgent, created) => ({
  id,
  user_id: userId,
  title,
  context: { user_agent: userAgent },
  location: { country_code: 'CO' },
  created: { timestamp: created },
});

const eventsOf = (now) => [
  eventOf('ev-1', LAURA_ID, 'Entró con passkey', CHROME_MAC, now - 2 * HOUR),
  eventOf('ev-2', LAURA_ID, 'Cambió de organización a Acme S.A.S.', CHROME_MAC, now - 2 * HOUR + 60 * 1000),
  eventOf('ev-3', LAURA_ID, 'Registró su rostro', SAFARI_IPHONE, dayAt(2026, 12, 16, 16, 2)),
  eventOf('ev-4', LAURA_ID, 'Creó una llave personal', CHROME_MAC, dayAt(2026, 12, 15, 11, 40)),
  eventOf('ev-5', LAURA_ID, 'Cambió su contraseña', CHROME_MAC, dayAt(2026, 12, 3, 8, 27)),
  ...Array.from({ length: 9 }, (unused, index) =>
    eventOf(`ev-old-${index}`, LAURA_ID, 'Entró con contraseña', CHROME_MAC, dayAt(2026, 11, 28 - index, 9, 5)),
  ),
  eventOf('ev-d1', DIEGO_ID, 'Entró con contraseña', CHROME_MAC, dayAt(2026, 12, 14, 9, 30)),
];

const CONTRACTS = [
  {
    id: 'contract-services',
    name: 'Contrato de servicios 2027.pdf',
    organization_id: ACME.id,
    organization_name: ACME.name,
    status: { name: 'pending_signature', title: 'Espera tu firma' },
    effective_from: dayAt(2026, 12, 18),
    signers: [{ identity: 'vp-laura', status: 'pending' }],
  },
  {
    id: 'contract-nda',
    name: 'Acuerdo de confidencialidad.pdf',
    organization_id: ACME.id,
    organization_name: ACME.name,
    status: { name: 'signed', title: 'Firmado' },
    effective_from: dayAt(2026, 12, 3),
    signers: [{ identity: 'vp-laura', status: 'signed' }],
  },
  {
    id: 'contract-addendum',
    name: 'Otrosí 2.pdf',
    organization_id: ANDINA.id,
    organization_name: ANDINA.name,
    status: { name: 'signed', title: 'Firmado' },
    effective_from: dayAt(2026, 11, 12),
    signers: [{ identity: 'vp-laura', status: 'signed' }],
  },
];

const isDeleted = (record) => record.status?.name === 'deleted';

/**
 * The services of an organization kept in memory.
 *
 * @param {Object} [options]
 * @param {'full'|'empty'} [options.teams='full'] Whether the organization has teams.
 * @param {boolean} [options.hasContracts=true]
 * @param {boolean} [options.hasActivity=true]
 * @param {string[]} [options.failing=[]] Operations that fail (`teams`, `account`, `saveAccount`, `access`, `accessDetail`, `permissions`, `activity`, `contracts`, `profiles`, `createTeam`, `saveTeam`, `teamMember`, `role`, `assignProfile`, `createAccount`, `membership`, `resetLink`).
 * @param {string[]} [options.refusing=[]] Operations the service refuses with a 403, by the same names.
 * @param {string[]} [options.pending=[]] Operations that never answer, by the same names.
 * @param {number} [options.delay=40] Milliseconds every answer takes.
 * @param {boolean} [options.isVerified=true] False when the identity of the own account is not verified yet.
 * @param {Object} [options.security] What `securityServicesOf` takes, for the security screens of the own account.
 * @param {Object} [options.verification] What `verificationServicesOf` takes, for the verification of the own account. By default a verified person.
 */
export function peopleServicesOf({
  teams: teamsKind = 'full',
  hasContracts = true,
  hasActivity = true,
  failing = [],
  refusing = [],
  pending = [],
  delay = 40,
  isVerified = true,
  security = {},
  verification = { stage: 'sent' },
} = {}) {
  const now = Date.now();
  const store = {
    accounts: copyOf([{ ...LAURA, profile: { ...LAURA.profile, is_verified: isVerified } }, DIEGO, KNOWN]),
    teams: teamsKind === 'empty' ? [] : copyOf(TEAMS),
    teamLinks: teamsKind === 'empty' ? [] : copyOf(TEAM_LINKS),
    teamRoles: teamsKind === 'empty' ? [] : copyOf(TEAM_ROLES),
    memberships: copyOf(MEMBERSHIPS),
    assignments: copyOf(ASSIGNMENTS),
    events: hasActivity ? eventsOf(now) : [],
    contracts: hasContracts ? copyOf(CONTRACTS) : [],
    sequence: 0,
  };
  const nextId = (prefix) => {
    store.sequence += 1;

    return `${prefix}-new-${store.sequence}`;
  };
  const run = (operation, answer) =>
    new Promise((resolve) => {
      if (pending.includes(operation)) {
        return;
      }

      setTimeout(() => {
        if (refusing.includes(operation)) {
          resolve(failed(STATUS_FORBIDDEN));
          return;
        }

        resolve(failing.includes(operation) ? failed(STATUS_FAILED) : answer());
      }, delay);
    });
  const live = (records) => records.filter((record) => !isDeleted(record));
  const removeFrom = (records, id) => {
    const record = records.find((known) => known.id === id);

    if (!record) {
      return failed(404);
    }

    record.status = statusOf('deleted');

    return ok({ id });
  };
  const securityServices = securityServicesOf(security);
  const verificationServices = verificationServicesOf(verification);

  return {
    ...securityServices,
    personVerificationService: verificationServices.personVerificationService,
    biometricService: verificationServices.biometricService,
    verificationRequestService: verificationServices.verificationRequestService,
    store,
    teamManagementService: {
      getByParameters: ({ queryselector, search }) =>
        run('teams', () => {
          if (queryselector === 'status') {
            return ok({
              active: statusOf('active'),
              inactive: statusOf('inactive'),
              archived: statusOf('archived'),
              deleted: statusOf('deleted'),
            });
          }

          return listOf(live(store.teams).filter((team) => team.organization_id === search));
        }),
      create: (team) =>
        run('createTeam', () => {
          const created = { ...team, id: nextId('team'), status: statusOf('active'), created: { timestamp: Date.now() } };

          store.teams.push(created);

          return ok(created);
        }),
      update: ({ id, ...changes }) =>
        run('saveTeam', () => {
          const team = store.teams.find((known) => known.id === id);

          Object.assign(
            team,
            changes,
            changes.status ? { status: isPlainObject(changes.status) ? changes.status : statusOf(changes.status) } : {},
          );

          return ok(team);
        }),
      delete: ({ id }) => run('saveTeam', () => removeFrom(store.teams, id)),
    },
    teamUserMembershipService: {
      // As the service: a request names the organization it acts in, by its parameter or by its selector.
      getByParameters: ({ queryselector, search, organization_id: organizationId }) =>
        run('teams', () => {
          const field = queryselector === 'user-id' ? 'user_id' : 'organization_id';
          const isWithin = (link) => !organizationId || link.organization_id === organizationId;

          return listOf(live(store.teamLinks).filter((link) => link[field] === search && isWithin(link)));
        }),
      create: (link) =>
        run('teamMember', () => {
          const created = { role: 'member', ...link, id: nextId('tm'), status: statusOf('active') };

          store.teamLinks.push(created);

          return ok(created);
        }),
      update: ({ id, ...changes }) =>
        run('teamMember', () => {
          const link = store.teamLinks.find((known) => known.id === id);

          Object.assign(link, changes);

          return ok(link);
        }),
      delete: ({ id }) => run('teamMember', () => removeFrom(store.teamLinks, id)),
    },
    teamRoleAssignmentService: {
      getByParameters: ({ queryselector, search }) =>
        run('teamRoles', () => {
          const field = queryselector === 'team-id' ? 'team_id' : 'organization_id';

          return listOf(live(store.teamRoles).filter((given) => given[field] === search));
        }),
      create: ({ team_id: teamId, role_id: roleId, organization_id: organizationId }) =>
        run('giveRole', () => {
          if (roleId === ROLE_ABOVE_THE_VIEWER) {
            return failed(STATUS_FORBIDDEN);
          }

          const role = ROLES.find((known) => known.id === roleId);
          const created = {
            ...teamRole(nextId('tr'), teamId, roleId, role.slug, role.app_id),
            organization_id: organizationId,
          };

          store.teamRoles.push(created);

          return ok(created);
        }),
      delete: ({ id }) => run('giveRole', () => removeFrom(store.teamRoles, id)),
    },
    userManagementService: {
      getByParameters: ({ queryselector, search }) => {
        if (queryselector === 'directory') {
          return run('teams', () => listOf(DIRECTORY));
        }

        if (queryselector === 'primary-national-id') {
          return run('lookup', () =>
            listOf(store.accounts.filter((account) => account.profile.primary_national_id?.identification === search)),
          );
        }

        return run('account', () => listOf(store.accounts.filter((account) => account[queryselector] === search)));
      },
      update: ({ id, ...changes }) =>
        run('saveAccount', () => {
          const index = store.accounts.findIndex((account) => account.id === id);

          store.accounts[index] = joined(store.accounts[index], changes);

          return ok(store.accounts[index]);
        }),
      create: (payload) =>
        run('createAccount', () => {
          const id = nextId('user');
          const created = { ...payload, id, identity: `vp-${id}`, created: { timestamp: Date.now() } };

          store.accounts.push(created);

          return ok(created);
        }),
      assignAccessProfile: ({ identity, access_profile_id: profileId }) =>
        run('assignProfile', () => {
          const account = store.accounts.find((known) => known.identity === identity);
          const profile = ACCESS_PROFILES.find((known) => known.id === profileId);

          profile.bindings.forEach((binding) => {
            const role = ROLES.find((known) => known.id === binding.role_id);

            store.assignments.push(
              assignmentOf(
                nextId('ra'),
                account.id,
                profile.organization_id,
                role.id,
                role.slug,
                binding.app_id || '',
                Date.now(),
              ),
            );
          });

          return ok({ identity, access_profile_id: profileId });
        }),
    },
    organizationMembershipService: {
      getByParameters: ({ search }) =>
        run('access', () => listOf(live(store.memberships).filter((link) => link.user_id === search))),
      create: ({ user_id: userId, organization_id: organizationId }) =>
        run('membership', () => {
          const organization = [ACME, ANDINA, BOREAL].find((known) => known.id === organizationId) || {
            id: organizationId,
            name: '',
          };
          const created = membershipOf(nextId('om'), userId, organization, Date.now());

          store.memberships.push(created);

          return ok(created);
        }),
    },
    applicationRoleAssignmentService: {
      getByParameters: ({ search, organization_id: organizationId }) =>
        run('access', () =>
          listOf(
            live(store.assignments).filter(
              (assignment) => assignment.user_id === search && (!organizationId || assignment.organization_id === organizationId),
            ),
          ),
        ),
      create: ({
        user_id: userId,
        app_id: appId,
        role_id: roleId,
        organization_id: organizationId,
        valid_from: from,
        valid_until: until,
      }) =>
        run('role', () => {
          const role = ROLES.find((known) => known.id === roleId);
          const created = {
            ...assignmentOf(
              nextId('ra'),
              userId,
              organizationId || role.organization_id,
              roleId,
              role.slug,
              appId || '',
              from || Date.now(),
            ),
            valid_until: until || null,
          };

          store.assignments.push(created);

          return ok(created);
        }),
      delete: ({ id }) => run('role', () => removeFrom(store.assignments, id)),
    },
    applicationEntitlementService: {
      create: (entitlement) => run('role', () => ok({ ...entitlement, id: nextId('entitlement') })),
    },
    roleService: {
      getByParameters: ({ search }) => run('accessDetail', () => listOf(ROLES.filter((role) => role.organization_id === search))),
    },
    appManagementService: {
      getByParameters: ({ search }) =>
        run('accessDetail', () => listOf(APPLICATIONS.filter((application) => application.organization_id === search))),
    },
    projectManagementService: {
      getByParameters: ({ search }) =>
        run('accessDetail', () => listOf(PROJECTS.filter((project) => project.organization_id === search))),
    },
    claimService: {
      getByParameters: ({ queryselector, search }) =>
        run('permissions', () =>
          queryselector === 'catalogs' ? ok(CATALOGS) : listOf(CLAIMS.filter((claim) => claim.role_id === search)),
        ),
    },
    accessProfileService: {
      getByParameters: ({ queryselector, search }) =>
        run('profiles', () =>
          listOf(ACCESS_PROFILES.filter((profile) => queryselector === 'all' || profile.organization_id === search)),
        ),
    },
    eventLoggerService: {
      getByParameters: ({ search }) => run('activity', () => listOf(store.events.filter((event) => event.user_id === search))),
    },
    identityContractService: {
      getMine: () => run('contracts', () => listOf(store.contracts)),
    },
    memberSessionService: organizationServicesOf({ failing: failing.includes('memberSessions') ? ['personSessions'] : [] })
      .memberSessionService,
    authService: {
      ...securityServices.authService,
      emailRecoverPassword: ({ email }) => run('resetLink', () => ok({ email })),
    },
  };
}
