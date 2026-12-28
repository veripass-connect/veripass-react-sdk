/**
 * What the team and account screens decide, without React: how an answer of the service is read,
 * how a person is named and drawn, and how a count or a date is told.
 */
import { ACTION_OUTCOMES, dayOf, initialsOf, readActionAnswer } from '../../../security/account/shared/security-flow.js';
import { intlLocaleOf } from '../../../../i18n/locale.js';

export const LOAD_STATES = Object.freeze({
  loading: 'loading',
  ready: 'ready',
  failed: 'failed',
  refused: 'refused',
  missing: 'missing',
});

export const SAVE_OUTCOMES = Object.freeze({ done: 'done', refused: 'refused', cancelled: 'cancelled', failed: 'failed' });

export const VERIFICATION_LEVELS = Object.freeze({ verified: 'verified', identified: 'identified', none: 'none' });

/** Colours of the letters of a person without a picture. The first one is replaced by the accent of the host. */
export const AVATAR_HUES = Object.freeze(['#101C42', '#3a2e4f', '#0f5f59', '#7c2d12', '#1e3a8a']);

const STATUS_FORBIDDEN = 403;

const statusOf = (answer) => Number(answer?.status) || 0;
const textOf = (value) => (typeof value === 'string' ? value.trim() : '');

/** The items of a list answer, or null when the answer cannot be read: never an empty list by mistake. */
export function itemsOf(answer) {
  const items = answer?.result?.items;

  return answer?.success && Array.isArray(items) ? items : null;
}

/** Whether the service says the signed-in person may not do or see this. */
export const isRefused = (answer) => !answer?.success && statusOf(answer) === STATUS_FORBIDDEN;

/** How a list ended: ready with its items, refused, or failed. */
export function readItems(answer) {
  const items = itemsOf(answer);

  if (items) {
    return { state: LOAD_STATES.ready, items };
  }

  return { state: isRefused(answer) ? LOAD_STATES.refused : LOAD_STATES.failed, items: [] };
}

/** What happened to a change: done, refused by the service, closed by the person, or failed. */
export function readSave(answer) {
  if (answer?.isCancelled) {
    return { outcome: SAVE_OUTCOMES.cancelled, result: null };
  }

  const { outcome, result = null } = readActionAnswer(answer);

  if (outcome === ACTION_OUTCOMES.done) {
    return { outcome: SAVE_OUTCOMES.done, result };
  }

  return { outcome: outcome === ACTION_OUTCOMES.refused ? SAVE_OUTCOMES.refused : SAVE_OUTCOMES.failed, result: null };
}

/** The name a person is called by: the visible one, then their names, their username, their email. */
export function personNameOf(profile = {}) {
  const names = [textOf(profile?.first_name), textOf(profile?.last_name)].filter(Boolean).join(' ');

  return (
    textOf(profile?.display_name) ||
    names ||
    textOf(profile?.username) ||
    textOf(profile?.primary_email_address) ||
    textOf(profile?.email)
  );
}

export const firstNameOf = (profile = {}) => textOf(profile?.first_name) || personNameOf(profile).split(/\s+/)[0] || '';

export const personInitialsOf = (name) => initialsOf(name);

/** The colour of the letters of a person: always the same for the same id. */
export function avatarHueOf(id, hues = AVATAR_HUES) {
  if (!hues.length) {
    return '';
  }

  const sum = [...String(id ?? '')].reduce((total, character) => (total * 31 + character.codePointAt(0)) % 2147483647, 7);

  return hues[sum % hues.length];
}

/** A phone as it is dialled ("+57 300 123 4567"), from the object the service keeps or a plain text. */
export function phoneTextOf(phone) {
  if (typeof phone === 'string') {
    return phone.trim();
  }

  const number = textOf(phone?.phone_number);
  const dialCode = textOf(String(phone?.country?.dial_code ?? '')).replace(/^\+/, '');

  if (number && dialCode) {
    return `+${dialCode} ${number}`;
  }

  return textOf(phone?.international_phone_number) || number;
}

/** The last four characters of a document: the only part a screen shows. */
export function documentEndOf(nationalId) {
  const identification = textOf(String(nationalId?.identification ?? '')).replace(/\s+/g, '');

  return identification.slice(-4);
}

/** How far the service says a person was checked. Only the service decides "verified". */
export function verificationOf(profile = {}) {
  if (profile?.is_verified === true) {
    return VERIFICATION_LEVELS.verified;
  }

  return documentEndOf(profile?.primary_national_id) ? VERIFICATION_LEVELS.identified : VERIFICATION_LEVELS.none;
}

const millisecondsOf = (moment) => {
  const value = typeof moment === 'object' && moment !== null ? moment.timestamp : moment;
  // The service keeps some moments as digits in a text ("1798425862488"), which no date parser reads.
  const milliseconds = typeof value === 'number' || /^\d+$/.test(value) ? Number(value) : Date.parse(value);

  return Number.isFinite(milliseconds) && milliseconds > 0 ? milliseconds : null;
};

export const momentOf = millisecondsOf;

/** A day in a table ("Dec 18, 2026", "18 dic 2026"), or '' when there is none. */
export function shortDayOf(moment, locale = 'en') {
  const milliseconds = millisecondsOf(moment);

  if (!milliseconds) {
    return '';
  }

  return new Intl.DateTimeFormat(intlLocaleOf(locale), { day: 'numeric', month: 'short', year: 'numeric' })
    .format(new Date(milliseconds))
    .replace(/\./g, '');
}

/** A moment in a table: the hour for today ("9:14"), the day and the hour before. `isToday` tells which. */
export function momentTextOf(moment, { now = Date.now(), locale = 'en' } = {}) {
  const milliseconds = millisecondsOf(moment);

  if (!milliseconds) {
    return null;
  }

  const hour = new Intl.DateTimeFormat(intlLocaleOf(locale), { hour: 'numeric', minute: '2-digit', hour12: false }).format(
    new Date(milliseconds),
  );
  const isToday = milliseconds >= new Date(now).setHours(0, 0, 0, 0) && milliseconds <= now;

  return { isToday, hour, day: shortDayOf(milliseconds, locale) };
}

export const longDayOf = (moment, locale = 'en') => dayOf(millisecondsOf(moment), locale);

/** A value typed into a date field ("2026-12-18") as the moment the service keeps, or null. */
export function dateInputToMoment(text) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(textOf(text));

  return match ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])).getTime() : null;
}

/** A moment as a date field takes it ("2026-12-18"), or ''. */
export function momentToDateInput(moment) {
  const milliseconds = millisecondsOf(moment);

  if (!milliseconds) {
    return '';
  }

  const date = new Date(milliseconds);
  const pad = (number) => String(number).padStart(2, '0');

  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** A text without accents or case, to compare what a person types with what a list holds. */
export const foldText = (text) =>
  String(text ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();

export const matchesText = (texts = [], search = '') => {
  const wanted = foldText(search);

  return !wanted || texts.some((text) => foldText(text).includes(wanted));
};

/** The sentence of a count: none, one or many. */
export const pluralOf = (count, { none, one, many }) => {
  if (!count) {
    return none;
  }

  return count === 1 ? one : many;
};

/** Several names as one phrase ("Finanzas y Operaciones"), kept as they are written. */
export function namesPhraseOf(names = [], locale = 'en') {
  const kept = names.map((name) => textOf(String(name ?? ''))).filter(Boolean);

  try {
    return new Intl.ListFormat(intlLocaleOf(locale), { style: 'long', type: 'conjunction' }).format(kept);
  } catch (failure) {
    return kept.join(', ');
  }
}

/** The organization a session works in: `{ id, name }`, with '' for what the session does not say. */
export function sessionOrganizationOf(user) {
  const id = user?.memberships?.active?.organization_id || user?.payload?.organization_id || '';
  const link = (user?.memberships?.items || []).find((item) => item?.organization_id === id);
  const hostName = user?.host_organization?.id === id ? user?.host_organization?.profile?.display_name : '';

  return { id, name: textOf(link?.context?.organization?.profile?.display_name) || textOf(hostName) };
}

/** The ids a session knows its person by. */
export const sessionPersonIdsOf = (user) =>
  [user?.identity, user?.id, user?.payload?.id, user?.payload?.identity].filter((id) => typeof id === 'string' && id);
