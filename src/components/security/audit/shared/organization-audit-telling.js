/**
 * How the security log is told to a person: the sentences of an entry and of a seal, made of the
 * texts of the screen and of what the entry holds. Nothing here asks the service.
 */
import { fill } from '../../../auth/access/shared/access.copy.js';
import { countryOf, dayOf, deviceOf } from '../../account/shared/security-flow.js';

import {
  ACTOR_KINDS,
  FACT_KINDS,
  countOf,
  hourOf,
  outcomeKeyOf,
  rowMomentOf,
  sealDayOf,
  signInTitleKeyOf,
  whatOf,
  whoOf,
} from './organization-audit-flow.js';

const languageOf = (locale) => (String(locale || '').startsWith('es') ? 'es' : 'en');

/** Some names as a sentence lists them ("ES256 and ML-DSA-65"). */
export const listTextOf = (items = [], locale = 'en') =>
  new Intl.ListFormat(languageOf(locale), { style: 'long', type: 'conjunction' }).format(items.filter(Boolean));

/** What happened, as the list says it. */
export function whatTextOf(entry, texts, { titles = {} } = {}) {
  const what = whatOf(entry);

  return fill(texts.what[what.key] || texts.what.other, { permission: titles[what.permission] || what.permission || '' });
}

/** The title of an opened entry: a sign-in that did not end well says so. */
export function entryTitleOf(entry, texts, look = {}) {
  const key = signInTitleKeyOf(entry);

  return (key && texts.what[key]) || whatTextOf(entry, texts, look);
}

/** Who did it. A person or an application without a known name is told with general words, never with an id. */
export function whoTextOf(entry, texts, { names = {}, clientNames = {} } = {}) {
  const who = whoOf(entry);

  if (who.kind === ACTOR_KINDS.person) {
    return names[who.userId] || texts.who.person;
  }

  if (who.kind === ACTOR_KINDS.agent) {
    return clientNames[who.clientId] ? fill(texts.who.agentNamed, { name: clientNames[who.clientId] }) : texts.who.agent;
  }

  if (who.kind === ACTOR_KINDS.service) {
    return clientNames[who.clientId] || texts.who.service;
  }

  return texts.who[who.kind] || texts.who.unknown;
}

/** From where: the country and the address, whichever are known. */
export function whereTextOf(entry, texts, { locale = 'en' } = {}) {
  const country = countryOf(entry.origin.country, locale);
  const address = entry.origin.ip;

  if (country && address) {
    return fill(texts.where.full, { country, address });
  }

  return country || address || texts.where.unknown;
}

/** The browser and the system of an entry ("Chrome on Windows"), or '' when it does not say. */
export function deviceTextOf(entry, texts) {
  const { browser, system } = deviceOf(entry.origin.userAgent);

  return browser && system ? fill(texts.where.device, { browser, system }) : browser || system;
}

export const outcomeTextOf = (entry, texts) => texts.outcomes[outcomeKeyOf(entry)] || texts.outcomes.success;

/** When it happened, as a row says it. */
export function rowMomentTextOf(entry, texts, { now = Date.now(), locale = 'en' } = {}) {
  const moment = rowMomentOf(entry.at, { now, locale });

  return moment.kind === 'day' ? moment.day : fill(texts.activity[moment.kind], { hour: moment.hour });
}

/** When it happened, to the second, as an opened entry says it. */
export function entryMomentTextOf(entry, texts, { now = Date.now(), locale = 'en' } = {}) {
  const isToday = rowMomentOf(entry.at, { now, locale }).kind === 'today';

  return fill(isToday ? texts.entry.momentToday : texts.entry.moment, {
    day: dayOf(entry.at, locale),
    hour: hourOf(entry.at, { locale, hasSeconds: true }),
  });
}

/** The value of a fact of an entry, as a text. Whether it is drawn as code is said by its kind. */
export function factTextOf(fact, texts, { names = {}, clientNames = {}, resourceNames = {}, titles = {}, locale = 'en' } = {}) {
  const byKind = {
    [FACT_KINDS.person]: () => names[fact.value] || texts.who.person,
    [FACT_KINDS.application]: () => clientNames[fact.value] || texts.who.service,
    [FACT_KINDS.permission]: () => titles[fact.value] || fact.value,
    [FACT_KINDS.permissions]: () =>
      listTextOf(
        fact.value.map((permission) => titles[permission] || permission),
        locale,
      ),
    [FACT_KINDS.resource]: () => resourceNames[fact.value] || fact.value,
    [FACT_KINDS.rules]: () => listTextOf(fact.value, locale),
    [FACT_KINDS.methods]: () =>
      listTextOf(
        fact.value.map((method) => texts.methods[method] || method),
        locale,
      ),
    [FACT_KINDS.number]: () => countOf(fact.value, locale),
    [FACT_KINDS.read]: () => texts.reads[fact.value] || fact.value,
  };

  return byKind[fact.kind]?.() ?? String(fact.value);
}

/** What a seal fixes, in one sentence. */
export function sealSummaryOf(seal, texts, { locale = 'en' } = {}) {
  return fill(seal.count === 1 ? texts.integrity.sealOne : texts.integrity.seal, {
    count: countOf(seal.count, locale),
    first: countOf(seal.first, locale),
    last: countOf(seal.last, locale),
    algorithms: listTextOf(seal.algorithms, locale),
  });
}

export const sealDayTextOf = (seal, locale = 'en') => sealDayOf(seal.day, locale);
