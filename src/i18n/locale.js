/**
 * The languages of the SDK. Every text file (`*.copy.js`) carries the same keys in `en`, `es` and `zh`;
 * a host picks one with the `locale` prop. 'es-CO', 'ES' and 'zh-CN' read Spanish and Chinese; any other
 * language reads English.
 */
export const DEFAULT_LOCALE = 'en';

export const SUPPORTED_LOCALES = Object.freeze(['en', 'es', 'zh']);

// BCP 47 tags for Intl, keyed by the SDK language.
const INTL_LOCALES = Object.freeze({ en: 'en-US', es: 'es', zh: 'zh-CN' });

export const languageOf = (locale) => {
  const language = String(locale || '')
    .toLowerCase()
    .split(/[-_]/)[0];

  return SUPPORTED_LOCALES.includes(language) ? language : DEFAULT_LOCALE;
};

export const intlLocaleOf = (locale) => INTL_LOCALES[languageOf(locale)];
