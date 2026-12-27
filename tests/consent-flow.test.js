import { test } from 'node:test';
import assert from 'node:assert/strict';

import { CONSENT_COPY, consentCopyOf } from '../src/components/auth/consent/shared/consent.copy.js';
import {
  CONSENT_DECISIONS,
  CONSENT_PHASES,
  CONSENT_PROBLEMS,
  CONSENT_VIEWS,
  consentLinesOf,
  consentPostOf,
  consentViewOf,
  grantOf,
  organizationOf,
  originNoticeOf,
  problemOf,
  readConsent,
} from '../src/components/auth/consent/shared/consent-flow.js';

const keysOf = (value, path = '') =>
  Object.entries(value).flatMap(([key, inner]) =>
    typeof inner === 'object' ? keysOf(inner, `${path}${key}.`) : [`${path}${key}`],
  );
const marksOf = (text) => (String(text).match(/\{[a-z]+\}/gi) || []).sort().join();
const at = (value, path) => path.split('.').reduce((inner, key) => inner[key], value);

const WORKFLOWS_READ = { name: 'workflows.read', title: 'Read the workflows' };
const WORKFLOWS_RUN = { name: 'workflows.run', title: 'Run workflows in your name' };
const MEMBERS_READ = { name: 'members.read', title: 'See members' };

/** The model as the service answers it today: an organization is an id and a name. */
const answered = (overrides = {}) => ({
  application: 'Claude',
  host: 'claude.ai',
  is_self_registered: false,
  account: 'laura.gomez@acme.co',
  organizations: [
    { id: 'org-acme', name: 'Acme S.A.S.' },
    { id: 'org-andina', name: 'Andina Logística' },
  ],
  scopes: ['openid', 'profile', 'email'],
  resources: [{ name: 'Sommatic', permissions: [WORKFLOWS_READ, WORKFLOWS_RUN] }],
  ...overrides,
});

/** The same model when each organization also says what the person holds in it. */
const withHeld = (overrides = {}) =>
  answered({
    organizations: [
      { id: 'org-acme', name: 'Acme S.A.S.', permissions: ['workflows.read', 'workflows.run', 'members.read'] },
      { id: 'org-andina', name: 'Andina Logística', permissions: ['members.read'] },
      { id: 'org-nova', name: 'Nova Labs', permissions: [{ name: 'workflows.read' }] },
    ],
    ...overrides,
  });

const textsOf = (lines) => lines.map((line) => line.text);
const english = consentCopyOf();

test('Every text exists in both languages, with the same marks to fill', () => {
  const paths = keysOf(CONSENT_COPY.en).sort();

  assert.deepEqual(keysOf(CONSENT_COPY.es).sort(), paths);

  paths.forEach((path) => {
    assert.equal(marksOf(at(CONSENT_COPY.es, path)), marksOf(at(CONSENT_COPY.en, path)), path);
  });
});

test('No text uses a middle dot as a separator', () => {
  ['en', 'es'].forEach((locale) => {
    keysOf(CONSENT_COPY[locale]).forEach((path) => {
      assert.ok(!at(CONSENT_COPY[locale], path).includes('·'), `${locale}.${path}`);
    });
  });
});

test('The locale picks the language, a host replaces a text, and the rest stays', () => {
  assert.equal(consentCopyOf({ locale: 'es' }).ask.allow, 'Permitir');
  assert.equal(consentCopyOf({ locale: 'es-CO' }).ask.allow, 'Permitir');
  assert.equal(consentCopyOf({ locale: 'fr' }).ask.allow, 'Allow');

  const copy = consentCopyOf({ copy: { ask: { allow: 'Connect', unknown: 'ignored' } } });

  assert.equal(copy.ask.allow, 'Connect');
  assert.equal(copy.ask.cancel, 'Cancel');
  assert.equal(copy.ask.unknown, undefined);
});

test('Every problem of the service has a sentence in both languages', () => {
  Object.values(CONSENT_PROBLEMS).forEach((name) => {
    assert.ok(CONSENT_COPY.en.problems[name], `en ${name}`);
    assert.ok(CONSENT_COPY.es.problems[name], `es ${name}`);
  });
});

test('The model of the service is read as it is answered', () => {
  const consent = readConsent(answered());

  assert.equal(consent.isReadable, true);
  assert.equal(consent.application, 'Claude');
  assert.equal(consent.host, 'claude.ai');
  assert.equal(consent.isVerified, true);
  assert.equal(consent.account, 'laura.gomez@acme.co');
  assert.deepEqual(consent.organizations, [
    { id: 'org-acme', name: 'Acme S.A.S.', held: null },
    { id: 'org-andina', name: 'Andina Logística', held: null },
  ]);
  assert.deepEqual(consent.scopes, ['openid', 'profile', 'email']);
  assert.deepEqual(consent.resources, [{ name: 'Sommatic', permissions: [WORKFLOWS_READ, WORKFLOWS_RUN], isConnector: false }]);
  assert.equal(consent.connector, '');
});

test('An application that asks only for the connector of Veripass is said to connect to it', () => {
  const connector = { name: 'Veripass', is_connector: true, permissions: [{ name: 'identity.read', title: 'Know who you are' }] };

  assert.equal(readConsent(answered({ resources: [connector] })).connector, 'Veripass');
  assert.equal(
    readConsent(answered({ resources: [connector, { name: 'Sommatic', permissions: [WORKFLOWS_READ] }] })).connector,
    '',
  );
  assert.equal(readConsent(answered({ resources: [{ ...connector, is_connector: 'true' }] })).connector, '');
});

test('What a person holds in an organization is read when the entry carries it, by name', () => {
  const consent = readConsent(withHeld());

  assert.deepEqual(consent.organizations[0].held, ['workflows.read', 'workflows.run', 'members.read']);
  assert.deepEqual(consent.organizations[2].held, ['workflows.read']);
});

test('An application is verified only when the service says it did not register itself', () => {
  assert.equal(readConsent(answered({ is_self_registered: true })).isVerified, false);
  assert.equal(readConsent(answered({ is_self_registered: undefined })).isVerified, false);
  assert.equal(readConsent(answered({ is_self_registered: 'false' })).isVerified, false);
});

test('A model that is not the shape of the service cannot be read', () => {
  const broken = [
    null,
    undefined,
    'consent',
    [],
    {},
    answered({ application: '' }),
    answered({ application: { name: 'Claude' } }),
    answered({ organizations: [] }),
    answered({ organizations: null }),
    answered({ organizations: [{ name: 'Acme S.A.S.' }] }),
    answered({ organizations: ['org-acme'] }),
    answered({ scopes: 'openid profile' }),
    answered({ scopes: ['openid', 7] }),
    answered({ resources: null }),
    answered({ resources: [{ name: 'Sommatic' }] }),
    answered({ resources: [{ name: 'Sommatic', permissions: ['workflows.read'] }] }),
    answered({ resources: [{ permissions: [WORKFLOWS_READ] }] }),
  ];

  broken.forEach((model, index) => {
    assert.deepEqual(readConsent(model), { isReadable: false }, `model ${index}`);
  });
});

test('A request that asks for nothing is not a consent to draw', () => {
  assert.equal(readConsent(answered({ scopes: [], resources: [] })).isReadable, false);
  assert.equal(readConsent(answered({ scopes: [], resources: [{ name: 'Sommatic', permissions: [] }] })).isReadable, false);
  assert.equal(readConsent(answered({ scopes: ['openid'], resources: [] })).isReadable, true);
});

test('A missing name of an organization or of a permission falls back to its identifier', () => {
  const consent = readConsent(
    answered({
      organizations: [{ id: 'org-acme' }],
      resources: [{ name: 'Sommatic', permissions: [{ name: 'workflows.read' }] }],
    }),
  );

  assert.equal(consent.organizations[0].name, 'org-acme');
  assert.equal(consent.resources[0].permissions[0].title, 'workflows.read');
});

test('The organization chosen is the one of the id, or the first', () => {
  const consent = readConsent(answered());

  assert.equal(organizationOf({ consent, organizationId: 'org-andina' }).id, 'org-andina');
  assert.equal(organizationOf({ consent, organizationId: 'org-of-somebody-else' }).id, 'org-acme');
  assert.equal(organizationOf({ consent }).id, 'org-acme');
  assert.equal(organizationOf({ consent: readConsent(null), organizationId: 'org-acme' }), null);
});

test('The application gets, of what it asked, the part the person holds in the organization', () => {
  const consent = readConsent(withHeld());
  const inAcme = grantOf({ consent, organizationId: 'org-acme' });
  const inNova = grantOf({ consent, organizationId: 'org-nova' });

  assert.deepEqual(inAcme.organization, { id: 'org-acme', name: 'Acme S.A.S.' });
  assert.deepEqual(inAcme.resources, [{ name: 'Sommatic', permissions: [WORKFLOWS_READ, WORKFLOWS_RUN] }]);
  assert.equal(inAcme.canAllow, true);
  assert.equal(inAcme.isHeldKnown, true);
  assert.deepEqual(inNova.resources, [{ name: 'Sommatic', permissions: [WORKFLOWS_READ] }]);
  assert.equal(inNova.canAllow, true);
});

test('Holding none of what is asked means the application cannot be allowed there', () => {
  const inAndina = grantOf({ consent: readConsent(withHeld()), organizationId: 'org-andina' });

  assert.deepEqual(inAndina.resources, []);
  assert.equal(inAndina.canAllow, false);
  assert.deepEqual(inAndina.organization, { id: 'org-andina', name: 'Andina Logística' });
});

test('As in the service, one resource that keeps nothing refuses the whole', () => {
  const consent = readConsent(
    withHeld({
      resources: [
        { name: 'Sommatic', permissions: [WORKFLOWS_READ] },
        { name: 'Directory', permissions: [MEMBERS_READ] },
      ],
    }),
  );

  assert.equal(grantOf({ consent, organizationId: 'org-acme' }).canAllow, true);
  assert.equal(grantOf({ consent, organizationId: 'org-nova' }).canAllow, false);
  assert.equal(grantOf({ consent, organizationId: 'org-andina' }).canAllow, false);
});

test('A resource nothing was asked on refuses nothing', () => {
  const consent = readConsent(withHeld({ resources: [{ name: 'Sommatic', permissions: [] }] }));
  const grant = grantOf({ consent, organizationId: 'org-andina' });

  assert.equal(grant.canAllow, true);
  assert.deepEqual(grant.resources, []);
});

test('When the model does not say what is held, everything asked is listed and the service decides', () => {
  const grant = grantOf({ consent: readConsent(answered()), organizationId: 'org-andina' });

  assert.equal(grant.isHeldKnown, false);
  assert.equal(grant.canAllow, true);
  assert.deepEqual(grant.resources, [{ name: 'Sommatic', permissions: [WORKFLOWS_READ, WORKFLOWS_RUN] }]);
});

test('The organization the service refused gives nothing, and the others stay as they were', () => {
  const consent = readConsent(answered());
  const refused = grantOf({ consent, organizationId: 'org-andina', refusedOrganizationId: 'org-andina' });
  const other = grantOf({ consent, organizationId: 'org-acme', refusedOrganizationId: 'org-andina' });

  assert.equal(refused.canAllow, false);
  assert.equal(refused.isHeldKnown, true);
  assert.deepEqual(refused.resources, []);
  assert.equal(other.canAllow, true);
});

test('The refusal of the service wins over what the model says is held', () => {
  const grant = grantOf({ consent: readConsent(withHeld()), organizationId: 'org-acme', refusedOrganizationId: 'org-acme' });

  assert.equal(grant.canAllow, false);
});

test('A model that cannot be read gives nothing', () => {
  const grant = grantOf({ consent: readConsent({ application: 'Claude' }), organizationId: 'org-acme' });

  assert.equal(grant.organization, null);
  assert.equal(grant.canAllow, false);
  assert.deepEqual(consentLinesOf({ grant, copy: english }), []);
});

test('The lines say the name and the email in one sentence, then each permission', () => {
  const grant = grantOf({ consent: readConsent(withHeld()), organizationId: 'org-acme' });

  assert.deepEqual(textsOf(consentLinesOf({ grant, copy: english })), [
    'See your name and your email',
    'Read the workflows',
    'Run workflows in your name',
  ]);
  assert.deepEqual(textsOf(consentLinesOf({ grant, copy: consentCopyOf({ locale: 'es' }) }))[0], 'Ver tu nombre y tu correo');
});

test('Changing the organization changes the lines', () => {
  const consent = readConsent(withHeld());
  const lines = textsOf(consentLinesOf({ grant: grantOf({ consent, organizationId: 'org-nova' }), copy: english }));

  assert.deepEqual(lines, ['See your name and your email', 'Read the workflows']);
});

test('Each identity scope has its sentence, and one the SDK does not know is said by its name', () => {
  const linesFor = (scopes) =>
    textsOf(consentLinesOf({ grant: grantOf({ consent: readConsent(answered({ scopes, resources: [] })) }), copy: english }));

  assert.deepEqual(linesFor(['openid']), ['Know who you are in Veripass']);
  assert.deepEqual(linesFor(['openid', 'profile']), ['See your name and picture']);
  assert.deepEqual(linesFor(['openid', 'email']), ['See your email address']);
  assert.deepEqual(linesFor(['openid', 'email', 'profile', 'offline_access']), [
    'See your name and your email',
    'Keep its access until you take it away',
  ]);
  assert.deepEqual(linesFor(['openid', 'openid', 'address']), ['Know who you are in Veripass', 'address']);
});

test('With several resources each permission says where', () => {
  const consent = readConsent(
    withHeld({
      scopes: [],
      resources: [
        { name: 'Sommatic', permissions: [WORKFLOWS_READ] },
        { name: 'Directory', permissions: [MEMBERS_READ] },
      ],
    }),
  );
  const lines = consentLinesOf({ grant: grantOf({ consent, organizationId: 'org-acme' }), copy: english });

  assert.deepEqual(textsOf(lines), ['Read the workflows in Sommatic', 'See members in Directory']);
  assert.equal(new Set(lines.map((line) => line.key)).size, lines.length);
});

test('A name with markup stays the text it is', () => {
  const markup = '<img src=x onerror=alert(1)>';
  const consent = readConsent(
    answered({ application: markup, resources: [{ name: 'Sommatic', permissions: [{ name: 'x.read', title: markup }] }] }),
  );
  const lines = consentLinesOf({ grant: grantOf({ consent }), copy: english });

  assert.equal(consent.application, markup);
  assert.equal(lines[1].text, markup);
});

test('The view follows the phase, the model and what is left to give', () => {
  const consent = readConsent(withHeld());
  const inAcme = grantOf({ consent, organizationId: 'org-acme' });
  const inAndina = grantOf({ consent, organizationId: 'org-andina' });
  const unreadable = readConsent({ application: 'Claude' });

  assert.equal(consentViewOf({ consent, grant: inAcme }), CONSENT_VIEWS.ask);
  assert.equal(consentViewOf({ consent, grant: inAndina }), CONSENT_VIEWS.nothing);
  assert.equal(consentViewOf({ consent, grant: inAcme, phase: CONSENT_PHASES.returning }), CONSENT_VIEWS.returning);
  assert.equal(consentViewOf({ consent, grant: inAndina, phase: CONSENT_PHASES.cancelled }), CONSENT_VIEWS.cancelled);
  assert.equal(consentViewOf({ consent: unreadable, grant: grantOf({ consent: unreadable }) }), CONSENT_VIEWS.failed);
  assert.equal(consentViewOf({ consent, grant: inAcme, canDecide: false }), CONSENT_VIEWS.failed);
  assert.equal(consentViewOf(), CONSENT_VIEWS.failed);
});

test('A problem is one of the names of the service, or a failure of the service', () => {
  assert.equal(problemOf('nothing_to_give'), CONSENT_PROBLEMS.nothingToGive);
  assert.equal(problemOf({ id: 9, name: 'second_step_owed' }), CONSENT_PROBLEMS.secondStepOwed);
  assert.equal(problemOf('<b>call 555-0100</b>'), CONSENT_PROBLEMS.unavailable);
  assert.equal(problemOf(''), '');
  assert.equal(problemOf(null), '');
  assert.equal(problemOf(undefined), '');
});

test('Allowing posts the decision and the organization to the consent address', () => {
  const actions = { consent: '/oauth/interaction/abc/consent', leave: '/oauth/interaction/abc/leave' };

  assert.deepEqual(consentPostOf({ decision: CONSENT_DECISIONS.allow, organizationId: 'org-acme', actions }), {
    action: '/oauth/interaction/abc/consent',
    fields: { decision: 'allow', organization_id: 'org-acme' },
  });
  assert.equal(consentPostOf({ decision: CONSENT_DECISIONS.allow, organizationId: '', actions }), null);
  assert.equal(consentPostOf({ decision: CONSENT_DECISIONS.allow, organizationId: 'org-acme', actions: null }), null);
});

test('Cancelling posts to the address to leave by, or refuses at the consent address', () => {
  const consent = '/oauth/interaction/abc/consent';

  assert.deepEqual(
    consentPostOf({ decision: CONSENT_DECISIONS.deny, actions: { consent, leave: '/oauth/interaction/abc/leave' } }),
    {
      action: '/oauth/interaction/abc/leave',
      fields: {},
    },
  );
  assert.deepEqual(consentPostOf({ decision: CONSENT_DECISIONS.deny, actions: { consent } }), {
    action: consent,
    fields: { decision: 'deny' },
  });
  assert.equal(consentPostOf({ decision: CONSENT_DECISIONS.deny, actions: {} }), null);
});

test('An address to post to is a path of the same site and nothing else', () => {
  const refused = [
    'javascript:alert(1)',
    '//evil.example/consent',
    'https://evil.example/consent',
    '/\\evil.example',
    'consent',
    7,
  ];

  refused.forEach((address) => {
    assert.equal(
      consentPostOf({ decision: CONSENT_DECISIONS.allow, organizationId: 'org-acme', actions: { consent: address } }),
      null,
      String(address),
    );
    assert.equal(consentPostOf({ decision: CONSENT_DECISIONS.deny, actions: { leave: address } }), null, String(address));
  });
});

const personal = (overrides = {}) =>
  answered({ is_personal: true, organizations: [], resources: [], scopes: ['openid', 'profile', 'email'], ...overrides });

test('A personal request is read with no organization, and is allowed without one', () => {
  const model = readConsent(personal());
  const grant = grantOf({ consent: model, organizationId: 'org-acme' });

  assert.equal(model.isReadable, true);
  assert.equal(model.isPersonal, true);
  assert.deepEqual(model.organizations, []);
  assert.equal(grant.isPersonal, true);
  assert.equal(grant.organization, null);
  assert.equal(grant.canAllow, true);
  assert.equal(consentViewOf({ consent: model, grant }), CONSENT_VIEWS.ask);
  assert.deepEqual(textsOf(consentLinesOf({ grant, copy: english })), ['See your name and your email']);
});

test('A personal request with an organization or a permission of a resource cannot be read', () => {
  assert.equal(readConsent(personal({ organizations: [{ id: 'org-acme', name: 'Acme' }] })).isReadable, false);
  assert.equal(readConsent(personal({ resources: [{ name: 'Sommatic', permissions: [WORKFLOWS_READ] }] })).isReadable, false);
  assert.equal(readConsent(personal({ scopes: [] })).isReadable, false);
  assert.equal(readConsent(answered({ organizations: [] })).isReadable, false);
});

test('Allowing a personal request posts no organization', () => {
  const actions = { consent: '/oauth/interaction/abc/consent' };

  assert.deepEqual(consentPostOf({ decision: CONSENT_DECISIONS.allow, actions, isPersonal: true }), {
    action: '/oauth/interaction/abc/consent',
    fields: { decision: 'allow' },
  });
  assert.equal(consentPostOf({ decision: CONSENT_DECISIONS.allow, actions }), null);
});

test('Says which site publishes an application nobody registered, and that a program on the computer is not proven', () => {
  const noticeOf = (overrides) => originNoticeOf(readConsent(answered(overrides)));
  const published = { is_self_registered: true, published_by: 'claude.ai' };

  assert.equal(noticeOf({}), '');
  assert.equal(noticeOf({ is_self_registered: true }), 'unverified');
  assert.equal(noticeOf({ is_self_registered: true, host: '' }), 'unverifiedNoHost');
  assert.equal(noticeOf(published), 'published');
  assert.equal(noticeOf({ ...published, host: 'localhost', returns_to_device: true }), 'publishedOnDevice');
  assert.equal(noticeOf({ ...published, is_self_registered: false }), 'published');
  assert.equal(originNoticeOf(readConsent(null)), '');
});
