import { fill } from '../../../auth/access/shared/access.copy.js';
import { intlLocaleOf, languageOf } from '../../../../i18n/locale.js';
import { sentencesOf } from '../../account/shared/security-flow.js';

import { CONDITION_KINDS, MATCHES, RULE_EVENTS } from '../shared/organization-security-flow.js';

// 4 January 1970 was a Sunday: day 0 of a schedule.
const SUNDAY = Date.UTC(1970, 0, 4);
const DAY = 24 * 60 * 60 * 1000;
// Chinese writes no space between words and joins clauses with a full-width comma.
const JOINERS = Object.freeze({ zh: { word: '', clause: '，' } });
const joinersOf = (locale) => JOINERS[languageOf(locale)] || { word: ' ', clause: ', ' };

export const listTextOf = (values, locale) =>
  new Intl.ListFormat(intlLocaleOf(locale), { style: 'long', type: 'conjunction' }).format(values);

export const dayNameOf = (day, locale) =>
  new Intl.DateTimeFormat(intlLocaleOf(locale), { weekday: 'long', timeZone: 'UTC' }).format(new Date(SUNDAY + day * DAY));

export function countryNameOf(code, locale) {
  try {
    return new Intl.DisplayNames([intlLocaleOf(locale)], { type: 'region' }).of(code) || code;
  } catch (failure) {
    return code;
  }
}

/** The days of a schedule as words: "Monday to Friday" when they follow each other, a list otherwise. */
export function daysTextOf(days, { texts, locale }) {
  const sorted = [...days].sort((first, second) => first - second);
  const isRun = sorted.length >= 3 && sorted.every((day, index) => index === 0 || day === sorted[index - 1] + 1);

  if (isRun) {
    return fill(texts.says.range, { from: dayNameOf(sorted[0], locale), to: dayNameOf(sorted[sorted.length - 1], locale) });
  }

  return listTextOf(
    sorted.map((day) => dayNameOf(day, locale)),
    locale,
  );
}

function conditionTextOf(condition, { texts, ruleTexts, locale }) {
  const { says } = texts;
  const isInside = condition.match === MATCHES.inside;
  const writers = {
    [CONDITION_KINDS.networks]: () =>
      fill(isInside ? says.networksInside : says.networksOutside, { values: listTextOf(condition.values, locale) }),
    [CONDITION_KINDS.countries]: () =>
      fill(isInside ? says.countriesInside : says.countriesOutside, {
        values: listTextOf(
          condition.values.map((code) => countryNameOf(code, locale)),
          locale,
        ),
      }),
    [CONDITION_KINDS.schedule]: () =>
      fill(isInside ? says.scheduleInside : says.scheduleOutside, {
        days: daysTextOf(condition.days, { texts, locale }),
        from: condition.from,
        to: condition.to,
      }),
    [CONDITION_KINDS.device]: () => (condition.value === 'known' ? says.deviceKnown : says.deviceUnknown),
    [CONDITION_KINDS.risk]: () => (condition.value === 'high' ? says.riskHigh : says.riskMedium),
    [CONDITION_KINDS.methods]: () =>
      fill(says.methods, {
        values: listTextOf(
          condition.values.map((method) => ruleTexts.methodOptions[method] || method),
          locale,
        ),
      }),
  };

  return writers[condition.kind]?.() || '';
}

/**
 * What a rule does, as a person reads it in the list: "Asks to verify signing in, outside the
 * network 203.0.113.0/24. It does not apply to whoever administers".
 *
 * @param {Object} rule What `readRule` answers.
 * @param {Object} context `{ copy, locale }`: the texts of the family and the locale.
 */
export function ruleSummaryOf(rule, { copy, locale }) {
  const texts = copy.organization.rules;
  const ruleTexts = copy.organization.rule;
  const events = rule.events.map((event) => (event === RULE_EVENTS.action ? texts.says.action : texts.says.sign_in));
  const conditions = rule.conditions.map((condition) => conditionTextOf(condition, { texts, ruleTexts, locale })).filter(Boolean);
  const joiners = joinersOf(locale);
  const first = [`${texts.says[rule.effect] || ''}${joiners.word}${events.join(texts.says.and)}`.trim(), ...conditions].join(
    joiners.clause,
  );

  return sentencesOf([first, rule.exceptAdministrators ? texts.says.exceptAdministrators : '']);
}
