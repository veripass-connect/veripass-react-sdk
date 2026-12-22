import { intlLocaleOf } from '../../../../i18n/locale.js';

/** Two-letter codes of the countries and territories of ISO 3166-1. Their names come from the browser, in the language of the screen. */
const COUNTRY_CODES =
  'AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW'.split(
    ' ',
  );

/** The countries a field offers: `{ code, name }`, by name in the language of the screen. */
export function countriesOf(locale = 'en') {
  const language = intlLocaleOf(locale);

  try {
    const names = new Intl.DisplayNames([language], { type: 'region' });

    return COUNTRY_CODES.map((code) => ({ code, name: names.of(code) || code })).sort((left, right) =>
      left.name.localeCompare(right.name, language),
    );
  } catch (failure) {
    return COUNTRY_CODES.map((code) => ({ code, name: code }));
  }
}

/** The country a stored code or name stands for, or one made of the stored name when the list does not have it. */
export function findCountry(countries, { code = '', name = '' } = {}) {
  const wantedCode = String(code || '').toUpperCase();
  const found = countries.find((country) => country.code === wantedCode) || countries.find((country) => country.name === name);

  if (found) {
    return found;
  }

  return name ? { code: wantedCode, name } : null;
}
