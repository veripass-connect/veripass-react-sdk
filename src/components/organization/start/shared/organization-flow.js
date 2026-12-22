/**
 * Pure rules of the screens where a person starts in an organization: which step comes next, how an
 * identifier is written and what each answer of the service means. No React and no network here.
 */
import { intlLocaleOf } from '../../../../i18n/locale.js';

export const START_VIEWS = Object.freeze({
  hub: 'hub',
  denied: 'denied',
  profile: 'profile',
  choose: 'choose',
  invitation: 'invitation',
  create: 'create',
  application: 'application',
  creating: 'creating',
  done: 'done',
  joined: 'joined',
  solo: 'solo',
  error: 'error',
  refused: 'refused',
  gone: 'gone',
});

export const START_CHOICES = Object.freeze({ join: 'join', create: 'create', solo: 'solo' });

/** The names hosts already pass as `ui.defaultAction` and write in the address (`#view=`). */
const LEGACY_ACTIONS = Object.freeze({
  'choose-organization': START_CHOICES.join,
  'create-organization': START_CHOICES.create,
  'join-host': START_CHOICES.solo,
});

const VIEW_OF_CHOICE = Object.freeze({
  [START_CHOICES.join]: START_VIEWS.choose,
  [START_CHOICES.create]: START_VIEWS.create,
  [START_CHOICES.solo]: START_VIEWS.solo,
});

export const JOIN_REASONS = Object.freeze({ invitation: 'invitation', domain: 'domain' });

export const JOIN_OUTCOMES = Object.freeze({
  joined: 'joined',
  refused: 'refused',
  ruleDenied: 'rule_denied',
  gone: 'gone',
  notYours: 'not_yours',
  unreachable: 'unreachable',
  failed: 'failed',
});

export const CREATE_OUTCOMES = Object.freeze({
  created: 'created',
  slugTaken: 'slug_taken',
  timeout: 'timeout',
  unreachable: 'unreachable',
  failed: 'failed',
});

export const SLUG_STATES = Object.freeze({
  empty: 'empty',
  invalid: 'invalid',
  checking: 'checking',
  free: 'free',
  taken: 'taken',
  unknown: 'unknown',
});

export const SLUG_MAX_LENGTH = 63;
const SLUG_PATTERN = /^(?=.{2,63}$)[a-z0-9]+(-[a-z0-9]+)*$/;
const GONE_STATUSES = [404, 409, 410];

const own = (table, key) => (typeof key === 'string' && Object.hasOwn(table, key) ? table[key] : undefined);

export const choiceOf = (action) => own(LEGACY_ACTIONS, action) || own(START_CHOICES, action) || START_CHOICES.join;
export const viewOfChoice = (choice) => own(VIEW_OF_CHOICE, choice) || START_VIEWS.hub;

/** The view an address asks for (`#view=create-organization`), or null when it names none a person may open directly. */
export function viewOfHash(hash = '') {
  const name = String(hash || '').replace(/^#?view=/, '');
  const choice = own(LEGACY_ACTIONS, name);

  return choice && choice !== START_CHOICES.solo ? VIEW_OF_CHOICE[choice] : null;
}

/** An identifier from a name: lower case, without accents, words joined by hyphens. */
export function slugOf(text = '') {
  return String(text)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, SLUG_MAX_LENGTH)
    .replace(/-+$/, '');
}

/** What a person types in the identifier field, kept to what an identifier may hold while they type. */
export function typedSlugOf(text = '') {
  return String(text)
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-+/, '')
    .slice(0, SLUG_MAX_LENGTH);
}

export const isSlug = (slug) => SLUG_PATTERN.test(String(slug || ''));

/** What the service said about an identifier. An answer that cannot be read leaves it unknown: the form still sends. */
export function readSlugAnswer(answer, slug) {
  const result = answer?.success && answer.result && typeof answer.result === 'object' ? answer.result : null;

  if (!result || result.slug !== slug) {
    return { state: SLUG_STATES.unknown, suggestion: '' };
  }

  if (result.is_valid === false) {
    return { state: SLUG_STATES.invalid, suggestion: '' };
  }

  return result.is_available
    ? { state: SLUG_STATES.free, suggestion: '' }
    : { state: SLUG_STATES.taken, suggestion: typeof result.suggestion === 'string' ? result.suggestion : '' };
}

/** Whether the person still has to say their name before anything else. */
export function needsProfile(user) {
  const profile = user?.payload?.profile || user?.profile;

  return Boolean(user) && (!profile?.first_name || !profile?.last_name || !profile?.display_name);
}

/** The name the person is greeted by, or '' when it is not known. */
export function firstNameOf(user) {
  const profile = user?.payload?.profile || user?.profile;

  return String(profile?.first_name || profile?.display_name || '')
    .trim()
    .split(/\s+/)[0];
}

export const emailOf = (user) =>
  String((user?.payload?.profile || user?.profile)?.primary_email_address || user?.email || '').trim();

/**
 * "Step 1 of 2", or null when the path has a single step. The name comes first when it is missing;
 * the application step only exists for somebody building a product on Veripass.
 */
export function stepOf({ view, choice, asksProfile = false, isDeveloper = false }) {
  const path = [
    ...(asksProfile ? [START_VIEWS.profile] : []),
    ...(choice === START_CHOICES.create ? [START_VIEWS.create] : []),
    ...(choice === START_CHOICES.create && isDeveloper ? [START_VIEWS.application] : []),
    ...(choice === START_CHOICES.join ? [START_VIEWS.choose] : []),
  ];
  const position = path.indexOf(view);

  return position < 0 || path.length < 2 ? null : { current: position + 1, total: path.length };
}

/** The organizations a person may join, as the screen draws them. Anything that is not one is left out. */
export function readJoinable(answer) {
  const items = Array.isArray(answer?.result?.items) ? answer.result.items : null;

  if (!answer?.success || !items) {
    return null;
  }

  return items
    .filter((item) => item?.organization?.id && Object.values(JOIN_REASONS).includes(item.reason))
    .map((item) => ({
      key: item.invitation?.id ? `invitation:${item.invitation.id}` : `domain:${item.organization.id}`,
      reason: item.reason,
      organization: {
        id: item.organization.id,
        name: item.organization.display_name || item.organization.slug || '',
        slug: item.organization.slug || '',
      },
      invitation: item.invitation?.id
        ? {
            id: item.invitation.id,
            invitedBy: item.invitation.invited_by_name || '',
            positionTitle: item.invitation.position_title || '',
            validUntil: Number(item.invitation.valid_until) || null,
          }
        : null,
      domain: item.domain || '',
    }));
}

/** One invitation, read from the service: the same shape as an item of the list. */
export function readInvitation(answer) {
  const read = readJoinable({ success: answer?.success, result: { items: [answer?.result] } });

  return read?.[0]?.invitation ? read[0] : null;
}

/** Whether a row matches what the person typed in the search, without minding case or accents. */
export function matchesSearch(item, search = '') {
  const plain = (text) =>
    String(text || '')
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase();
  const wanted = plain(search).trim();

  return !wanted || plain(item.organization.name).includes(wanted) || plain(item.organization.slug).includes(wanted);
}

const statusOf = (answer) => Number(answer?.status || answer?.transport?.status) || null;
const isUnreachable = (answer) => !answer || Boolean(answer.isNetworkError);

/** What joining an organization or answering an invitation ended in. A session comes back when the service opened one. */
export function readJoinAnswer(answer) {
  if (isUnreachable(answer) || answer.isTimeout) {
    return { outcome: JOIN_OUTCOMES.unreachable };
  }

  const status = statusOf(answer);

  if (answer.success) {
    const result = answer.result && typeof answer.result === 'object' ? answer.result : null;

    return { outcome: JOIN_OUTCOMES.joined, session: result?.token ? result : null, result };
  }

  if (GONE_STATUSES.includes(status)) {
    return { outcome: JOIN_OUTCOMES.gone };
  }

  if (status === 403 && /another person/i.test(String(answer.message || ''))) {
    return { outcome: JOIN_OUTCOMES.notYours };
  }

  // 470: an access rule of the organization refuses this entry (the network, the country, the time
  // or the device). Trying again does not help, and it is not about being invited (KI-92).
  if (status === 470) {
    return { outcome: JOIN_OUTCOMES.ruleDenied };
  }

  return { outcome: status === 403 ? JOIN_OUTCOMES.refused : JOIN_OUTCOMES.failed };
}

/**
 * What creating an organization ended in. A timeout is told apart and the form is kept: the service
 * may still have created the organization after the browser stopped waiting, so a retry asks first
 * (`recoverTimedOutCreate`).
 */
export function readCreateAnswer(answer) {
  if (answer?.isTimeout || /timeout/i.test(String(answer?.message || ''))) {
    return { outcome: CREATE_OUTCOMES.timeout };
  }

  if (isUnreachable(answer)) {
    return { outcome: CREATE_OUTCOMES.unreachable };
  }

  if (answer.success) {
    return {
      outcome: CREATE_OUTCOMES.created,
      organization: answer.result?.organization || null,
      application: answer.result?.application || null,
    };
  }

  return { outcome: statusOf(answer) === 409 ? CREATE_OUTCOMES.slugTaken : CREATE_OUTCOMES.failed };
}

const itemsOfAnswer = (answer) => {
  const result = answer?.result;
  const items = Array.isArray(result) ? result : result?.items;

  return Array.isArray(items) ? items : [];
};

/**
 * Before a create that timed out is sent again: is the organization already there? The identifier
 * is looked up; held by an organization the person is a member of, it is theirs and is answered as
 * created; held by another, it is taken; free, nothing was created and `null` says to send it again.
 * When the service cannot tell, the answer is the timeout again: sending once more could make the
 * person run into their own organization.
 *
 * @param {Object} args
 * @param {string} args.slug The identifier that was sent.
 * @param {string} args.userId Who created it.
 * @param {Function} args.findBySlug `(slug)` answers the envelope of the organizations with that identifier.
 * @param {Function} args.findMembership `({ userId, organizationId })` answers the envelope of the memberships of the person there.
 */
export async function recoverTimedOutCreate({ slug, userId, findBySlug, findMembership }) {
  const bySlug = await findBySlug(slug);

  if (!bySlug?.success) {
    return { outcome: CREATE_OUTCOMES.timeout };
  }

  const holder = itemsOfAnswer(bySlug)[0] || null;

  if (!holder?.id) {
    return null;
  }

  const memberships = userId ? await findMembership({ userId, organizationId: holder.id }) : null;

  if (!memberships?.success) {
    return { outcome: CREATE_OUTCOMES.timeout };
  }

  const isTheirs = itemsOfAnswer(memberships).some((membership) => membership?.organization_id === holder.id);

  return isTheirs
    ? { outcome: CREATE_OUTCOMES.created, organization: holder, application: null }
    : { outcome: CREATE_OUTCOMES.slugTaken };
}

/** A day as a person reads it ("December 24, 2026"), or '' when there is none. */
export function dayOf(moment, locale = 'en') {
  if (!moment) {
    return '';
  }

  return new Intl.DateTimeFormat(intlLocaleOf(locale), { dateStyle: 'long' }).format(new Date(moment));
}
