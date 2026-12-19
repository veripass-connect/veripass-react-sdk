import { test } from 'node:test';
import assert from 'node:assert/strict';

import {
  ADDRESS_PROBLEMS,
  APP_TABS,
  CLIENT_FAMILIES,
  CLIENT_KINDS,
  KEY_KINDS,
  SERVICE_TABS,
  addressProblemOf,
  clientDraftOf,
  clientPayloadOf,
  clientProblemsOf,
  expiryOf,
  familyOf,
  firstAddressProblem,
  grantLinesOf,
  grantsOfClient,
  hasSecret,
  isOverlapping,
  isResourceIdentifier,
  isTaken,
  keyPayloadOf,
  kindsOf,
  minutesOf,
  namesOf,
  peopleOf,
  readChoices,
  readClient,
  readClients,
  readGrants,
  readPermissionCatalog,
  readPersonName,
  readProductKeys,
  readResource,
  readResourceCatalogs,
  readResources,
  resourceDraftOf,
  resourcePayloadOf,
  resourceProblemsOf,
  tabOfClientProblems,
  tabsOf,
  tellsIdentity,
  usersOf,
  wasRotated,
} from '../src/components/security/applications/shared/organization-applications-flow.js';
import {
  ORGANIZATION_APPLICATIONS_COPY,
  organizationApplicationsCopyOf,
} from '../src/components/security/applications/shared/organization-applications.copy.js';

const NOW = Date.UTC(2026, 11, 18, 15, 0, 0);
const HOUR = 60 * 60 * 1000;
const kind = (name) => ({ id: 1, name, title: name });

const PORTAL = {
  id: 'vpc_000000000000000000000001',
  name: 'Portal de clientes',
  kind: kind('confidential'),
  status: kind('active'),
  created: { timestamp: NOW - 16 * 24 * HOUR },
  redirect_uris: ['https://portal.acme.example/callback'],
  post_logout_redirect_uris: [],
  resources: ['https://api.acme.example/directorio'],
  secret_hint: '7f2a',
  secret_rotated_at: NOW - 16 * 24 * HOUR,
  registered_by: 'user-1',
};

/* Clients */

test('a client is an application or a service by its kind', () => {
  assert.equal(familyOf(CLIENT_KINDS.confidential), CLIENT_FAMILIES.app);
  assert.equal(familyOf(CLIENT_KINDS.public), CLIENT_FAMILIES.app);
  assert.equal(familyOf(CLIENT_KINDS.machine), CLIENT_FAMILIES.service);
  assert.equal(familyOf(CLIENT_KINDS.agent), CLIENT_FAMILIES.service);
  assert.equal(hasSecret(CLIENT_KINDS.public), false);
  assert.equal(hasSecret(CLIENT_KINDS.confidential), true);
  assert.deepEqual(tabsOf(CLIENT_FAMILIES.app), Object.values(APP_TABS));
  assert.deepEqual(tabsOf(CLIENT_FAMILIES.service), Object.values(SERVICE_TABS));
});

test('reading a client keeps what the screen shows and never a secret', () => {
  const client = readClient({ ...PORTAL, secret: 'vps_never_kept', secret_hash: 'x' });

  assert.equal(client.family, CLIENT_FAMILIES.app);
  assert.equal(client.hasSecret, true);
  assert.equal(client.secretHint, '7f2a');
  assert.equal(client.isActive, true);
  assert.equal('secret' in client, false);
  assert.equal(JSON.stringify(client).includes('vps_never_kept'), false);
});

test('the list of clients leaves out the retired ones and sorts by name', () => {
  const clients = readClients(
    [
      { ...PORTAL, id: 'b', name: 'Zeta' },
      { ...PORTAL, id: 'c', name: 'Retirada', status: kind('deleted') },
      { ...PORTAL, id: 'a', name: 'Alfa' },
      { name: 'Sin id' },
    ],
    'es',
  );

  assert.deepEqual(
    clients.map((client) => client.name),
    ['Alfa', 'Zeta'],
  );
});

test('a secret counts as rotated only after its registration, and overlaps while the previous one lasts', () => {
  const fresh = readClient(PORTAL);
  const rotated = readClient({ ...PORTAL, secret_rotated_at: NOW - HOUR, previous_secret_expires_at: NOW + 23 * HOUR });
  const past = readClient({ ...PORTAL, secret_rotated_at: NOW - 48 * HOUR, previous_secret_expires_at: NOW - 24 * HOUR });

  assert.equal(wasRotated(fresh), false);
  assert.equal(wasRotated(rotated), true);
  assert.equal(isOverlapping(fresh, NOW), false);
  assert.equal(isOverlapping(rotated, NOW), true);
  assert.equal(isOverlapping(past, NOW), false);
});

test('an address a person returns to must be whole, exact and safe for the kind', () => {
  const server = { kind: CLIENT_KINDS.confidential };
  const device = { kind: CLIENT_KINDS.public };

  assert.equal(addressProblemOf('https://portal.acme.example/callback', server), '');
  assert.equal(addressProblemOf('portal.acme.example/callback', server), ADDRESS_PROBLEMS.notAddress);
  assert.equal(addressProblemOf('https://*.acme.example/callback', server), ADDRESS_PROBLEMS.notAddress);
  assert.equal(addressProblemOf('https://user:pass@acme.example/cb', server), ADDRESS_PROBLEMS.notAddress);
  assert.equal(addressProblemOf('https://portal.acme.example/callback#done', server), ADDRESS_PROBLEMS.fragment);
  assert.equal(addressProblemOf('http://localhost:3000/callback', server), ADDRESS_PROBLEMS.httpsOnly);
  assert.equal(addressProblemOf('http://localhost:3000/callback', device), '');
  assert.equal(addressProblemOf('http://127.0.0.1:3000/callback', device), '');
  assert.equal(addressProblemOf('http://portal.acme.example/callback', device), ADDRESS_PROBLEMS.loopbackOnly);
  assert.equal(addressProblemOf('com.acme.app:/callback', device), '');
  assert.equal(addressProblemOf('com.acme.app:/callback', server), ADDRESS_PROBLEMS.httpsOnly);
  assert.equal(addressProblemOf('javascript:alert(1)', device), ADDRESS_PROBLEMS.notAddress);
});

test('the first address that does not serve is named by its position', () => {
  const found = firstAddressProblem(['https://a.example/cb', 'http://localhost/cb'], { kind: CLIENT_KINDS.confidential });

  assert.deepEqual(found, { position: 1, problem: ADDRESS_PROBLEMS.httpsOnly });
  assert.equal(firstAddressProblem(['https://a.example/cb'], { kind: CLIENT_KINDS.confidential }), null);
  assert.equal(firstAddressProblem(Array(21).fill('https://a.example/cb')).problem, ADDRESS_PROBLEMS.tooMany);
});

test('an application needs a name and a return address; a service only a name', () => {
  const app = clientDraftOf(null, { family: CLIENT_FAMILIES.app });
  const service = clientDraftOf(null, { family: CLIENT_FAMILIES.service });

  assert.equal(app.kind, CLIENT_KINDS.confidential);
  assert.equal(service.kind, CLIENT_KINDS.machine);
  assert.deepEqual(Object.keys(clientProblemsOf(app)).sort(), ['name', 'redirectUris']);
  assert.deepEqual(Object.keys(clientProblemsOf(service)), ['name']);
  assert.deepEqual(clientProblemsOf({ ...app, name: 'Portal', redirectUris: ['https://a.example/cb'] }), {});
  assert.deepEqual(clientProblemsOf({ ...app, name: 'Portal', redirectUris: ['http://a.example/cb'] }).redirectUris, {
    position: 0,
    problem: ADDRESS_PROBLEMS.httpsOnly,
  });
});

test('a problem opens the tab that holds it', () => {
  assert.equal(tabOfClientProblems({}), '');
  assert.equal(tabOfClientProblems({ redirectUris: {} }), APP_TABS.addresses);
  assert.equal(tabOfClientProblems({ logoutUris: {} }), APP_TABS.addresses);
  assert.equal(tabOfClientProblems({ redirectUris: {}, name: {} }), APP_TABS.data);
  assert.equal(tabOfClientProblems({ redirectUris: {} }, { isNew: true }), APP_TABS.data);
});

test('registering says the kind and the organization; changing never does', () => {
  const draft = {
    ...clientDraftOf(null),
    name: ' Portal ',
    redirectUris: [' https://a.example/cb '],
    resources: ['https://api'],
  };
  const created = clientPayloadOf({ draft, organizationId: 'org-1' });
  const changed = clientPayloadOf({ draft, client: readClient(PORTAL), organizationId: 'org-1' });

  assert.equal(created.organization_id, 'org-1');
  assert.equal(created.kind, CLIENT_KINDS.confidential);
  assert.equal(created.name, 'Portal');
  assert.deepEqual(created.redirect_uris, ['https://a.example/cb']);
  assert.equal('permissions' in created, false);
  assert.equal(changed.id, PORTAL.id);
  assert.equal('kind' in changed, false);
  assert.equal('organization_id' in changed, false);
});

test('a service sends its permissions and no addresses', () => {
  const draft = { ...clientDraftOf(null, { family: CLIENT_FAMILIES.service }), name: 'Job', permissions: ['members.read'] };
  const payload = clientPayloadOf({ draft, organizationId: 'org-1' });

  assert.deepEqual(payload.permissions, ['members.read']);
  assert.equal('redirect_uris' in payload, false);
});

test('the kinds offered are the ones of the family the service knows', () => {
  const catalogs = { kinds: { machine: kind('machine'), public: kind('public'), confidential: kind('confidential') } };

  assert.deepEqual(kindsOf(catalogs, CLIENT_FAMILIES.app), [CLIENT_KINDS.confidential, CLIENT_KINDS.public]);
  assert.deepEqual(kindsOf(catalogs, CLIENT_FAMILIES.service), [CLIENT_KINDS.machine]);
  assert.deepEqual(kindsOf(null, CLIENT_FAMILIES.service), [CLIENT_KINDS.machine, CLIENT_KINDS.agent]);
});

/* Protected APIs */

test('an API is read with its permissions, its lifetime and whether it is of the organization', () => {
  const item = {
    id: 'res-1',
    identifier: 'https://api.acme.example/directorio',
    name: 'API del directorio',
    organization_id: 'org-1',
    permissions: ['members.read'],
    access_token_seconds: 600,
    signing_algorithm: kind('ES256'),
    created: { timestamp: NOW },
  };
  const resource = readResource(item, { organizationId: 'org-1' });

  assert.equal(resource.isOwn, true);
  assert.equal(resource.tokenSeconds, 600);
  assert.equal(resource.algorithm, 'ES256');
  assert.equal(resource.createdAt, NOW);
  assert.equal(readResource({ ...item, organization_id: '' }, { organizationId: 'org-1' }).isOwn, false);
  assert.equal(readResources([item, { ...item, id: 'gone', status: kind('deleted') }, { id: 'no-identifier' }]).length, 1);
});

test('the catalogs of an API fall back to the limits of the standard', () => {
  assert.deepEqual(readResourceCatalogs(null), { algorithms: [], minSeconds: 60, maxSeconds: 3600 });
  assert.deepEqual(
    readResourceCatalogs({
      success: true,
      result: { signing_algorithms: { a: kind('ES256'), b: kind('ML-DSA-65') }, access_token_seconds: { min: 120, max: 900 } },
    }),
    { algorithms: ['ES256', 'ML-DSA-65'], minSeconds: 120, maxSeconds: 900 },
  );
});

test('an identifier is an https address without parameters or a fragment', () => {
  assert.equal(isResourceIdentifier('https://api.acme.example/directorio'), true);
  assert.equal(isResourceIdentifier('http://api.acme.example'), false);
  assert.equal(isResourceIdentifier('https://api.acme.example?x=1'), false);
  assert.equal(isResourceIdentifier('https://api.acme.example/#a'), false);
  assert.equal(isResourceIdentifier('api.acme.example'), false);
});

test('a new API needs an identifier, a name and a lifetime within the limits', () => {
  const draft = resourceDraftOf(null, { algorithms: ['ES256'] });

  assert.equal(draft.tokenSeconds, '600');
  assert.equal(draft.algorithm, 'ES256');
  assert.deepEqual(resourceProblemsOf(draft), { identifier: 'required', name: 'required' });
  assert.deepEqual(resourceProblemsOf({ ...draft, identifier: 'http://x', name: 'API' }), { identifier: 'identifier' });
  assert.deepEqual(resourceProblemsOf({ ...draft, identifier: 'https://x.example', name: 'API', tokenSeconds: '30' }), {
    tokenSeconds: 'seconds',
  });
  assert.deepEqual(resourceProblemsOf({ ...draft, identifier: 'https://x.example', name: 'API', tokenSeconds: '4000' }), {
    tokenSeconds: 'seconds',
  });
  assert.deepEqual(resourceProblemsOf({ ...draft, identifier: 'https://x.example', name: 'API' }), {});
});

test('the identifier of an API is sent once and never changed', () => {
  const draft = { ...resourceDraftOf(null, { algorithms: ['ES256'] }), identifier: 'https://x.example', name: 'API' };
  const created = resourcePayloadOf({ draft, organizationId: 'org-1' });
  const changed = resourcePayloadOf({ draft, resource: { id: 'res-1' } });

  assert.equal(created.identifier, 'https://x.example');
  assert.equal(created.organization_id, 'org-1');
  assert.equal(created.access_token_seconds, 600);
  assert.equal(changed.id, 'res-1');
  assert.equal('identifier' in changed, false);
  assert.equal('organization_id' in changed, false);
  assert.deepEqual(resourceProblemsOf({ ...draft, identifier: '' }, { resource: { id: 'res-1' } }), {});
});

test('a repeated identifier is told apart from any other refusal', () => {
  assert.equal(isTaken({ success: false, status: 409 }), true);
  assert.equal(isTaken({ success: false, status: 400 }), false);
});

test('who uses an API is counted by family', () => {
  const clients = readClients([
    PORTAL,
    { ...PORTAL, id: 'm', name: 'Job', kind: kind('machine') },
    { ...PORTAL, id: 'n', name: 'Otro', resources: [] },
  ]);

  assert.deepEqual(usersOf('https://api.acme.example/directorio', clients), { apps: 1, services: 1 });
  assert.equal(minutesOf(600), 10);
  assert.equal(minutesOf(90), 0);
});

/* Product keys */

test('only the keys of products that still work are listed', () => {
  const keys = readProductKeys(
    [
      { id: 'k1', name: 'Backend', kind: kind('service'), key_hint: 'vps_k2m9…7f2a', last_used_at: NOW - HOUR },
      { id: 'k2', name: 'Pantalla', kind: kind('publishable'), expires_at: NOW + 90 * 24 * HOUR },
      { id: 'k3', name: 'Antigua' },
      { id: 'k4', name: 'Personal', kind: kind('personal') },
      { id: 'k5', name: 'Directorio', kind: kind('provisioning') },
      { id: 'k6', name: 'Revocada', kind: kind('service'), revoked_at: NOW - HOUR },
      { id: 'k7', name: 'Borrada', kind: kind('service'), status: kind('deleted') },
      { id: 'k8', name: 'Vencida', kind: kind('service'), expires_at: NOW - HOUR },
    ],
    { now: NOW, locale: 'es' },
  );

  assert.deepEqual(
    keys.map((key) => key.id),
    ['k3', 'k1', 'k2'],
  );
  assert.equal(keys[0].isFromBefore, true);
  assert.equal(keys[0].kind, KEY_KINDS.service);
  assert.equal(keys[1].hint, 'vps_k2m9…7f2a');
});

test('a key says its project, its kind and when it expires; a product only if chosen', () => {
  const draft = { name: ' Backend ', kind: KEY_KINDS.service, projectId: 'proj-1', productId: '', days: 0 };
  const forever = keyPayloadOf({ draft, organizationId: 'org-1', now: NOW });
  const dated = keyPayloadOf({ draft: { ...draft, productId: 'app-1', days: 90 }, organizationId: 'org-1', now: NOW });

  assert.deepEqual(forever, { organization_id: 'org-1', project_id: 'proj-1', name: 'Backend', kind: 'service' });
  assert.equal(dated.app_id, 'app-1');
  assert.equal(dated.expires_at, NOW + 90 * 24 * HOUR);
  assert.equal(expiryOf(0, NOW), null);
});

test('projects and products become the choices of a field', () => {
  assert.deepEqual(
    readChoices([
      { id: 'p1', name: 'Comercio' },
      { id: 'p2', slug: 'legal', project_id: 'p1' },
      { id: 'p3', name: 'Borrado', status: kind('deleted') },
    ]),
    [
      { value: 'p1', label: 'Comercio', projectId: '' },
      { value: 'p2', label: 'legal', projectId: 'p1' },
    ],
  );
});

/* What people allowed */

test('an access is read with what it allows, the newest first', () => {
  const grants = readGrants([
    { id: 'g1', user_id: 'u1', client_id: 'c1', client_name: 'Portal', scopes: ['openid'], granted_at: NOW - 48 * HOUR },
    {
      id: 'g2',
      user_id: 'u2',
      client_id: 'c2',
      client_name: 'Claude',
      scopes: ['offline_access'],
      resources: [{ identifier: 'https://api', name: 'API', permissions: ['members.read', 'teams.read'] }],
      granted_at: NOW,
    },
    { id: 'g3', user_id: 'u1', client_id: 'c2', granted_at: NOW - HOUR, ended_at: NOW },
  ]);

  assert.deepEqual(
    grants.map((grant) => grant.id),
    ['g2', 'g1'],
  );
  assert.equal(tellsIdentity(grants[0]), false);
  assert.equal(tellsIdentity(grants[1]), true);
  assert.deepEqual(grantLinesOf(grants[0], { 'members.read': 'Ver miembros' }), [
    { permission: 'Ver miembros', resource: 'API' },
    { permission: 'teams.read', resource: 'API' },
  ]);
  assert.equal(peopleOf(grants), 2);
  assert.equal(grantsOfClient(grants, 'c2').length, 1);
});

test('a person is named as the directory tells it, never by an id', () => {
  assert.equal(readPersonName({ profile: { display_name: 'Laura Gómez', first_name: 'L' } }), 'Laura Gómez');
  assert.equal(readPersonName({ profile: { first_name: 'Diego', last_name: 'Rojas' } }), 'Diego Rojas');
  assert.equal(readPersonName({ id: 'user-1' }), '');
});

test('the catalog of permissions gives choices and titles, without the deprecated ones', () => {
  const catalog = readPermissionCatalog({
    success: true,
    result: {
      permissions: {
        a: { name: 'members.read', title: 'Ver miembros' },
        b: { name: 'old.thing', title: 'Old', deprecated: true },
      },
    },
  });

  assert.deepEqual(catalog.options, [{ value: 'members.read', label: 'Ver miembros' }]);
  assert.deepEqual(catalog.titles, { 'members.read': 'Ver miembros' });
  assert.deepEqual(readPermissionCatalog(null), { options: [], titles: {} });
});

test('names are joined as the language does', () => {
  assert.equal(namesOf(['1 aplicación', '1 servicio'], 'es'), '1 aplicación y 1 servicio');
  assert.equal(namesOf(['API'], 'es'), 'API');
});

/* Texts */

const keysOf = (texts) =>
  Object.entries(texts).flatMap(([key, value]) =>
    value && typeof value === 'object' && !Array.isArray(value) ? keysOf(value).map((inner) => `${key}.${inner}`) : [key],
  );

test('both languages hold the same texts', () => {
  assert.deepEqual(keysOf(ORGANIZATION_APPLICATIONS_COPY.es), keysOf(ORGANIZATION_APPLICATIONS_COPY.en));
});

test('no text uses a middle dot as a separator', () => {
  assert.equal(JSON.stringify(ORGANIZATION_APPLICATIONS_COPY).includes('·'), false);
});

test('a host replaces a text and keeps the rest', () => {
  const copy = organizationApplicationsCopyOf({ locale: 'es', copy: { applications: { panel: { title: 'Integraciones' } } } });

  assert.equal(copy.applications.panel.title, 'Integraciones');
  assert.equal(copy.applications.apps.title, 'Aplicaciones');
  assert.equal(copy.common.cancel, 'Cancelar');
  assert.equal(copy.proof.lead, copy.applications.panel.proofLead);
});
