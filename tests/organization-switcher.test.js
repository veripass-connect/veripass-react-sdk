import { test } from 'node:test';
import assert from 'node:assert/strict';

import { fill } from '../src/components/auth/access/shared/access.copy.js';
import { initialsOf } from '../src/components/auth/access/shared/access-flow.js';
import { SWITCHER_COPY, switcherCopyOf } from '../src/components/organization/OrganizationSwitcher/switcher.copy.js';
import {
  COUNT_FROM,
  RECENT_LIMIT,
  REMEMBERED_PEOPLE,
  SEARCH_INDEX,
  SECTIONS,
  SIDES,
  activeOrganizationOf,
  adminOrganizationsOf,
  avatarColorOf,
  isWorkable,
  matchesSearch,
  nextOptionOf,
  organizationsOf,
  parseRecents,
  pendingLabelOf,
  pendingOf,
  placementOf,
  recentIdsOf,
  roleLabelOf,
  sectionsOf,
  sentenceOf,
  withRecent,
} from '../src/components/organization/OrganizationSwitcher/switcher-flow.js';

const marksOf = (text) => (String(text).match(/\{[a-z]+\}/gi) || []).sort().join();
const namesOf = (items) => items.map((organization) => organization.name);
const kindsOf = (list) => list.sections.map((section) => section.kind);

const linkOf = ({ id, name, role = '', status = 'active', organizationStatus = '' }) => ({
  organization_id: id,
  status: { name: status },
  context: {
    organization: { profile: { display_name: name }, ...(organizationStatus ? { status: { name: organizationStatus } } : {}) },
    ...(role ? { role: { name: role } } : {}),
  },
});

const sessionOf = (links, activeId = 'org-acme') => ({
  identity: 'usr-1',
  payload: { roles: [], profile: { display_name: 'Laura Gómez' } },
  host_organization: { id: 'org-host', profile: { display_name: 'Nova', logo_url: 'https://cdn.test/nova.png' } },
  memberships: { active: { organization_id: activeId }, items: links },
});

const ORGANIZATIONS = [
  { id: 'org-nova', name: 'Nova Salud' },
  { id: 'org-condor', name: 'Cóndor Pagos' },
  { id: 'org-boreal', name: 'Boreal Estudio' },
  { id: 'org-acme', name: 'Acme S.A.S.' },
  { id: 'org-andina', name: 'Andina Logística' },
];

/* The texts */

test('Every text exists in both languages, with the same marks to fill', () => {
  const english = Object.keys(SWITCHER_COPY.en).sort();

  assert.deepEqual(Object.keys(SWITCHER_COPY.es).sort(), english);

  english.forEach((key) => {
    assert.equal(marksOf(SWITCHER_COPY.es[key]), marksOf(SWITCHER_COPY.en[key]), key);
  });
});

test('No text uses a middle dot as a separator', () => {
  ['en', 'es'].forEach((locale) => {
    Object.entries(SWITCHER_COPY[locale]).forEach(([key, text]) => {
      assert.ok(!text.includes('·'), `${locale}.${key}`);
    });
  });
});

test('The locale picks the language, and an unknown one falls back to English', () => {
  assert.equal(switcherCopyOf({ locale: 'es' }).current, 'Actual');
  assert.equal(switcherCopyOf({ locale: 'es-CO' }).current, 'Actual');
  assert.equal(switcherCopyOf({ locale: 'fr' }).current, 'Current');
  assert.equal(switcherCopyOf().current, 'Current');
});

test('A host replaces a text by its key and the rest stays', () => {
  const copy = switcherCopyOf({ locale: 'es', copy: { pendingIn: '{count} por revisar' } });

  assert.equal(fill(copy.pendingIn, { count: 3 }), '3 por revisar');
  assert.equal(copy.manage, 'Gestionar');
});

test('The texts of the board are the ones the person reads', () => {
  const { es, en } = SWITCHER_COPY;

  assert.equal(fill(es.triggerCondensed, { organization: 'Boreal Estudio' }), 'Organización: Boreal Estudio. Cambiar');
  assert.equal(fill(en.triggerCondensed, { organization: 'Boreal Estudio' }), 'Organization: Boreal Estudio. Change');
  assert.equal(fill(es.allCount, { count: 50 }), 'Todas (50)');
  assert.equal(es.noOrganizations, 'Ninguna organización se llama así.');
  assert.equal(en.noOrganizations, 'No organization has that name.');
  assert.equal(fill(es.changing, { organization: 'Andina Logística' }), 'Cambiando a Andina Logística');
  assert.equal(
    sentenceOf(fill(es.switchFailed, { organization: 'Andina Logística', active: 'Acme S.A.S.' })),
    'No pudimos cambiar a Andina Logística. Sigues en Acme S.A.S.',
  );
  assert.equal(
    fill(en.switchFailed, { organization: 'Andina Logística', active: 'Boreal Estudio' }),
    'We could not change to Andina Logística. You are still in Boreal Estudio.',
  );
  assert.equal(es.createOrganization, 'Crear una organización');
  assert.equal(es.seeAll, 'Ver todas mis organizaciones');
  assert.equal(es.searchOrganizations, 'Buscar organización');
});

test('A name that ends in a full stop does not double the one of the sentence', () => {
  assert.equal(sentenceOf('You are still in Acme S.A.S..'), 'You are still in Acme S.A.S.');
  assert.equal(sentenceOf('Organization: Acme S.A.S.. Change'), 'Organization: Acme S.A.S. Change');
  assert.equal(sentenceOf('You are still in Boreal Estudio.'), 'You are still in Boreal Estudio.');
  assert.equal(sentenceOf('Wait...'), 'Wait...');
  assert.equal(sentenceOf(''), '');
});

/* Which organizations are listed */

test('A link is workable unless it or its organization is deleted, switched off or archived', () => {
  assert.equal(isWorkable(linkOf({ id: 'org-1', name: 'One' })), true);
  assert.equal(isWorkable(linkOf({ id: 'org-1', name: 'One', status: 'pending' })), true);
  assert.equal(isWorkable(linkOf({ id: 'org-1', name: 'One', status: 'review' })), true);
  assert.equal(isWorkable(linkOf({ id: 'org-1', name: 'One', status: 'deleted' })), false);
  assert.equal(isWorkable(linkOf({ id: 'org-1', name: 'One', status: 'inactive' })), false);
  assert.equal(isWorkable(linkOf({ id: 'org-1', name: 'One', status: 'archived' })), false);
  assert.equal(isWorkable(linkOf({ id: 'org-1', name: 'One', organizationStatus: 'deleted' })), false);
  assert.equal(isWorkable({ organization_id: 'org-1', status: 'Deleted' }), false);
  assert.equal(isWorkable({ organization_id: 'org-1', organization: { status: { name: 'deleted' } } }), false);
  assert.equal(isWorkable({ organization_id: 'org-1' }), true);
  assert.equal(isWorkable({ status: { name: 'active' } }), false);
  assert.equal(isWorkable(null), false);
});

test('The organizations of the session leave out the ones that cannot be worked in, and the repeated', () => {
  const user = sessionOf([
    linkOf({ id: 'org-acme', name: 'Acme S.A.S.', role: 'Administrator' }),
    linkOf({ id: 'org-gone', name: 'Zafiro Cerrada', status: 'deleted' }),
    linkOf({ id: 'org-off', name: 'Yunque Inactiva', status: 'inactive' }),
    linkOf({ id: 'org-erased', name: 'Xilófono', organizationStatus: 'deleted' }),
    linkOf({ id: 'org-andina', name: 'Andina Logística' }),
    linkOf({ id: 'org-andina', name: 'Andina Logística' }),
  ]);

  assert.deepEqual(organizationsOf(user, { defaultName: 'Organization', defaultRole: 'Member' }), [
    { id: 'org-acme', name: 'Acme S.A.S.', roleName: 'Administrator', logoSrc: '' },
    { id: 'org-andina', name: 'Andina Logística', roleName: 'Member', logoSrc: '' },
  ]);
  assert.deepEqual(organizationsOf(null), []);
  assert.deepEqual(organizationsOf({}), []);
});

test('The organization the session is in is kept whatever its link says', () => {
  const user = sessionOf([linkOf({ id: 'org-acme', name: 'Acme S.A.S.', status: 'inactive' })]);

  assert.deepEqual(namesOf(organizationsOf(user)), ['Acme S.A.S.']);
});

test('An organization takes its logo and, when it is the host, the name and logo of the host', () => {
  const user = sessionOf([
    {
      organization_id: 'org-logo',
      context: { organization: { profile: { display_name: 'Con logo', logo_url: 'https://cdn.test/logo.png' } } },
    },
    {
      organization_id: 'org-picture',
      context: {
        organization: {
          profile: { display_name: 'Con foto', profile_ui_settings: { profile_picture_url: 'https://cdn.test/p.png' } },
        },
      },
    },
    { organization_id: 'org-host' },
    { organization_id: 'org-bare' },
  ]);
  const organizations = organizationsOf(user, { defaultName: 'Organization', defaultRole: 'Member' });

  assert.deepEqual(organizations, [
    { id: 'org-logo', name: 'Con logo', roleName: 'Member', logoSrc: 'https://cdn.test/logo.png' },
    { id: 'org-picture', name: 'Con foto', roleName: 'Member', logoSrc: 'https://cdn.test/p.png' },
    { id: 'org-host', name: 'Nova', roleName: 'Member', logoSrc: 'https://cdn.test/nova.png' },
    { id: 'org-bare', name: 'Organization', roleName: 'Member', logoSrc: '' },
  ]);
});

test('The list of an administrator leaves out deleted links, erased organizations, the host and the repeated', () => {
  const answer = {
    success: true,
    result: {
      items: [
        { organization_id: 'org-zeta', organization: { identity: 'zeta-id', slug: 'zeta', display_name: 'Zeta Logistics' } },
        { organization_id: 'org-zeta', organization: { identity: 'zeta-id', slug: 'zeta', display_name: 'Zeta Logistics' } },
        { organization_id: 'org-slug', organization: { identity: 'slug-id', slug: 'only-slug' } },
        { organization_id: 'org-unlinked', status: { name: 'deleted' }, organization: { slug: 'unlinked' } },
        { organization_id: 'org-erased', organization: null },
        { organization_id: 'org-host', organization: { slug: 'nova', display_name: 'Nova' } },
      ],
    },
  };

  assert.deepEqual(adminOrganizationsOf(answer, { hostOrganizationId: 'org-host', defaultName: 'Organization' }), [
    { organization_id: 'org-zeta', identity: 'zeta-id', slug: 'zeta', display_name: 'Zeta Logistics' },
    { organization_id: 'org-slug', identity: 'slug-id', slug: 'only-slug', display_name: 'only-slug' },
  ]);
  assert.deepEqual(adminOrganizationsOf({ success: true, result: null }), []);
  assert.equal(adminOrganizationsOf({ success: false }), null);
  assert.equal(adminOrganizationsOf(null), null);
});

/* The organization the person is in */

test('The active organization is the one of the session, the fixed context or the host', () => {
  const copy = SWITCHER_COPY.en;
  const user = sessionOf([linkOf({ id: 'org-acme', name: 'Acme S.A.S.', role: 'Administrator' })]);
  const organizations = organizationsOf(user);

  assert.deepEqual(activeOrganizationOf({ user, organizations, copy }), {
    id: 'org-acme',
    name: 'Acme S.A.S.',
    roleName: 'Administrator',
    logoSrc: '',
  });
  assert.deepEqual(
    activeOrganizationOf({
      user,
      organizations,
      isAdmin: true,
      adminContext: { organization_id: 'org-zeta', slug: 'zeta' },
      copy,
    }),
    { id: 'org-zeta', name: 'zeta', roleName: 'Fixed context', logoSrc: '' },
  );
  assert.deepEqual(activeOrganizationOf({ user, organizations, isAdmin: true, copy }), {
    id: 'org-host',
    name: 'Nova',
    roleName: 'Global administrator',
    logoSrc: 'https://cdn.test/nova.png',
  });
});

test('With no link to the active organization, the session still says where the person is', () => {
  const copy = SWITCHER_COPY.en;
  const withRole = {
    payload: {
      roles: [
        {
          organization_id: 'org-acme',
          context: { organization: { profile: { display_name: 'Acme S.A.S.' } }, role: { name: 'Owner' } },
        },
      ],
    },
    memberships: { active: { organization_id: 'org-acme' }, items: [] },
  };

  assert.deepEqual(activeOrganizationOf({ user: withRole, copy }), {
    id: 'org-acme',
    name: 'Acme S.A.S.',
    roleName: 'Owner',
    logoSrc: '',
  });
  assert.equal(activeOrganizationOf({ user: sessionOf([]), copy }).name, 'Laura Gómez');
  assert.equal(activeOrganizationOf({ user: null, copy }).name, 'My account');
});

test('A role is shown only when it says more than being a member', () => {
  assert.equal(roleLabelOf('Administrator'), 'Administrator');
  assert.equal(roleLabelOf(' Administradora '), 'Administradora');
  assert.equal(roleLabelOf('Member'), '');
  assert.equal(roleLabelOf('MIEMBRO'), '');
  assert.equal(roleLabelOf('User'), '');
  assert.equal(roleLabelOf(''), '');
  assert.equal(roleLabelOf(undefined), '');
  assert.equal(roleLabelOf('Colaborador', ['Colaborador']), '');
});

test('The letters of an organization are the first of its first and last words', () => {
  assert.equal(initialsOf({ name: 'Acme S.A.S.' }), 'AS');
  assert.equal(initialsOf({ name: 'Andina Logística' }), 'AL');
  assert.equal(initialsOf({ name: 'boreal' }), 'B');
});

/* The order and the search */

test('The active organization goes first, then the recent ones as they were used, then the rest by name', () => {
  const list = sectionsOf({ organizations: ORGANIZATIONS, activeId: 'org-acme', recentIds: ['org-andina', 'org-boreal'] });

  assert.equal(list.isSearching, false);
  assert.equal(list.total, 5);
  assert.deepEqual(kindsOf(list), [SECTIONS.current, SECTIONS.recent, SECTIONS.all]);
  assert.deepEqual(namesOf(list.sections[0].items), ['Acme S.A.S.']);
  assert.deepEqual(namesOf(list.sections[1].items), ['Andina Logística', 'Boreal Estudio']);
  assert.deepEqual(namesOf(list.sections[2].items), ['Cóndor Pagos', 'Nova Salud']);
  assert.equal(list.sections[2].count, null);
});

test('The recent ones are three at most, never the active one nor one the person no longer has', () => {
  const list = sectionsOf({
    organizations: ORGANIZATIONS,
    activeId: 'org-acme',
    recentIds: ['org-acme', 'org-gone', 'org-nova', 'org-nova', 'org-condor', 'org-boreal', 'org-andina'],
  });

  assert.deepEqual(namesOf(list.sections[1].items), ['Nova Salud', 'Cóndor Pagos', 'Boreal Estudio']);
  assert.equal(list.sections[1].items.length, RECENT_LIMIT);
  assert.deepEqual(namesOf(list.sections[2].items), ['Andina Logística']);
});

test('One organization draws only the current one', () => {
  const list = sectionsOf({ organizations: [ORGANIZATIONS[3]], activeId: 'org-acme', recentIds: ['org-acme'] });

  assert.deepEqual(kindsOf(list), [SECTIONS.current]);
});

test('With no active organization in the list, the rest is still listed', () => {
  const list = sectionsOf({ organizations: ORGANIZATIONS, activeId: null });

  assert.deepEqual(kindsOf(list), [SECTIONS.all]);
  assert.equal(list.sections[0].items.length, 5);
  assert.deepEqual(sectionsOf({}).sections, []);
});

test('The rest is ordered as the language reads it: accents, capitals and numbers', () => {
  const organizations = ['Zeta', 'éter', 'Ámbar', 'andina 10', 'Andina 2', 'Ñandú', 'Nube', 'Oasis'].map((name) => ({
    id: name,
    name,
  }));
  const list = sectionsOf({ organizations, locale: 'es' });

  assert.deepEqual(namesOf(list.sections[0].items), ['Ámbar', 'Andina 2', 'andina 10', 'éter', 'Nube', 'Ñandú', 'Oasis', 'Zeta']);
  assert.deepEqual(namesOf(sectionsOf({ organizations, locale: 'not a locale' }).sections[0].items).length, 8);
});

test('"All" carries its count once the list is long', () => {
  const many = (count) => Array.from({ length: count }, (unused, index) => ({ id: `org-${index}`, name: `Org ${index}` }));
  const short = sectionsOf({ organizations: many(COUNT_FROM - 1), activeId: 'org-0' });
  const long = sectionsOf({ organizations: many(COUNT_FROM), activeId: 'org-0' });
  const fifty = sectionsOf({ organizations: many(50), activeId: 'org-0', recentIds: ['org-7'] });

  assert.equal(short.sections.at(-1).count, null);
  assert.equal(long.sections.at(-1).count, COUNT_FROM);
  assert.equal(fifty.sections.at(-1).count, 50);
  assert.equal(fifty.sections.at(-1).items.length, 48);
});

test('A search matches the name or the slug, without minding case or accents', () => {
  assert.equal(matchesSearch({ name: 'Andina Logística' }, 'LOGISTICA'), true);
  assert.equal(matchesSearch({ name: 'Andina Logistica' }, 'logística'), true);
  assert.equal(matchesSearch({ name: 'Zeta Logistics', slug: 'zeta-co' }, 'zeta-c'), true);
  assert.equal(matchesSearch({ name: 'Acme S.A.S.' }, '  '), true);
  assert.equal(matchesSearch({ name: 'Acme S.A.S.' }, 'andina'), false);
  assert.equal(matchesSearch(null, 'acme'), false);
});

test('A search gives one list with no titles, in the same order', () => {
  const organizations = [
    ...ORGANIZATIONS,
    { id: 'org-acme-colombia', name: 'Acme Colombia' },
    { id: 'org-acme-labs', name: 'Acme Labs' },
  ];
  const list = sectionsOf({ organizations, activeId: 'org-acme', recentIds: ['org-acme-labs'], search: ' acme ' });

  assert.equal(list.isSearching, true);
  assert.deepEqual(kindsOf(list), [SECTIONS.results]);
  assert.deepEqual(namesOf(list.sections[0].items), ['Acme S.A.S.', 'Acme Labs', 'Acme Colombia']);
  assert.equal(list.sections[0].count, null);
});

test('A search nothing matches gives no list', () => {
  const list = sectionsOf({ organizations: ORGANIZATIONS, activeId: 'org-acme', search: 'zeta' });

  assert.equal(list.isSearching, true);
  assert.deepEqual(list.sections, []);
  assert.equal(list.total, 5);
});

/* The avatar and what is pending */

test('The colour of an organization is always the same for its id, and one of the given', () => {
  const hues = ['#101C42', '#193796', '#0f5f59', '#854d0e', '#9f1239', '#334155', '#3A2E4F'];
  const ids = Array.from({ length: 40 }, (unused, index) => `org-${index}`);
  const colours = ids.map((id) => avatarColorOf(id, hues));

  assert.deepEqual(
    ids.map((id) => avatarColorOf(id, hues)),
    colours,
  );
  assert.ok(colours.every((colour) => hues.includes(colour)));
  assert.ok(new Set(colours).size > 3);
  assert.equal(avatarColorOf('org-1', []), '');
  assert.ok(hues.includes(avatarColorOf(undefined, hues)));
});

test('What is pending is a whole number that is never negative, and is cut at 99', () => {
  assert.equal(pendingOf({ 'org-1': 3 }, 'org-1'), 3);
  assert.equal(pendingOf({ 'org-1': '4.8' }, 'org-1'), 4);
  assert.equal(pendingOf({ 'org-1': -2 }, 'org-1'), 0);
  assert.equal(pendingOf({ 'org-1': 'many' }, 'org-1'), 0);
  assert.equal(pendingOf({}, 'org-1'), 0);
  assert.equal(pendingOf(null, 'org-1'), 0);
  assert.equal(pendingLabelOf(99), '99');
  assert.equal(pendingLabelOf(120), '99+');
});

/* What is remembered */

test('What the browser remembers is read only in its version and shape', () => {
  const empty = { version: 1, people: {} };

  assert.deepEqual(parseRecents(null), empty);
  assert.deepEqual(parseRecents('not json'), empty);
  assert.deepEqual(parseRecents('{"version":2,"people":{"usr-1":["org-1"]}}'), empty);
  assert.deepEqual(parseRecents('{"version":1,"people":null}'), empty);
  assert.deepEqual(parseRecents('["org-1"]'), empty);
  assert.deepEqual(
    parseRecents(
      JSON.stringify({
        version: 1,
        people: { 'usr-1': ['org-1', 7, 'org-1', '', 'org-2', 'org-3', 'org-4'], 'usr-2': 'org-9', 'usr-3': [{ name: 'Acme' }] },
      }),
    ),
    { version: 1, people: { 'usr-1': ['org-1', 'org-2', 'org-3'], 'usr-3': [] } },
  );
});

test('Changing to an organization remembers it first, three per person at most', () => {
  const steps = ['org-1', 'org-2', 'org-3', 'org-2', 'org-4'];
  const recents = steps.reduce((remembered, id) => withRecent(remembered, 'usr-1', id), parseRecents(null));

  assert.deepEqual(recentIdsOf(recents, 'usr-1'), ['org-4', 'org-2', 'org-3']);
  assert.deepEqual(recentIdsOf(recents, 'usr-2'), []);
  assert.deepEqual(recentIdsOf(null, 'usr-1'), []);
});

test('What is remembered holds ids only, per person', () => {
  const recents = withRecent(withRecent(parseRecents(null), 'usr-1', 'org-1'), 'usr-2', 'org-9');

  assert.deepEqual(recents, { version: 1, people: { 'usr-1': ['org-1'], 'usr-2': ['org-9'] } });
  assert.deepEqual(JSON.parse(JSON.stringify(recents)), recents);
});

test('Nothing is remembered without a person or an organization', () => {
  const recents = withRecent(parseRecents(null), 'usr-1', 'org-1');

  assert.equal(withRecent(recents, '', 'org-2'), recents);
  assert.equal(withRecent(recents, 'usr-1', null), recents);
  assert.equal(withRecent(recents, undefined, undefined), recents);
});

test('A browser remembers few people: the one who changed longest ago leaves', () => {
  const people = Array.from({ length: REMEMBERED_PEOPLE + 2 }, (unused, index) => `usr-${index}`);
  const recents = people.reduce((remembered, personId) => withRecent(remembered, personId, 'org-1'), parseRecents(null));
  const again = withRecent(recents, 'usr-2', 'org-2');

  assert.deepEqual(Object.keys(recents.people), people.slice(-REMEMBERED_PEOPLE));
  assert.deepEqual(Object.keys(again.people), ['usr-3', 'usr-4', 'usr-5', 'usr-6', 'usr-2']);
  assert.deepEqual(recentIdsOf(again, 'usr-2'), ['org-2', 'org-1']);
});

/* The keyboard */

test('The arrows move from the search through the options and back', () => {
  assert.equal(nextOptionOf({ key: 'ArrowDown', index: SEARCH_INDEX, count: 5 }), 0);
  assert.equal(nextOptionOf({ key: 'ArrowDown', count: 5 }), 0);
  assert.equal(nextOptionOf({ key: 'ArrowDown', index: 0, count: 5 }), 1);
  assert.equal(nextOptionOf({ key: 'ArrowDown', index: 4, count: 5 }), 4);
  assert.equal(nextOptionOf({ key: 'ArrowUp', index: 2, count: 5 }), 1);
  assert.equal(nextOptionOf({ key: 'ArrowUp', index: 0, count: 5 }), SEARCH_INDEX);
  assert.equal(nextOptionOf({ key: 'Home', index: 3, count: 5 }), 0);
  assert.equal(nextOptionOf({ key: 'End', index: 1, count: 5 }), 4);
});

test('In the search, only the arrow down leaves it; other keys move nothing', () => {
  assert.equal(nextOptionOf({ key: 'ArrowUp', index: SEARCH_INDEX, count: 5 }), null);
  assert.equal(nextOptionOf({ key: 'Home', index: SEARCH_INDEX, count: 5 }), null);
  assert.equal(nextOptionOf({ key: 'End', index: SEARCH_INDEX, count: 5 }), null);
  assert.equal(nextOptionOf({ key: 'Enter', index: 2, count: 5 }), null);
  assert.equal(nextOptionOf({ key: 'a', index: 2, count: 5 }), null);
  assert.equal(nextOptionOf({ key: 'ArrowDown', index: SEARCH_INDEX, count: 0 }), null);
});

/* Where the popover opens */

test('With the trigger at the top, the popover opens under it', () => {
  const placement = placementOf({
    trigger: { top: 14, bottom: 62, left: 14, right: 266 },
    viewport: { width: 1140, height: 640 },
  });

  assert.equal(placement.side, SIDES.below);
  assert.deepEqual(placement.position, { left: 14, top: 70 });
  assert.equal(placement.width, 320);
  assert.equal(placement.maxHeight, 562);
});

test('With the trigger at the bottom, the popover opens above it', () => {
  const placement = placementOf({
    trigger: { top: 698, bottom: 746, left: 14, right: 266 },
    viewport: { width: 1140, height: 760 },
  });

  assert.equal(placement.side, SIDES.above);
  assert.deepEqual(placement.position, { left: 14, bottom: 70 });
  assert.equal(placement.maxHeight, 682);
});

test('In a short window, the popover opens where there is more room', () => {
  const viewport = { width: 1140, height: 400 };

  assert.equal(placementOf({ trigger: { top: 100, bottom: 148, left: 14, right: 266 }, viewport }).side, SIDES.below);
  assert.equal(placementOf({ trigger: { top: 250, bottom: 298, left: 14, right: 266 }, viewport }).side, SIDES.above);
});

test('Condensed, the popover opens to the side, level with the trigger', () => {
  const placement = placementOf({
    trigger: { top: 14, bottom: 58, left: 14, right: 58 },
    viewport: { width: 1140, height: 640 },
    isCondensed: true,
  });

  assert.equal(placement.side, SIDES.beside);
  assert.deepEqual(placement.position, { left: 66, top: 14 });
  assert.equal(placement.maxHeight, 618);
});

test('Condensed at the bottom, the popover stands on the bottom of the trigger', () => {
  const placement = placementOf({
    trigger: { top: 702, bottom: 746, left: 14, right: 58 },
    viewport: { width: 1140, height: 760 },
    isCondensed: true,
  });

  assert.equal(placement.side, SIDES.beside);
  assert.deepEqual(placement.position, { left: 66, bottom: 14 });
  assert.equal(placement.maxHeight, 738);
});

test('Condensed at the right edge, the popover opens to the left of the trigger', () => {
  const placement = placementOf({
    trigger: { top: 14, bottom: 58, left: 1082, right: 1126 },
    viewport: { width: 1140, height: 640 },
    isCondensed: true,
  });

  assert.deepEqual(placement.position, { left: 754, top: 14 });
});

test('The popover never leaves the window: it moves in and narrows', () => {
  const atTheEdge = placementOf({
    trigger: { top: 14, bottom: 62, left: 900, right: 1126 },
    viewport: { width: 1140, height: 640 },
  });
  const onAPhone = placementOf({
    trigger: { top: 14, bottom: 62, left: 14, right: 266 },
    viewport: { width: 375, height: 780 },
  });
  const onANarrowPhone = placementOf({
    trigger: { top: 14, bottom: 62, left: 14, right: 266 },
    viewport: { width: 300, height: 600 },
  });

  assert.equal(atTheEdge.position.left, 812);
  assert.equal(onAPhone.width, 320);
  assert.equal(onAPhone.position.left, 14);
  assert.equal(onANarrowPhone.width, 284);
  assert.equal(onANarrowPhone.position.left, 8);
});
