/**
 * The rules of the vault screens that do not depend on React: stages, answers of the services,
 * tabs, counts, dates and the texts of the organization vaults. Relative imports with `.js` so the
 * node tests load it.
 */
import { domainOf, hasCode, ITEM_KINDS } from '../../../utils/vault-crypto/vault-items.js';

/** Where the personal vault is. */
export const VAULT_STAGES = Object.freeze({
  checking: 'checking',
  unsupported: 'unsupported',
  failed: 'failed',
  none: 'none',
  creating: 'creating',
  locked: 'locked',
  recovering: 'recovering',
  opening: 'opening',
  ready: 'ready',
});

/** What the open vault shows in its main column. */
export const VAULT_VIEWS = Object.freeze({ list: 'list', item: 'item', report: 'report', settings: 'settings' });

export const ITEM_TABS = Object.freeze({ all: 'all', passwords: 'passwords', notes: 'notes', codes: 'codes' });

export const LOCK_REASONS = Object.freeze({ manual: 'manual', idle: 'idle', hidden: 'hidden' });

export const LOCK_MINUTE_OPTIONS = Object.freeze([1, 5, 15, 30, 60]);
export const DEFAULT_LOCK_MINUTES = 15;
export const LOCK_WARNING_SECONDS = 30;
export const CLIPBOARD_SECONDS = 30;
export const UNLOCK_ATTEMPTS = 5;
export const UNLOCK_WAIT_SECONDS = 60;
export const LOCK_MINUTES_STORAGE_KEY = 'veripass.vault.lockMinutes';

/** The events a host receives through `onEvent`, with `namespace: 'veripass'`. Never with a secret. */
export const VAULT_EVENTS = Object.freeze({
  created: 'vault.created',
  unlocked: 'vault.unlocked',
  locked: 'vault.locked',
  itemCreated: 'vault.item.created',
  itemChanged: 'vault.item.changed',
  itemDeleted: 'vault.item.deleted',
  imported: 'vault.imported',
  phraseChanged: 'vault.phrase.changed',
  kitChanged: 'vault.kit.changed',
  passkeyChanged: 'vault.passkey.changed',
  orgCreated: 'vault.organization.created',
  orgChanged: 'vault.organization.changed',
  accessChanged: 'vault.access.changed',
  rotated: 'vault.rotated',
  shared: 'vault.item.shared',
});

export const VAULT_KINDS = Object.freeze({ personal: 'personal', organization: 'organization', team: 'team' });

/** The kind of a vault as the server sends it: `{ id, name, title }` or its name. */
export const kindOf = (vault) => vault?.kind?.name || vault?.kind || '';

const STATUS_CONFLICT = 409;
const STATUS_MISSING = 404;
const STATUS_FORBIDDEN = 403;
const STATUS_UNAUTHORIZED = 401;

/** What a service answered, as the screens need it. */
export function answerOf(answer) {
  const status = Number(answer?.status) || 0;
  const needsProof = !answer?.success && status === STATUS_UNAUTHORIZED && Boolean(answer?.transport?.stepUp);

  return {
    ok: Boolean(answer?.success),
    result: answer?.result ?? null,
    status,
    isCancelled: Boolean(answer?.isCancelled),
    needsProof,
    isStale: status === STATUS_CONFLICT,
    isMissing: status === STATUS_MISSING,
    isRefused: status === STATUS_FORBIDDEN,
  };
}

export const listOf = (answer) => {
  const items = answer?.result?.items;

  return answer?.success && Array.isArray(items) ? items : null;
};

/** Milliseconds of a moment the services send (ms, seconds, ISO text or `{ $date }`). */
export function millisecondsOf(moment) {
  if (!moment) {
    return 0;
  }

  if (typeof moment === 'number') {
    return moment < 1e12 ? moment * 1000 : moment;
  }

  if (typeof moment === 'object' && moment.timestamp) {
    return millisecondsOf(moment.timestamp);
  }

  const value = new Date(moment?.$date || moment).getTime();

  return Number.isFinite(value) ? value : 0;
}

const languageOf = (locale) => (String(locale || '').startsWith('es') ? 'es' : 'en');

export function dayText(moment, locale = 'en') {
  const milliseconds = millisecondsOf(moment);

  return milliseconds ? new Intl.DateTimeFormat(languageOf(locale), { dateStyle: 'long' }).format(new Date(milliseconds)) : '';
}

export function timeText(moment, locale = 'en') {
  const milliseconds = millisecondsOf(moment);

  return milliseconds
    ? new Intl.DateTimeFormat(languageOf(locale), { hour: 'numeric', minute: '2-digit', hour12: true }).format(
        new Date(milliseconds),
      )
    : '';
}

/** When something happened, short: «Hoy, 9:14 a. m.», «Ayer», or the day. */
export function momentText(moment, { now = Date.now(), locale = 'en', today = 'Today', yesterday = 'Yesterday' } = {}) {
  const milliseconds = millisecondsOf(moment);

  if (!milliseconds) {
    return '';
  }

  const startOfToday = new Date(now).setHours(0, 0, 0, 0);
  const dayLength = 24 * 60 * 60 * 1000;

  if (milliseconds >= startOfToday) {
    return `${today}, ${timeText(milliseconds, locale)}`;
  }

  if (milliseconds >= startOfToday - dayLength) {
    return yesterday;
  }

  return dayText(milliseconds, locale);
}

/** The count of items on each tab. A password with a seed also counts under codes. */
export function tabCountsOf(entries = []) {
  return {
    [ITEM_TABS.all]: entries.length,
    [ITEM_TABS.passwords]: entries.filter(({ content }) => content.kind === ITEM_KINDS.password).length,
    [ITEM_TABS.notes]: entries.filter(({ content }) => content.kind === ITEM_KINDS.note).length,
    [ITEM_TABS.codes]: entries.filter(({ content }) => hasCode(content)).length,
  };
}

export function entriesOfTab(entries = [], tab = ITEM_TABS.all) {
  const keep = {
    [ITEM_TABS.all]: () => true,
    [ITEM_TABS.passwords]: ({ content }) => content.kind === ITEM_KINDS.password,
    [ITEM_TABS.notes]: ({ content }) => content.kind === ITEM_KINDS.note,
    [ITEM_TABS.codes]: ({ content }) => hasCode(content),
  }[tab];

  return entries.filter(keep || (() => true));
}

/** The items in the order the list shows them: by name, as a person reads it. */
export const sortedEntries = (entries = [], locale = 'en') =>
  [...entries].sort((left, right) =>
    String(left.content.name || '').localeCompare(String(right.content.name || ''), languageOf(locale), { sensitivity: 'base' }),
  );

/** A subdomain to say «and its subdomains, such as …»: the one stored, or `app.` before the domain. */
export function subdomainExampleOf(sites = []) {
  const domain = domainOf(sites[0]);
  const stored = sites.map(domainOf).find((host) => host !== domain && host.endsWith(`.${domain}`));

  return domain ? stored || `app.${domain}` : '';
}

/** The minutes saved on this device for the automatic lock. */
export function storedLockMinutes(storage = globalThis.localStorage) {
  try {
    const value = Number(storage?.getItem(LOCK_MINUTES_STORAGE_KEY));

    return LOCK_MINUTE_OPTIONS.includes(value) ? value : DEFAULT_LOCK_MINUTES;
  } catch (error) {
    return DEFAULT_LOCK_MINUTES;
  }
}

export function storeLockMinutes(minutes, storage = globalThis.localStorage) {
  try {
    storage?.setItem(LOCK_MINUTES_STORAGE_KEY, String(minutes));
  } catch (error) {
    return false;
  }

  return true;
}

/** Whether the screen is a phone, where hiding the page locks the vault. */
export const isCoarsePointer = (scope = globalThis) => Boolean(scope?.matchMedia?.('(pointer: coarse)')?.matches);

/** The operations of the activity of a vault, as the server writes them, and the words of each. */
export const ACTIVITY_OPERATIONS = Object.freeze({
  'vault.create': 'created',
  'vault.rename': 'renamed',
  'member.add': 'access_added',
  'member.remove': 'access_removed',
  'item.create': 'item_added',
  'item.update': 'item_changed',
  'item.delete': 'item_deleted',
  'key.rotate': 'rotated',
});

/**
 * Who has access to a vault of the organization, in the words of the table: «Team Finance, 4 people»
 * for a team vault, «3 people» otherwise. The members are the people who hold an envelope.
 */
export function accessSummaryOf({ vault, teamName = '', copy, fill }) {
  const count = Number(vault?.member_count) || 0;

  if (kindOf(vault) === VAULT_KINDS.team && teamName) {
    return fill(count === 1 ? copy.teamOne : copy.team, { name: teamName, count });
  }

  return fill(count === 1 ? copy.person : copy.people, { count });
}

/** The members who stay after removing `removedUserId`: the people who get the new key. */
export const remainingMembersOf = ({ members = [], removedUserId }) =>
  members.filter((member) => member.user_id !== removedUserId);

/**
 * The rows of the activity: newest first, with the words of the operation, the name of the item when
 * this browser could decrypt it, and where it happened as device and country (never an address).
 */
export function activityRowsOf({ activity = [], itemNames = new Map(), describeWhere = () => '' }) {
  return [...activity]
    .filter((entry) => ACTIVITY_OPERATIONS[entry?.operation])
    .sort((left, right) => millisecondsOf(right.occurred_at) - millisecondsOf(left.occurred_at))
    .map((entry) => ({
      id: entry.id,
      userId: entry.actor?.user_id || '',
      action: ACTIVITY_OPERATIONS[entry.operation],
      itemId: entry.target?.type === 'item' ? entry.target.id : '',
      itemName: entry.target?.type === 'item' ? itemNames.get(entry.target.id) || '' : '',
      where: describeWhere(entry),
      when: entry.occurred_at,
      outcome: entry.outcome,
    }));
}
