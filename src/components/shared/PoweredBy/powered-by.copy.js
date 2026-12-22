import { languageOf } from '../../../i18n/locale.js';
import { merge } from '../../auth/access/shared/access.copy.js';

/** Texts of the "Powered by" mark, per locale. `copy` replaces any text by the same keys. */
export const POWERED_BY_COPY = {
  en: { text: 'Powered by', logo: 'Veripass logo' },
  es: { text: 'Con la tecnología de', logo: 'Logo de Veripass' },
  zh: { text: '技术支持', logo: 'Veripass 标志' },
};

export function poweredByCopyOf({ locale = 'en', copy = null } = {}) {
  return merge(POWERED_BY_COPY[languageOf(locale)], copy);
}
