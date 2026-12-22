/**
 * The rules of the vault screens that do not depend on React: stages, answers of the services,
 * tabs, counts, dates and the texts of the organization vaults. Relative imports with `.js` so the
 * node tests load it.
 */
import { intlLocaleOf, languageOf } from '../../../i18n/locale.js';
import { domainOf, ITEM_KINDS } from '../../../utils/vault-crypto/vault-items.js';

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
/** Where an action of the device happened, as `POST /vault/device-events` takes it. */
export const VAULT_SURFACES = Object.freeze({ portal: 'portal', veripassMe: 'veripass_me', extension: 'extension' });

/** What the device reports: the action and the part of the item. */
export const DEVICE_ACTIONS = Object.freeze({ shown: 'shown', copied: 'copied', filled: 'filled' });
export const DEVICE_FIELDS = Object.freeze({ password: 'password', code: 'code', username: 'username', note: 'note' });

/** The levels of a shared vault, from the least to the most. */
export const ACCESS_LEVELS = Object.freeze({ use: 'use', edit: 'edit', manage: 'manage' });
export const ACCESS_LEVEL_ORDER = Object.freeze([ACCESS_LEVELS.use, ACCESS_LEVELS.edit, ACCESS_LEVELS.manage]);

/** Who a grant covers. */
export const GRANT_KINDS = Object.freeze({ team: 'team', organization: 'organization' });

/** Whether a level writes items (`edit`, `manage`). A level the server does not name is `edit`. */
export const canEditAt = (level) => (level || ACCESS_LEVELS.edit) !== ACCESS_LEVELS.use;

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
  deleted: 'vault.deleted',
  orgCreated: 'vault.organization.created',
  orgChanged: 'vault.organization.changed',
  orgDeleted: 'vault.organization.deleted',
  accessChanged: 'vault.access.changed',
  rotated: 'vault.rotated',
  shared: 'vault.item.shared',
});

export const VAULT_KINDS = Object.freeze({ personal: 'personal', organization: 'organization', team: 'team' });

/** The kind of a vault as the server sends it: `{ id, name, title }` or its name. */
export const kindOf = (vault) => vault?.kind?.name || vault?.kind || '';

/** The name of a value the server sends either as a word or as its catalog entry (`{ id, name, title }`). */
export const nameOf = (value) => (value && typeof value === 'object' ? value.name || '' : value || '');

/* What an activity entry acts on, in the words of the server (`vault_item`) and of older answers (`item`). */
const ITEM_TARGETS = new Set(['vault_item', 'item']);
const PERSON_TARGETS = new Set(['vault_member', 'user']);

/** The item an activity entry acts on, or ''. */
export const itemTargetOf = (entry) => (ITEM_TARGETS.has(nameOf(entry?.target?.type)) ? entry.target.id || '' : '');

/** The person an activity entry acts on, or ''. */
export const personTargetOf = (entry) => (PERSON_TARGETS.has(nameOf(entry?.target?.type)) ? entry.target.id || '' : '');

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

export function dayText(moment, locale = 'en') {
  const milliseconds = millisecondsOf(moment);

  return milliseconds ? new Intl.DateTimeFormat(intlLocaleOf(locale), { dateStyle: 'long' }).format(new Date(milliseconds)) : '';
}

export function timeText(moment, locale = 'en') {
  const milliseconds = millisecondsOf(moment);

  return milliseconds
    ? new Intl.DateTimeFormat(intlLocaleOf(locale), { hour: 'numeric', minute: '2-digit', hour12: true }).format(
        new Date(milliseconds),
      )
    : '';
}

/** When something happened, short: «Hoy, 9:14 a. m.», «Ayer», or the day. */
export function momentText(
  moment,
  { now = Date.now(), locale = 'en', today = 'Today', yesterday = 'Yesterday', isPrecise = false } = {},
) {
  const milliseconds = millisecondsOf(moment);

  if (!milliseconds) {
    return '';
  }

  const startOfToday = new Date(now).setHours(0, 0, 0, 0);
  const dayLength = 24 * 60 * 60 * 1000;
  const joint = languageOf(locale) === 'zh' ? ' ' : ', ';

  if (milliseconds >= startOfToday) {
    return `${today}${joint}${timeText(milliseconds, locale)}`;
  }

  if (milliseconds >= startOfToday - dayLength) {
    return isPrecise ? `${yesterday}${joint}${timeText(milliseconds, locale)}` : yesterday;
  }

  if (isPrecise) {
    const day = new Intl.DateTimeFormat(intlLocaleOf(locale), { day: 'numeric', month: 'short', year: 'numeric' })
      .format(new Date(milliseconds))
      .replace(/ de /g, ' ');

    return `${day}${joint}${timeText(milliseconds, locale)}`;
  }

  return dayText(milliseconds, locale);
}

/** The count of items on each tab: by kind, as the tabs name them. A password keeps its seed under Contraseñas. */
export function tabCountsOf(entries = []) {
  return {
    [ITEM_TABS.all]: entries.length,
    [ITEM_TABS.passwords]: entries.filter(({ content }) => content.kind === ITEM_KINDS.password).length,
    [ITEM_TABS.notes]: entries.filter(({ content }) => content.kind === ITEM_KINDS.note).length,
    [ITEM_TABS.codes]: entries.filter(({ content }) => content.kind === ITEM_KINDS.code).length,
  };
}

export function entriesOfTab(entries = [], tab = ITEM_TABS.all) {
  const keep = {
    [ITEM_TABS.all]: () => true,
    [ITEM_TABS.passwords]: ({ content }) => content.kind === ITEM_KINDS.password,
    [ITEM_TABS.notes]: ({ content }) => content.kind === ITEM_KINDS.note,
    [ITEM_TABS.codes]: ({ content }) => content.kind === ITEM_KINDS.code,
  }[tab];

  return entries.filter(keep || (() => true));
}

const changedOf = (entry) =>
  millisecondsOf(entry.content?.changed_at) ||
  millisecondsOf(entry.item?.modified) ||
  millisecondsOf(entry.content?.created_at) ||
  0;

/** The items in the order the list shows them: the last one changed first, then by name. */
export const sortedEntries = (entries = [], locale = 'en') =>
  [...entries].sort(
    (left, right) =>
      changedOf(right) - changedOf(left) ||
      String(left.content.name || '').localeCompare(String(right.content.name || ''), intlLocaleOf(locale), {
        sensitivity: 'base',
      }),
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
  'member.invite': 'access_added',
  'member.invite_cancel': 'access_removed',
  'member.level': 'access_changed',
  'member.remove': 'access_removed',
  'grant.add': 'access_added',
  'grant.level': 'access_changed',
  'grant.remove': 'access_removed',
  'item.create': 'item_added',
  'item.update': 'item_changed',
  'item.delete': 'item_deleted',
  'key.rotate': 'rotated',
  'item.shown': 'shown',
  'item.copied': 'copied',
  'item.filled': 'filled',
});

/** The words of an action reported by a device: what it did and with which part of the item. */
const DEVICE_ACTION_WORDS = Object.freeze({ shown: 'shown', copied: 'copied', filled: 'filled' });

/** The key of the copy of an activity entry, as `copy.record.actions` names it. */
export function activityActionOf(entry) {
  const action = ACTIVITY_OPERATIONS[entry?.operation];

  if (!DEVICE_ACTION_WORDS[action]) {
    return action || '';
  }

  return action === 'filled' ? 'filled' : `${action}_${nameOf(entry.field) || 'password'}`;
}

/** A list of names as a person writes it: «A», «A y B», «A, B y C». */
export function namesText(names = [], and = 'and') {
  if (names.length < 2) {
    return names[0] || '';
  }

  return `${names.slice(0, -1).join(', ')} ${and} ${names[names.length - 1]}`;
}

/**
 * Who has access to a vault of the organization, in the words of the table: «Team Finance, 12
 * people» for a team vault, «Whole organization, 86 people», «Finance and 2 people» for groups with
 * people added by name, «3 people» otherwise. `sizeOf(grant)` answers how many a group covers and
 * `coveredOf(grants)` how many different people the groups cover.
 */
export function accessSummaryOf({ vault, teamName = '', grantNames = [], sizeOf = () => 0, coveredCount = 0, copy, fill }) {
  const grants = vault?.access_grants || [];
  const total = (Number(vault?.member_count) || 0) + (Number(vault?.pending_count) || 0);

  if (kindOf(vault) === VAULT_KINDS.team && teamName) {
    const count = grants[0] ? sizeOf(grants[0]) : total;

    return fill(count === 1 ? copy.teamOne : copy.team, { name: teamName, count });
  }

  const whole = grants.find((grant) => grant.kind === GRANT_KINDS.organization);

  if (whole) {
    return fill(copy.everyone, { count: sizeOf(whole) });
  }

  const byName = Math.max(0, total - coveredCount);

  if (grantNames.length) {
    const name = namesText(grantNames, copy.and);

    return byName ? fill(byName === 1 ? copy.teamAndPerson : copy.teamAndPeople, { name, count: byName }) : name;
  }

  return fill(total === 1 ? copy.person : copy.people, { count: total });
}

/**
 * The rows of the Access tab, in the order of the board: the groups, the people added by name, then
 * whoever still waits for the key (by name or through a group).
 */
export function accessRowsOf({ grants = [], members = [], pending = [] }) {
  const groups = grants.map((grant) => ({
    key: `grant-${grant.kind}-${grant.id}`,
    grant: { kind: grant.kind, id: grant.id },
    level: grant.access_level,
  }));
  const named = members
    .filter((member) => !member.grant)
    .map((member) => ({ key: `member-${member.user_id}`, userId: member.user_id, level: member.access_level, isMember: true }));
  const waiting = pending.map((entry) => ({
    key: `pending-${entry.user_id}`,
    userId: entry.user_id,
    level: entry.access_level,
    via: entry.grant || null,
    isPending: true,
  }));

  return [...groups, ...named, ...waiting];
}

const MERGE_WINDOW = 120000;

/**
 * The rows of the activity: newest first, with the words of the operation, the name of the item when
 * this browser could decrypt it, and where it happened as device and country (never an address).
 * Removing a person and the change of key that follows from the same actor read as one row.
 */
export function activityRowsOf({ activity = [], itemNames = new Map(), describeWhere = () => '' }) {
  const known = [...activity]
    .filter((entry) => ACTIVITY_OPERATIONS[entry?.operation])
    .sort((left, right) => millisecondsOf(right.occurred_at) - millisecondsOf(left.occurred_at));
  const merged = new Set();
  const rotationOf = (entry) =>
    known.find(
      (other) =>
        other.operation === 'key.rotate' &&
        !merged.has(other.id) &&
        other.actor?.user_id === entry.actor?.user_id &&
        Math.abs(millisecondsOf(other.occurred_at) - millisecondsOf(entry.occurred_at)) <= MERGE_WINDOW,
    );

  return known
    .map((entry) => {
      const subjectId = personTargetOf(entry);
      const rotation = entry.operation === 'member.remove' && subjectId ? rotationOf(entry) : null;

      if (rotation) {
        merged.add(rotation.id);
      }

      return {
        entry,
        subjectId,
        action: rotation ? 'removed_and_rotated' : subjectId ? `${activityActionOf(entry)}_person` : activityActionOf(entry),
      };
    })
    .filter(({ entry }) => !merged.has(entry.id))
    .map(({ entry, subjectId, action }) => ({
      id: entry.id,
      userId: entry.actor?.user_id || '',
      subjectId,
      action,
      itemId: itemTargetOf(entry),
      itemName: itemNames.get(itemTargetOf(entry)) || '',
      where: describeWhere(entry),
      when: entry.occurred_at,
      outcome: entry.outcome,
      isReported: entry.reported_by === 'device',
    }));
}
