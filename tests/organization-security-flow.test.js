import { test } from 'node:test';
import assert from 'node:assert/strict';

import { ruleSummaryOf } from '../src/components/security/organization/rules/rule-texts.js';
import {
  AUTH_MODES,
  CLIENT_AUTHENTICATION,
  CONDITION_KINDS,
  CONNECTOR_TABS,
  DOMAIN_OUTCOMES,
  MATCHES,
  ORGANIZATION_PERMISSIONS,
  PROVIDER_TYPES,
  RULE_EFFECTS,
  RULE_EVENTS,
  RULE_OUTCOMES,
  RULE_TABS,
  conditionKindsLeft,
  connectorCatalogsReady,
  connectorDraftsAllowed,
  domainClaimProblemOf,
  connectorDraftOf,
  connectorPayloadOf,
  connectorProblemsOf,
  expiryOf,
  isDomainName,
  isNetwork,
  newCondition,
  newRule,
  readConnector,
  readConnectorCatalogs,
  readDecision,
  readDomain,
  memberSessionsQueryOf,
  readMemberSessions,
  readPersonSessions,
  firstNameOfPerson,
  readDomainAnswer,
  readPolicy,
  readRule,
  readRuleAnswer,
  readRuleCatalogs,
  returnAddressesOf,
  ruleProblemsOf,
  rulePayloadOf,
  tabOfProblems,
  tabOfRuleProblems,
} from '../src/components/security/organization/shared/organization-security-flow.js';
import { organizationSecurityCopyOf } from '../src/components/security/organization/shared/organization-security.copy.js';

const ORGANIZATION = 'org-0001';
const TENANT = '11111111-2222-4333-8444-555555555555';
const CALLBACK = 'https://api.veripass.example/security/auth/federated/callback';

/* A connector as the portal form that came before this panel wrote it, and as production holds it. */
const PRODUCTION_ENTRA = {
  id: 'oip-0001',
  organization_id: ORGANIZATION,
  identity_provider_id: 'idp-entra_oidc',
  provider_type: { id: 2, name: 'entra_oidc', title: 'Microsoft Entra ID' },
  auth_mode: { id: 3, name: 'hybrid', title: 'Hybrid' },
  status: { id: 1, name: 'active', title: 'Active' },
  created: { timestamp: '1797632363249' },
  oidc_config: {
    tenant_id: TENANT,
    client_id: 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee',
    has_client_secret: true,
    authority: `https://login.microsoftonline.com/${TENANT}/v2.0`,
    redirect_uri: CALLBACK,
    scopes: ['openid', 'profile', 'email'],
    domain_hints: ['acme.example'],
    response_type: 'code',
  },
  claim_mapping: {
    subject_claim: 'oid',
    email_claim: 'preferred_username',
    name_claim: 'name',
    given_name_claim: 'given_name',
    family_name_claim: 'family_name',
  },
};

const CATALOGS = readConnectorCatalogs({
  success: true,
  result: {
    provider_types: {
      local: { id: 1, name: 'local' },
      entra_oidc: { id: 2, name: 'entra_oidc' },
      oidc: { id: 4, name: 'oidc' },
      saml: { id: 6, name: 'saml' },
      ldap: { id: 7, name: 'ldap' },
    },
    auth_modes: {
      local_only: { id: 1, name: 'local_only' },
      entra_only: { id: 2, name: 'entra_only' },
      hybrid: { id: 3, name: 'hybrid' },
    },
    statuses: { active: { id: 1, name: 'active' }, inactive: { id: 2, name: 'inactive' } },
  },
});

test('the permissions the panel asks about are the ones of the catalog', () => {
  assert.deepEqual(Object.values(ORGANIZATION_PERMISSIONS), [
    'identity_providers.read',
    'identity_providers.manage',
    'users.read',
    'users.manage',
  ]);
  assert.equal(readDecision({ success: true, result: { decision: 'allow' } }), true);
  assert.equal(readDecision({ success: true, result: { decision: 'challenge' } }), true);
  assert.equal(readDecision({ success: true, result: { decision: 'deny' } }), false);
  assert.equal(readDecision({ success: false }), false);
});

test('the catalogs leave out the types that are no connector and answer by name', () => {
  assert.equal(CATALOGS.ok, true);
  assert.deepEqual(CATALOGS.types, ['entra_oidc', 'oidc', 'saml', 'ldap']);
  assert.equal(CATALOGS.authModes.hybrid.id, 3);
  assert.equal(CATALOGS.statuses.inactive.id, 2);
  assert.equal(readConnectorCatalogs({ success: false }).ok, false);
});

test('a production Entra connector is read without its secret and named by its type when it has no name', () => {
  const connector = readConnector(PRODUCTION_ENTRA);

  assert.equal(connector.type, PROVIDER_TYPES.entra);
  assert.equal(connector.protocol, 'oidc');
  assert.equal(connector.name, '');
  assert.equal(connector.isOn, true);
  assert.equal(connector.mode, AUTH_MODES.hybrid);
  assert.equal(connector.hasClientSecret, true);
  assert.deepEqual(connector.domains, ['acme.example']);
  assert.equal(connector.createdAt, 1797632363249);

  const draft = connectorDraftOf(connector);

  assert.equal(draft.clientSecret, '');
  assert.equal(draft.tenantId, TENANT);
  assert.equal(draft.clientAuth, CLIENT_AUTHENTICATION.post);
  assert.equal(draft.subjectClaim, 'oid');
  assert.deepEqual(connectorProblemsOf(draft, { connector }), {});
});

test('saving a production Entra connector keeps every field the form does not draw', () => {
  const connector = readConnector(PRODUCTION_ENTRA);
  const draft = { ...connectorDraftOf(connector), name: 'Corporate Entra' };
  const body = connectorPayloadOf({ draft, connector, organizationId: ORGANIZATION, catalogs: CATALOGS, addresses: {} });

  assert.equal(body.id, 'oip-0001');
  assert.equal(body.organization_id, undefined);
  assert.equal(body.provider_type, undefined);
  assert.equal(body.display_name, 'Corporate Entra');
  assert.deepEqual(body.auth_mode, { id: 3, name: 'hybrid' });
  assert.deepEqual(body.status, { id: 1, name: 'active' });
  assert.equal(body.oidc_config.authority, PRODUCTION_ENTRA.oidc_config.authority);
  assert.equal(body.oidc_config.response_type, 'code');
  assert.equal(body.oidc_config.redirect_uri, CALLBACK);
  assert.equal(body.oidc_config.tenant_id, TENANT);
  assert.deepEqual(body.oidc_config.domain_hints, ['acme.example']);
  assert.deepEqual(body.oidc_config.scopes, ['openid', 'profile', 'email']);
  assert.deepEqual(body.claim_mapping, PRODUCTION_ENTRA.claim_mapping);
});

test('a secret travels only when it was typed, and the flags of the reading never travel', () => {
  const connector = readConnector(PRODUCTION_ENTRA);
  const kept = connectorPayloadOf({ draft: connectorDraftOf(connector), connector, catalogs: CATALOGS });

  assert.equal('client_secret' in kept.oidc_config, false);
  assert.equal('has_client_secret' in kept.oidc_config, false);
  assert.equal('has_bind_password' in kept.oidc_config, false);

  const replaced = connectorPayloadOf({
    draft: { ...connectorDraftOf(connector), clientSecret: 'new-value' },
    connector,
    catalogs: CATALOGS,
  });

  assert.equal(replaced.oidc_config.client_secret, 'new-value');
});

test('the address a connector returns to is set once and never replaced', () => {
  const addresses = returnAddressesOf('https://api.veripass.example/');

  assert.equal(addresses.callback, CALLBACK);
  assert.equal(addresses.acs, 'https://api.veripass.example/security/auth/federated/saml/acs');

  const stored = readConnector({
    ...PRODUCTION_ENTRA,
    oidc_config: { ...PRODUCTION_ENTRA.oidc_config, redirect_uri: 'https://old.example/callback' },
  });
  const body = connectorPayloadOf({ draft: connectorDraftOf(stored), connector: stored, catalogs: CATALOGS, addresses });

  assert.equal(body.oidc_config.redirect_uri, 'https://old.example/callback');
});

test('a new connector names its organization and its type, and takes the address of this service', () => {
  const draft = {
    ...connectorDraftOf(null, { type: PROVIDER_TYPES.entra }),
    name: 'Microsoft Entra ID',
    tenantId: TENANT,
    clientId: 'client',
    clientSecret: 'secret',
  };
  const body = connectorPayloadOf({
    draft,
    organizationId: ORGANIZATION,
    catalogs: CATALOGS,
    addresses: returnAddressesOf('https://api.veripass.example'),
  });

  assert.equal(body.organization_id, ORGANIZATION);
  assert.deepEqual(body.provider_type, { name: 'entra_oidc' });
  assert.equal(body.id, undefined);
  assert.equal(body.oidc_config.redirect_uri, CALLBACK);
  assert.equal(body.oidc_config.client_secret, 'secret');
  assert.deepEqual(body.oidc_config.scopes, ['openid', 'profile', 'email']);
  assert.deepEqual(body.claim_mapping, {});
});

test('a SAML connector returns to the assertion address and a plain LDAP address asks for StartTLS', () => {
  const addresses = returnAddressesOf('https://api.veripass.example');
  const saml = connectorPayloadOf({
    draft: {
      ...connectorDraftOf(null, { type: PROVIDER_TYPES.saml }),
      entryPoint: 'https://idp.example/sso',
      idpIssuer: 'https://idp.example',
      certificates: ['MIIC'],
    },
    organizationId: ORGANIZATION,
    catalogs: CATALOGS,
    addresses,
  });

  assert.equal(saml.oidc_config.redirect_uri, addresses.acs);
  assert.deepEqual(saml.oidc_config.idp_certificates, ['MIIC']);
  assert.equal('client_id' in saml.oidc_config, false);
  assert.deepEqual([saml.oidc_config.sign_requests, saml.oidc_config.decrypt_assertions], [false, false]);

  const keyed = connectorDraftOf({ type: PROVIDER_TYPES.saml, config: { sign_requests: true, decrypt_assertions: true } });

  assert.deepEqual([keyed.signRequests, keyed.decryptAssertions], [true, true]);

  const ldap = connectorPayloadOf({
    draft: {
      ...connectorDraftOf(null, { type: PROVIDER_TYPES.ldap }),
      url: 'ldap://directory.example',
      baseDn: 'dc=example',
      bindDn: 'cn=reader',
      bindPassword: 'value',
    },
    organizationId: ORGANIZATION,
    catalogs: CATALOGS,
    addresses,
  });

  assert.equal(ldap.oidc_config.start_tls, true);
  assert.equal('redirect_uri' in ldap.oidc_config, false);
  assert.deepEqual(ldap.claim_mapping, {});
});

test('what a draft is missing is told by field and opens its tab', () => {
  const empty = connectorProblemsOf(connectorDraftOf(null, { type: PROVIDER_TYPES.oidc }));

  assert.deepEqual(empty, { clientId: 'required', clientSecret: 'required', issuer: 'required' });
  assert.equal(tabOfProblems(empty), CONNECTOR_TABS.connection);
  assert.equal(
    connectorProblemsOf({ ...connectorDraftOf(null, { type: PROVIDER_TYPES.oidc }), issuer: 'http://plain.example' }).issuer,
    'https',
  );

  const returns = connectorProblemsOf({
    ...connectorDraftOf(readConnector(PRODUCTION_ENTRA)),
    clientSecret: 'value',
    returns: ['not an address'],
  });

  assert.deepEqual(returns, { returns: 'address' });
  assert.equal(tabOfProblems(returns), CONNECTOR_TABS.access);
  assert.equal(tabOfProblems({}), '');
});

test('a domain is read with its record, and a refusal says why', () => {
  const pending = readDomain({
    id: 'dom-1',
    domain: 'acme.example',
    state: { name: 'pending' },
    verification: { record_name: '_veripass-challenge.acme.example', record_value: 'veripass-domain-verification=abc' },
  });

  assert.equal(pending.isProved, false);
  assert.equal(pending.recordName, '_veripass-challenge.acme.example');
  assert.equal(readDomainAnswer({ success: true, result: { state: { name: 'verified' } } }).outcome, DOMAIN_OUTCOMES.proved);
  assert.equal(readDomainAnswer({ success: true, result: { state: { name: 'pending' } } }).outcome, DOMAIN_OUTCOMES.claimed);
  assert.deepEqual(readDomainAnswer({ success: false, status: 409 }), { outcome: DOMAIN_OUTCOMES.taken, status: 409 });
  assert.deepEqual(readDomainAnswer({ success: false, status: 400 }), { outcome: DOMAIN_OUTCOMES.refused, status: 400 });
  assert.equal(readDomainAnswer({ success: false, status: 429 }).outcome, DOMAIN_OUTCOMES.limited);
  assert.equal(readDomainAnswer({ success: false, status: 500 }).outcome, DOMAIN_OUTCOMES.failed);
  assert.equal(isDomainName('acme.example'), true);
  assert.equal(isDomainName('https://acme.example'), false);
  assert.equal(isDomainName('acme'), false);
});

test('the policy and the lifetime of a directory key are read plainly', () => {
  assert.equal(
    readPolicy({ success: true, result: { items: [{ second_factor: { requirement: { name: 'required' } } }] } }).requirement,
    'required',
  );
  assert.deepEqual(readPolicy({ success: true, result: { items: [] } }), { ok: false, requirement: 'optional' });
  assert.equal(expiryOf(0), null);
  assert.equal(expiryOf(90, 1000), 1000 + 90 * 24 * 60 * 60 * 1000);
});

const STORED_RULE = {
  id: 'rule-1',
  name: 'Only from the office',
  is_enabled: true,
  effect: 'deny',
  applies_to: { events: ['sign_in'], roles: ['organization_member'], permissions: [], except_administrators: true },
  conditions: {
    schedule: { match: 'outside', timezone: 'America/Bogota', days: [1, 2, 3, 4, 5], from: '07:00', to: '19:00' },
    networks: { match: 'outside', cidrs: ['203.0.113.0/24'] },
  },
};

test('a rule is read with its conditions in a fixed order and written back the same', () => {
  const rule = readRule(STORED_RULE);

  assert.deepEqual(
    rule.conditions.map((condition) => condition.kind),
    [CONDITION_KINDS.networks, CONDITION_KINDS.schedule],
  );
  assert.equal(rule.exceptAdministrators, true);
  assert.deepEqual(ruleProblemsOf(rule), {});

  const body = rulePayloadOf({ rule, organizationId: ORGANIZATION });

  assert.equal(body.id, 'rule-1');
  assert.equal(body.organization_id, undefined);
  assert.deepEqual(body.applies_to, STORED_RULE.applies_to);
  assert.deepEqual(body.conditions, STORED_RULE.conditions);
});

test('a new rule refuses a sign-in, leaves out who administers and names its organization', () => {
  const rule = { ...newRule(), name: 'Known devices', conditions: [newCondition(CONDITION_KINDS.device)] };
  const body = rulePayloadOf({ rule, organizationId: ORGANIZATION });

  assert.equal(body.organization_id, ORGANIZATION);
  assert.equal(body.effect, RULE_EFFECTS.deny);
  assert.deepEqual(body.applies_to.events, [RULE_EVENTS.signIn]);
  assert.equal(body.applies_to.except_administrators, true);
  assert.deepEqual(body.conditions, { device: 'unknown' });
});

test('what only a sign-in knows never travels on a rule about actions, and permissions only on one', () => {
  const rule = {
    ...newRule(),
    name: 'Risky actions',
    events: [RULE_EVENTS.signIn, RULE_EVENTS.action],
    permissions: ['users.manage'],
    conditions: [newCondition(CONDITION_KINDS.risk), newCondition(CONDITION_KINDS.device)],
  };
  const body = rulePayloadOf({ rule, organizationId: ORGANIZATION });

  assert.deepEqual(body.conditions, { device: 'unknown' });
  assert.deepEqual(body.applies_to.permissions, ['users.manage']);
  assert.deepEqual(rulePayloadOf({ rule: { ...rule, events: [RULE_EVENTS.signIn] } }).applies_to.permissions, []);
  assert.equal(conditionKindsLeft({ conditions: [], events: [RULE_EVENTS.action] }).includes(CONDITION_KINDS.risk), false);
  assert.equal(conditionKindsLeft({ conditions: [], events: [RULE_EVENTS.signIn] }).includes(CONDITION_KINDS.risk), true);
  assert.equal(
    conditionKindsLeft({ conditions: [{ kind: CONDITION_KINDS.networks }], events: [RULE_EVENTS.signIn] }).includes(
      CONDITION_KINDS.networks,
    ),
    false,
  );
});

test('what a rule is missing is told by field and by condition', () => {
  const empty = ruleProblemsOf(newRule());

  assert.deepEqual(empty, { name: 'required', conditions: 'required' });
  assert.equal(tabOfRuleProblems(empty), RULE_TABS.what);

  const bad = ruleProblemsOf({
    ...newRule(),
    name: 'Rule',
    conditions: [
      { kind: CONDITION_KINDS.networks, match: MATCHES.outside, values: ['not a network'] },
      { kind: CONDITION_KINDS.schedule, match: MATCHES.outside, days: [], from: '07:00', to: '19:00', timezone: 'UTC' },
      { kind: CONDITION_KINDS.methods, values: [] },
    ],
  });

  assert.deepEqual(bad, { 0: 'network', 1: 'schedule', 2: 'required' });
  assert.equal(tabOfRuleProblems(bad), RULE_TABS.when);
  assert.equal(isNetwork('203.0.113.0/24'), true);
  assert.equal(isNetwork('203.0.113.0'), false);
});

test('a refused rule tells a lock-out from any other refusal', () => {
  assert.equal(readRuleAnswer({ success: true }).outcome, RULE_OUTCOMES.done);
  assert.equal(readRuleAnswer({ success: false, status: 409 }).outcome, RULE_OUTCOMES.lockOut);
  assert.equal(readRuleAnswer({ success: false, status: 400 }).outcome, RULE_OUTCOMES.refused);
  assert.equal(readRuleAnswer({ success: false, status: 500 }).outcome, RULE_OUTCOMES.failed);
  assert.deepEqual(
    readRuleCatalogs({ success: true, result: { risk_levels: { low: { name: 'low' }, high: { name: 'high' } }, max_rules: 50 } }),
    { ok: true, devices: [], risks: ['high'], methods: [], maxRules: 50 },
  );
});

test('a rule is told in one sentence, in both languages', () => {
  const rule = readRule(STORED_RULE);
  const spanish = ruleSummaryOf(rule, { copy: organizationSecurityCopyOf({ locale: 'es' }), locale: 'es' });
  const english = ruleSummaryOf(rule, { copy: organizationSecurityCopyOf({ locale: 'en' }), locale: 'en' });

  assert.match(spanish, /^Niega al entrar, fuera de la red 203\.0\.113\.0\/24, fuera de lunes a viernes, de 07:00 a 19:00/);
  assert.match(spanish, /No aplica a quien administra$/);
  assert.match(english, /203\.0\.113\.0\/24/);
  assert.doesNotMatch(english, /undefined|\{/);
  assert.doesNotMatch(spanish, /undefined|\{/);
});

test('the copy of the panel keeps the texts of the account and names the organization in the proof', () => {
  const copy = organizationSecurityCopyOf({ locale: 'es', copy: { organization: { panel: { title: 'Seguridad' } } } });

  assert.equal(copy.organization.panel.title, 'Seguridad');
  assert.equal(copy.proof.title, 'Confirma que eres tú');
  assert.match(copy.proof.lead, /la organización/);
  assert.equal(typeof copy.common.cancel, 'string');
  assert.deepEqual(
    Object.keys(organizationSecurityCopyOf({ locale: 'en' }).organization).sort(),
    Object.keys(copy.organization).sort(),
  );
});

test('the people who have the organization open are read with their counts, and a refusal is never an empty list', () => {
  const now = 1_800_000_000_000;
  const read = readMemberSessions(
    {
      success: true,
      result: {
        items: [
          {
            user_id: 'u1',
            display_name: ' Laura Rojas ',
            email: 'laura@acme.example',
            sessions: 3,
            last_seen_at: now - 1000,
            is_me: true,
          },
          { user_id: 'u2', display_name: 'Diego Mora', email: 'diego@acme.example', sessions: 1, last_seen_at: now - 3_600_000 },
          { display_name: 'Nobody' },
        ],
        totalItems: 9,
        sessions: 14,
        oldest_authenticated_at: now - 86_400_000,
        is_complete: false,
        can_close: true,
      },
    },
    { now },
  );

  assert.equal(read.ok, true);
  assert.deepEqual(
    read.people.map((person) => [person.id, person.name, person.sessions, person.isActiveNow, person.isMe]),
    [
      ['u1', 'Laura Rojas', 3, true, true],
      ['u2', 'Diego Mora', 1, false, false],
    ],
  );
  assert.deepEqual([read.peopleCount, read.sessions, read.isComplete, read.canClose], [9, 14, false, true]);
  assert.deepEqual(readMemberSessions({ success: false, status: 403 }), { ok: false, isForbidden: true, people: [] });
  assert.equal(readMemberSessions({ success: true, result: {} }).ok, false);
});

test('the sessions of a person carry the device and the country, never an address', () => {
  const now = 1_800_000_000_000;
  const read = readPersonSessions(
    {
      success: true,
      result: {
        items: [
          {
            id: 's1',
            methods: ['password', 'authenticator', 7],
            authenticated_at: now - 86_400_000,
            last_seen_at: now - 60_000,
            client: { user_agent: 'Mozilla/5.0 (Windows NT 10.0) Chrome/131.0', country: 'CO', ip: '203.0.113.9' },
            is_current: false,
          },
          { id: 's2', authenticated_at: now - 1000, client: {}, is_current: true },
        ],
        user: { user_id: 'u2', display_name: 'Diego Mora', email: 'diego@acme.example' },
        is_me: false,
        can_close: false,
      },
    },
    { now },
  );

  assert.equal(read.ok, true);
  assert.deepEqual(read.sessions[0].methods, ['password', 'authenticator']);
  assert.equal(read.sessions[0].country, 'CO');
  assert.equal('ip' in read.sessions[0], false);
  assert.deepEqual([read.sessions[0].isActiveNow, read.sessions[1].isCurrent, read.sessions[1].isActiveNow], [true, true, true]);
  assert.deepEqual([read.person.name, read.isMe, read.canClose], ['Diego Mora', false, false]);
  assert.equal(readPersonSessions({ success: false, status: 404 }).ok, false);
  assert.equal(firstNameOfPerson('  Diego Andrés Mora '), 'Diego');
});

test('the open-sessions query sends the search text only when one is typed', () => {
  const empty = memberSessionsQueryOf({ organizationId: ORGANIZATION, text: '', page: 1 });

  assert.equal('text' in empty, false);
  assert.deepEqual(empty, { queryselector: 'organization-id', search: ORGANIZATION, page: 1, pageSize: 6 });
  assert.equal('text' in memberSessionsQueryOf({ organizationId: ORGANIZATION, text: '   ' }), false);
  assert.equal(memberSessionsQueryOf({ organizationId: ORGANIZATION, text: ' ana ', page: 2 }).text, 'ana');
});

test('a connector is saved only with catalogs that carry its statuses', () => {
  assert.equal(connectorCatalogsReady(CATALOGS), true);
  assert.equal(connectorCatalogsReady(readConnectorCatalogs({ success: false, status: 500 })), false);
  assert.equal(connectorCatalogsReady(readConnectorCatalogs({ success: true, result: { statuses: {} } })), false);
  assert.equal(connectorCatalogsReady(null), false);
});

test('a 409 when claiming a domain is the limit of domains, not another organization', () => {
  assert.equal(domainClaimProblemOf(readDomainAnswer({ success: false, status: 409 })), 'full');
  assert.equal(domainClaimProblemOf(readDomainAnswer({ success: false, status: 400 })), 'public');
  assert.equal(domainClaimProblemOf(readDomainAnswer({ success: false, status: 500 })), 'failed');
  assert.ok(organizationSecurityCopyOf({ locale: 'es' }).organization.domains.full);
  assert.ok(organizationSecurityCopyOf({ locale: 'en' }).organization.domains.full);
});

test('a connector of a service that keeps drafts is saved as one with what is not known yet left empty', () => {
  const withDrafts = readConnectorCatalogs({
    success: true,
    result: {
      provider_types: { saml: { id: 6, name: 'saml' } },
      auth_modes: { hybrid: { id: 3, name: 'hybrid' } },
      statuses: { active: { id: 1, name: 'active' }, inactive: { id: 0, name: 'inactive' }, draft: { id: 5, name: 'draft' } },
    },
  });
  const empty = connectorDraftOf(null, { type: PROVIDER_TYPES.saml });
  const body = connectorPayloadOf({ draft: empty, organizationId: ORGANIZATION, catalogs: withDrafts, asDraft: true });

  assert.equal(connectorDraftsAllowed(withDrafts), true);
  assert.equal(connectorDraftsAllowed(CATALOGS), false);
  assert.deepEqual(connectorProblemsOf(empty, { asDraft: true }), {});
  assert.deepEqual(connectorProblemsOf({ ...empty, entryPoint: 'http://plain.example' }, { asDraft: true }), {
    entryPoint: 'https',
  });
  assert.deepEqual(body.status, { id: 5, name: 'draft' });
});

test('a draft is read with what it still needs, and opening it means switching it on', () => {
  const draft = readConnector({
    id: 'oip-draft',
    status: { id: 5, name: 'draft' },
    provider_type: { name: 'saml' },
    auth_mode: { name: 'hybrid' },
    oidc_config: { redirect_uri: 'https://veripass.test/security/auth/saml/callback' },
    missing_settings: ['entry_point', 'idp_issuer', 'idp_certificates'],
  });

  assert.equal(draft.isDraft, true);
  assert.equal(draft.isOn, false);
  assert.deepEqual(draft.missingSettings, ['entry_point', 'idp_issuer', 'idp_certificates']);
  assert.equal(connectorDraftOf(draft).isOn, true);
  assert.equal(connectorDraftOf(readConnector(PRODUCTION_ENTRA)).isOn, readConnector(PRODUCTION_ENTRA).isOn);
});
