import { test } from 'node:test';
import assert from 'node:assert/strict';

import { fill } from '../src/components/auth/access/shared/access.copy.js';
import { ORGANIZATION_COPY, organizationCopyOf } from '../src/components/organization/start/shared/organization.copy.js';
import {
  CREATE_OUTCOMES,
  JOIN_OUTCOMES,
  JOIN_REASONS,
  SLUG_STATES,
  START_CHOICES,
  START_VIEWS,
  choiceOf,
  dayOf,
  emailOf,
  firstNameOf,
  isSlug,
  matchesSearch,
  needsProfile,
  readCreateAnswer,
  readInvitation,
  readJoinable,
  readJoinAnswer,
  readSlugAnswer,
  recoverTimedOutCreate,
  slugOf,
  stepOf,
  typedSlugOf,
  viewOfChoice,
  viewOfHash,
} from '../src/components/organization/start/shared/organization-flow.js';

const keysOf = (value, path = '') =>
  Object.entries(value).flatMap(([key, inner]) =>
    typeof inner === 'object' ? keysOf(inner, `${path}${key}.`) : [`${path}${key}`],
  );
const marksOf = (text) => (String(text).match(/\{[a-z]+\}/gi) || []).sort().join();
const at = (value, path) => path.split('.').reduce((inner, key) => inner[key], value);

test('Every text exists in both languages, with the same marks to fill', () => {
  const english = keysOf(ORGANIZATION_COPY.en).sort();

  assert.deepEqual(keysOf(ORGANIZATION_COPY.es).sort(), english);

  english.forEach((path) => {
    assert.equal(marksOf(at(ORGANIZATION_COPY.es, path)), marksOf(at(ORGANIZATION_COPY.en, path)), path);
  });
});

test('No text uses a middle dot as a separator', () => {
  ['en', 'es'].forEach((locale) => {
    keysOf(ORGANIZATION_COPY[locale]).forEach((path) => {
      assert.ok(!at(ORGANIZATION_COPY[locale], path).includes('·'), `${locale}.${path}`);
    });
  });
});

test('The locale picks the language, and an unknown one falls back to English', () => {
  assert.equal(organizationCopyOf({ locale: 'es' }).hub.title, ORGANIZATION_COPY.es.hub.title);
  assert.equal(organizationCopyOf({ locale: 'es-CO' }).hub.title, ORGANIZATION_COPY.es.hub.title);
  assert.equal(organizationCopyOf({ locale: 'fr' }).hub.title, ORGANIZATION_COPY.en.hub.title);
});

test('A host replaces a text and the rest stays', () => {
  const copy = organizationCopyOf({ copy: { hub: { title: 'Welcome' } } });

  assert.equal(copy.hub.title, 'Welcome');
  assert.equal(copy.hub.lead, ORGANIZATION_COPY.en.hub.lead);
});

test('The keys hosts already pass keep working', () => {
  const copy = organizationCopyOf({
    copy: {
      hubSubtitle: 'Pick one',
      hubJoinTitle: 'Use the product',
      hubChooseTitle: 'Join a company',
      hubContinueLabel: 'Next',
      createTitle: 'New company',
      backLabel: 'Return',
      errorTimeoutMessage: 'Too slow',
    },
  });

  assert.equal(copy.hub.lead, 'Pick one');
  assert.equal(copy.hub.soloTitle, 'Use the product');
  assert.equal(copy.hub.joinTitle, 'Join a company');
  assert.equal(copy.common.continue, 'Next');
  assert.equal(copy.create.title, 'New company');
  assert.equal(copy.common.back, 'Return');
  assert.equal(copy.error.timeout, 'Too slow');
});

test('A text of the new shape wins over the old key for the same text', () => {
  const copy = organizationCopyOf({ copy: { createTitle: 'Old', create: { title: 'New' } } });

  assert.equal(copy.create.title, 'New');
});

test('The marks of a text are filled', () => {
  assert.equal(fill(ORGANIZATION_COPY.en.done.enter, { organization: 'Acme' }), 'Enter Acme');
});

test('The old names of the choices map to the new ones', () => {
  assert.equal(choiceOf('choose-organization'), START_CHOICES.join);
  assert.equal(choiceOf('create-organization'), START_CHOICES.create);
  assert.equal(choiceOf('join-host'), START_CHOICES.solo);
  assert.equal(choiceOf('create'), START_CHOICES.create);
  assert.equal(choiceOf(undefined), START_CHOICES.join);
  assert.equal(choiceOf('constructor'), START_CHOICES.join);
});

test('Each choice leads to its view', () => {
  assert.equal(viewOfChoice(START_CHOICES.join), START_VIEWS.choose);
  assert.equal(viewOfChoice(START_CHOICES.create), START_VIEWS.create);
  assert.equal(viewOfChoice(START_CHOICES.solo), START_VIEWS.solo);
});

test('An address opens only the views a person may open directly', () => {
  assert.equal(viewOfHash('#view=create-organization'), START_VIEWS.create);
  assert.equal(viewOfHash('#view=choose-organization'), START_VIEWS.choose);
  assert.equal(viewOfHash('#view=join-host'), null);
  assert.equal(viewOfHash('#view=all-set'), null);
  assert.equal(viewOfHash('#view=__proto__'), null);
  assert.equal(viewOfHash(''), null);
});

test('An identifier is made from a name', () => {
  assert.equal(slugOf('Acme S.A.S.'), 'acme-s-a-s');
  assert.equal(slugOf('  Café Ñandú  '), 'cafe-nandu');
  assert.equal(slugOf('---'), '');
  assert.equal(slugOf('a'.repeat(80)).length, 63);
  assert.ok(!slugOf(`${'a'.repeat(62)} b`).endsWith('-'));
});

test('What is typed as an identifier keeps only what one may hold', () => {
  assert.equal(typedSlugOf('Acme Corp'), 'acme-corp');
  assert.equal(typedSlugOf('acme-'), 'acme-');
  assert.equal(typedSlugOf('--acme'), 'acme');
  assert.equal(typedSlugOf('acme__corp'), 'acme-corp');
  assert.equal(typedSlugOf('<script>'), 'script-');
});

test('An identifier is valid or not', () => {
  assert.ok(isSlug('acme'));
  assert.ok(isSlug('acme-2'));
  assert.ok(!isSlug('a'));
  assert.ok(!isSlug('acme-'));
  assert.ok(!isSlug('Acme'));
  assert.ok(!isSlug('acme--corp'));
  assert.ok(!isSlug('a'.repeat(64)));
  assert.ok(!isSlug(undefined));
});

test('The answer about an identifier is read, and one for another identifier is dropped', () => {
  const answer = (result) => ({ success: true, result });

  assert.deepEqual(readSlugAnswer(answer({ slug: 'acme', is_valid: true, is_available: true }), 'acme'), {
    state: SLUG_STATES.free,
    suggestion: '',
  });
  assert.deepEqual(readSlugAnswer(answer({ slug: 'acme', is_valid: true, is_available: false, suggestion: 'acme-2' }), 'acme'), {
    state: SLUG_STATES.taken,
    suggestion: 'acme-2',
  });
  assert.equal(readSlugAnswer(answer({ slug: 'acme', is_valid: false }), 'acme').state, SLUG_STATES.invalid);
  assert.equal(readSlugAnswer(answer({ slug: 'other', is_available: true }), 'acme').state, SLUG_STATES.unknown);
  assert.equal(readSlugAnswer({ success: false }, 'acme').state, SLUG_STATES.unknown);
  assert.equal(readSlugAnswer(null, 'acme').state, SLUG_STATES.unknown);
  assert.equal(readSlugAnswer(answer({ slug: 'acme', is_available: false, suggestion: { $ne: 1 } }), 'acme').suggestion, '');
});

test('A person without a full name is asked for it', () => {
  assert.ok(needsProfile({ payload: { profile: { first_name: 'Laura' } } }));
  assert.ok(needsProfile({ id: 'u1' }));
  assert.ok(!needsProfile({ payload: { profile: { first_name: 'Laura', last_name: 'Gómez', display_name: 'Laura Gómez' } } }));
  assert.ok(!needsProfile(null));
});

test('The name and the email of the person are read from where they are', () => {
  assert.equal(firstNameOf({ payload: { profile: { first_name: 'Laura María' } } }), 'Laura');
  assert.equal(firstNameOf({ profile: { display_name: 'Laura Gómez' } }), 'Laura');
  assert.equal(firstNameOf(null), '');
  assert.equal(emailOf({ payload: { profile: { primary_email_address: 'laura@acme.co' } } }), 'laura@acme.co');
  assert.equal(emailOf({ email: ' laura@acme.co ' }), 'laura@acme.co');
  assert.equal(emailOf(null), '');
});

test('The step is said only when the path has more than one', () => {
  assert.equal(stepOf({ view: START_VIEWS.create, choice: START_CHOICES.create }), null);
  assert.deepEqual(stepOf({ view: START_VIEWS.profile, choice: START_CHOICES.create, asksProfile: true }), {
    current: 1,
    total: 2,
  });
  assert.deepEqual(stepOf({ view: START_VIEWS.create, choice: START_CHOICES.create, asksProfile: true }), {
    current: 2,
    total: 2,
  });
  assert.deepEqual(stepOf({ view: START_VIEWS.application, choice: START_CHOICES.create, isDeveloper: true }), {
    current: 2,
    total: 2,
  });
  assert.deepEqual(
    stepOf({ view: START_VIEWS.application, choice: START_CHOICES.create, asksProfile: true, isDeveloper: true }),
    { current: 3, total: 3 },
  );
  assert.equal(stepOf({ view: START_VIEWS.hub, choice: START_CHOICES.join, asksProfile: true }), null);
  assert.equal(stepOf({ view: START_VIEWS.profile, choice: START_CHOICES.solo, asksProfile: true }), null);
});

const invited = {
  organization: { id: 'org-1', slug: 'acme', display_name: 'Acme S.A.S.' },
  reason: 'invitation',
  invitation: { id: 'inv-1', invited_by_name: 'Marta Ruiz', position_title: 'Analista', valid_until: 1798070400000 },
  domain: null,
};
const byDomain = { organization: { id: 'org-2', slug: 'nova-labs' }, reason: 'domain', invitation: null, domain: 'acme.co' };

test('The organizations a person may join are read, and what is not one is left out', () => {
  const read = readJoinable({
    success: true,
    result: { items: [invited, byDomain, null, { reason: 'domain' }, { organization: { id: 'x' }, reason: 'other' }] },
  });

  assert.equal(read.length, 2);
  assert.deepEqual(read[0], {
    key: 'invitation:inv-1',
    reason: JOIN_REASONS.invitation,
    organization: { id: 'org-1', name: 'Acme S.A.S.', slug: 'acme' },
    invitation: { id: 'inv-1', invitedBy: 'Marta Ruiz', positionTitle: 'Analista', validUntil: 1798070400000 },
    domain: '',
  });
  assert.equal(read[1].key, 'domain:org-2');
  assert.equal(read[1].organization.name, 'nova-labs');
  assert.equal(read[1].invitation, null);
});

test('A list that cannot be read is told apart from an empty one', () => {
  assert.equal(readJoinable({ success: false }), null);
  assert.equal(readJoinable(null), null);
  assert.equal(readJoinable({ success: true, result: {} }), null);
  assert.deepEqual(readJoinable({ success: true, result: { items: [] } }), []);
});

test('One invitation is read with the shape of a row', () => {
  assert.equal(readInvitation({ success: true, result: invited }).invitation.id, 'inv-1');
  assert.equal(readInvitation({ success: true, result: byDomain }), null);
  assert.equal(readInvitation({ success: false, status: 404 }), null);
  assert.equal(readInvitation(null), null);
});

test('The search does not mind case or accents', () => {
  const [row] = readJoinable({
    success: true,
    result: { items: [{ ...invited, organization: { id: 'o', slug: 'cafe-nandu', display_name: 'Café Ñandú' } }] },
  });

  assert.ok(matchesSearch(row, ''));
  assert.ok(matchesSearch(row, 'cafe'));
  assert.ok(matchesSearch(row, 'ÑANDU'));
  assert.ok(matchesSearch(row, 'nandu'));
  assert.ok(!matchesSearch(row, 'acme'));
});

test('Joining ends in a session, a refusal, an invitation that is gone, or a failure', () => {
  const session = { token: 'signed', payload: {} };

  assert.deepEqual(readJoinAnswer({ success: true, result: session }), {
    outcome: JOIN_OUTCOMES.joined,
    session,
    result: session,
  });
  assert.equal(readJoinAnswer({ success: true, result: { host: {} } }).session, null);
  assert.equal(readJoinAnswer({ success: false, status: 403 }).outcome, JOIN_OUTCOMES.refused);
  assert.equal(readJoinAnswer({ success: false, status: 470 }).outcome, JOIN_OUTCOMES.ruleDenied);
  assert.equal(
    readJoinAnswer({ success: false, status: 403, message: 'This invitation is for another person' }).outcome,
    JOIN_OUTCOMES.notYours,
  );
  assert.equal(readJoinAnswer({ success: false, status: 404 }).outcome, JOIN_OUTCOMES.gone);
  assert.equal(readJoinAnswer({ success: false, status: 409 }).outcome, JOIN_OUTCOMES.gone);
  assert.equal(readJoinAnswer({ success: false, status: 500 }).outcome, JOIN_OUTCOMES.failed);
  assert.equal(readJoinAnswer(null).outcome, JOIN_OUTCOMES.unreachable);
  assert.equal(readJoinAnswer({ success: false, isNetworkError: true }).outcome, JOIN_OUTCOMES.unreachable);
});

test('Creating ends in an organization, a taken identifier, a timeout or a failure', () => {
  const organization = { id: 'org-9', profile: { display_name: 'Acme', slug: 'acme' } };

  assert.deepEqual(readCreateAnswer({ success: true, result: { organization, application: null } }), {
    outcome: CREATE_OUTCOMES.created,
    organization,
    application: null,
  });
  assert.equal(readCreateAnswer({ success: false, status: 409 }).outcome, CREATE_OUTCOMES.slugTaken);
  assert.equal(readCreateAnswer({ success: false, isTimeout: true }).outcome, CREATE_OUTCOMES.timeout);
  assert.equal(readCreateAnswer({ success: false, message: 'timeout of 120000ms exceeded' }).outcome, CREATE_OUTCOMES.timeout);
  assert.equal(readCreateAnswer(null).outcome, CREATE_OUTCOMES.unreachable);
  assert.equal(readCreateAnswer({ success: false, status: 500 }).outcome, CREATE_OUTCOMES.failed);
});

test('A day is written in the language of the screen', () => {
  const day = Date.UTC(2026, 11, 24, 15);

  assert.match(dayOf(day, 'es'), /24 de diciembre de 2026/);
  assert.match(dayOf(day, 'en'), /December 24, 2026/);
  assert.equal(dayOf(null), '');
});

test('after a timeout the organization is looked for before it is sent again', async () => {
  const mine = { id: 'org-new', profile: { slug: 'acme', display_name: 'Acme' } };
  const holdsAcme = async () => ({ success: true, result: { items: [mine] } });
  const asked = [];
  const memberOf = (items) => async (query) => {
    asked.push(query);
    return { success: true, result: { items } };
  };

  const created = await recoverTimedOutCreate({
    slug: 'acme',
    userId: 'usr-1',
    findBySlug: holdsAcme,
    findMembership: memberOf([{ organization_id: 'org-new' }]),
  });

  assert.deepEqual(created, { outcome: CREATE_OUTCOMES.created, organization: mine, application: null });
  assert.deepEqual(asked, [{ userId: 'usr-1', organizationId: 'org-new' }]);

  const free = await recoverTimedOutCreate({
    slug: 'acme',
    userId: 'usr-1',
    findBySlug: async () => ({ success: true, result: { items: [] } }),
    findMembership: memberOf([]),
  });

  assert.equal(free, null);

  const taken = await recoverTimedOutCreate({
    slug: 'acme',
    userId: 'usr-1',
    findBySlug: holdsAcme,
    findMembership: memberOf([]),
  });

  assert.equal(taken.outcome, CREATE_OUTCOMES.slugTaken);

  const unknown = await recoverTimedOutCreate({
    slug: 'acme',
    userId: 'usr-1',
    findBySlug: async () => ({ success: false, isTimeout: true }),
    findMembership: memberOf([]),
  });

  assert.equal(unknown.outcome, CREATE_OUTCOMES.timeout);
  assert.equal(
    (
      await recoverTimedOutCreate({
        slug: 'acme',
        userId: 'usr-1',
        findBySlug: holdsAcme,
        findMembership: async () => ({ success: false, status: 500 }),
      })
    ).outcome,
    CREATE_OUTCOMES.timeout,
  );
});

test('the texts of the branding come in English and Spanish, with the labels of a host on top', async () => {
  const { organizationBrandingCopyOf, ORGANIZATION_BRANDING_COPY } =
    await import('../src/components/organization/corporate-identity/branding/organization-branding.copy.js');

  assert.deepEqual(Object.keys(ORGANIZATION_BRANDING_COPY.es).sort(), Object.keys(ORGANIZATION_BRANDING_COPY.en).sort());
  assert.equal(organizationBrandingCopyOf({ locale: 'es' }).save, 'Guardar cambios');
  assert.equal(organizationBrandingCopyOf({ locale: 'es-CO', labels: { save: 'Listo' } }).save, 'Listo');
  assert.equal(organizationBrandingCopyOf({ locale: 'fr' }).save, 'Save changes');
});
