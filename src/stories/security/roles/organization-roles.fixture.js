/**
 * Stands in for the services of the roles of an organization: an organization kept in memory that
 * answers what the real services answer, so a story reaches any state and its changes stay. Every
 * identifier here is made up. Stories only.
 */
export const ORGANIZATION_ID = 'org-acme';
export const ORGANIZATION_NAME = 'Acme Colombia';
export const PORTAL_ID = 'app-portal';
export const RETAIL_ID = 'app-retail';
export const PAYMENTS_ID = 'app-payments';

const ok = (result) => ({ success: true, status: 200, result, transport: {} });
const refused = (status, problem = '') => ({ success: false, status, result: problem ? { problem } : null, transport: {} });
const proofNeeded = () => ({ success: false, status: 401, result: null, transport: { stepUp: { maxAgeSeconds: 300 } } });
const listOf = (items) => ok({ items, totalItems: items.length });
const ACTIVE = { id: 1, name: 'active', title: 'Active' };
const DELETED = { id: 3, name: 'deleted', title: 'Deleted' };

const CATALOG = {
  permissions: [
    { name: 'organization.read', title: 'Ver la organización' },
    { name: 'organization.manage', title: 'Cambiar la organización' },
    { name: 'organization.delete', title: 'Borrar la organización' },
    { name: 'members.read', title: 'Ver miembros' },
    { name: 'members.manage', title: 'Administrar miembros' },
    { name: 'teams.read', title: 'Ver equipos' },
    { name: 'teams.manage', title: 'Administrar equipos' },
    { name: 'roles.read', title: 'Ver roles' },
    { name: 'roles.manage', title: 'Administrar roles' },
    { name: 'applications.manage', title: 'Administrar aplicaciones' },
    { name: 'identity_providers.manage', title: 'Administrar conectores' },
    { name: 'audit.read', title: 'Leer la bitácora' },
    { name: 'vendors.manage', title: 'Administrar proveedores' },
  ],
  role_permissions: {
    organization_owner: [
      'organization.read',
      'organization.manage',
      'organization.delete',
      'members.read',
      'members.manage',
      'roles.manage',
    ],
    organization_admin: [
      'organization.read',
      'organization.manage',
      'members.read',
      'members.manage',
      'teams.manage',
      'roles.manage',
    ],
    organization_security_admin: ['organization.read', 'identity_providers.manage', 'audit.read'],
    organization_auditor: ['organization.read', 'audit.read'],
    organization_staff: ['members.read', 'teams.read'],
    member: [],
  },
};

const PEOPLE = {
  'user-laura': { id: 'user-laura', profile: { display_name: 'Laura Gómez' } },
  'user-diego': { id: 'user-diego', profile: { display_name: 'Diego Rojas' } },
  'user-marta': { id: 'user-marta', profile: { display_name: 'Marta Pineda' } },
  'user-andres': { id: 'user-andres', profile: { first_name: 'Andrés', last_name: 'Lara' } },
  'user-admin': { id: 'user-admin', profile: { display_name: 'Camila Ortiz' } },
};

const veripassRole = (slug, name) => ({
  id: `role-${slug}`,
  slug,
  name,
  built_in: true,
  app_id: PORTAL_ID,
  organization_id: ORGANIZATION_ID,
  status: ACTIVE,
});
const productRole = (id, slug, name, appId) => ({
  id,
  slug,
  name,
  app_id: appId,
  organization_id: ORGANIZATION_ID,
  status: ACTIVE,
});
const claimOf = (id, slug, name, appId, description = '') => ({
  id,
  slug,
  name,
  description,
  app_id: appId,
  organization_id: ORGANIZATION_ID,
  status: ACTIVE,
});
const assignmentOf = (id, userId, roleId, appId, extra = {}) => ({
  id,
  user_id: userId,
  role_id: roleId,
  app_id: appId,
  organization_id: ORGANIZATION_ID,
  status: ACTIVE,
  ...extra,
});

const fullState = () => ({
  applications: [
    { id: PORTAL_ID, name: 'Veripass', status: ACTIVE, organization_id: ORGANIZATION_ID },
    { id: RETAIL_ID, name: 'Mi Retail', status: ACTIVE, organization_id: ORGANIZATION_ID },
    { id: PAYMENTS_ID, name: 'Pagos', status: ACTIVE, organization_id: ORGANIZATION_ID },
  ],
  roles: [
    veripassRole('organization_owner', 'Organization owner'),
    veripassRole('organization_admin', 'Organization admin'),
    veripassRole('organization_security_admin', 'Security admin'),
    veripassRole('organization_auditor', 'Auditor'),
    veripassRole('organization_staff', 'Staff'),
    veripassRole('member', 'Member'),
    productRole('role-retail-admin', 'organization_admin', 'Administrador de Mi Retail', RETAIL_ID),
    productRole('role-cashier', 'cashier', 'Cajero', RETAIL_ID),
    productRole('role-treasurer', 'treasurer', 'Tesorera', PAYMENTS_ID),
  ],
  claims: [
    claimOf('claim-sales', 'sales.create', 'Registrar ventas', RETAIL_ID, 'Cobrar en la caja'),
    claimOf('claim-refunds', 'refunds.approve', 'Aprobar devoluciones', RETAIL_ID),
    claimOf('claim-inventory', 'inventory.manage', 'Administrar inventario', RETAIL_ID),
  ],
  capabilities: [
    {
      id: 'cap-1',
      role_id: 'role-cashier',
      claim_id: 'claim-sales',
      app_id: RETAIL_ID,
      organization_id: ORGANIZATION_ID,
      status: ACTIVE,
    },
    {
      id: 'cap-2',
      role_id: 'role-retail-admin',
      claim_id: 'claim-sales',
      app_id: RETAIL_ID,
      organization_id: ORGANIZATION_ID,
      status: ACTIVE,
    },
    {
      id: 'cap-3',
      role_id: 'role-retail-admin',
      claim_id: 'claim-refunds',
      app_id: RETAIL_ID,
      organization_id: ORGANIZATION_ID,
      status: ACTIVE,
    },
  ],
  assignments: [
    assignmentOf('as-1', 'user-admin', 'role-organization_owner', PORTAL_ID),
    assignmentOf('as-2', 'user-laura', 'role-organization_admin', PORTAL_ID),
    assignmentOf('as-3', 'user-diego', 'role-retail-admin', RETAIL_ID),
    assignmentOf('as-4', 'user-marta', 'role-cashier', RETAIL_ID),
    assignmentOf('as-5', 'user-andres', 'role-cashier', RETAIL_ID),
  ],
});

const STATES = {
  full: fullState,
  reviewed: () => ({ ...fullState(), reviewed: true }),
  empty: () => ({
    ...fullState(),
    applications: fullState().applications.slice(0, 2),
    claims: [],
    capabilities: [],
    roles: fullState().roles.slice(0, 6),
  }),
};

const reviewOf = (store) => {
  const administratorsOfVeripass = new Set(
    store.assignments
      .filter(
        (entry) => entry.status !== DELETED && ['role-organization_owner', 'role-organization_admin'].includes(entry.role_id),
      )
      .map((entry) => entry.user_id),
  );
  const items = store.assignments
    .filter((entry) => entry.status !== DELETED && entry.role_id === 'role-retail-admin' && !entry.is_confined)
    .filter((entry) => !administratorsOfVeripass.has(entry.user_id))
    .map((entry) => ({
      user_id: entry.user_id,
      roles: [
        {
          assignment_id: entry.id,
          role_id: entry.role_id,
          role_slug: 'organization_admin',
          role_name: 'Administrador de Mi Retail',
          app_id: RETAIL_ID,
        },
      ],
    }));

  return ok({ organization_id: ORGANIZATION_ID, mode: 'report', items });
};

/**
 * The services of the roles of `ORGANIZATION_ID`. `allowed` names the permissions the person holds;
 * `failing` names services that fail.
 */
export function organizationRolesServicesOf({
  state = 'full',
  allowed = ['roles.read', 'roles.manage'],
  isProofFresh = true,
  failing = [],
} = {}) {
  const store = { ...STATES[state](), sequence: 0, calls: [] };
  const fails = (name) => failing.includes(name);
  const live = (items) => items.filter((item) => item.status !== DELETED);
  const next = () => String((store.sequence += 1)).padStart(2, '0');
  const guarded = (build) => async (payload) => {
    store.calls.push(payload);

    return isProofFresh ? build(payload) : proofNeeded();
  };
  const listBy = (name, items, field) => async (payload) => {
    if (fails(name)) {
      return refused(500);
    }

    if (payload?.queryselector === 'catalogs') {
      return ok(CATALOG);
    }

    return listOf(live(items()).filter((item) => !field || item[field] === payload.search));
  };

  return {
    calls: store.calls,
    accessRuleService: {
      evaluate: async ({ permission }) => ok({ decision: allowed.includes(permission) ? 'allow' : 'deny' }),
    },
    roleService: {
      getByParameters: listBy('roles', () => store.roles, 'organization_id'),
      create: guarded(async (payload) => {
        const role = { id: `role-new-${next()}`, status: ACTIVE, ...payload };

        store.roles.push(role);
        return ok(role);
      }),
      update: guarded(async (payload) => {
        const role = store.roles.find((entry) => entry.id === payload.id);

        Object.assign(role, payload);
        return ok(role);
      }),
      delete: guarded(async ({ id }) => {
        store.roles.find((entry) => entry.id === id).status = DELETED;
        return ok({ id });
      }),
    },
    claimService: {
      getByParameters: listBy('claims', () => store.claims, 'app_id'),
      create: guarded(async (payload) => {
        if (CATALOG.permissions.some((entry) => entry.name === payload.slug)) {
          return refused(409, 'reserved_name');
        }

        const claim = { id: `claim-new-${next()}`, status: ACTIVE, ...payload };

        store.claims.push(claim);
        return ok(claim);
      }),
      update: guarded(async (payload) => {
        const claim = store.claims.find((entry) => entry.id === payload.id);

        Object.assign(claim, payload);
        return ok(claim);
      }),
    },
    capabilityService: {
      getByParameters: listBy('capabilities', () => store.capabilities, 'app_id'),
      create: guarded(async (payload) => {
        const capability = { id: `cap-new-${next()}`, status: ACTIVE, ...payload };

        store.capabilities.push(capability);
        return ok(capability);
      }),
      delete: guarded(async ({ id }) => {
        store.capabilities.find((entry) => entry.id === id).status = DELETED;
        return ok({ id });
      }),
    },
    assignmentService: {
      getByParameters: listBy('assignments', () => store.assignments, 'organization_id'),
      create: guarded(async (payload) => {
        const assignment = { id: `as-new-${next()}`, status: ACTIVE, ...payload };

        store.assignments.push(assignment);
        return ok(assignment);
      }),
      update: guarded(async (payload) => {
        const assignment = store.assignments.find((entry) => entry.id === payload.id);

        Object.assign(assignment, payload);
        return ok(assignment);
      }),
    },
    entitlementService: { create: guarded(async (payload) => ok({ id: `ent-${next()}`, ...payload })) },
    productService: { getByParameters: listBy('applications', () => store.applications, 'organization_id') },
    organizationService: {
      getByParameters: async () => (fails('review') ? refused(500) : reviewOf(store)),
    },
    userService: {
      getByParameters: async ({ search }) => (PEOPLE[search] ? listOf([PEOPLE[search]]) : listOf([])),
    },
  };
}
