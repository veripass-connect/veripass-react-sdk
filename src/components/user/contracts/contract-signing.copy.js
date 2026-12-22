import { merge } from '../../auth/access/shared/access.copy.js';
import { languageOf } from '../../../i18n/locale.js';

/**
 * Texts of the contract signing page, per locale. A host picks the language with the `locale` prop
 * (`en` by default) and replaces any text with `ui.copy`, which has the same shape.
 */
export const CONTRACT_SIGNING_COPY = {
  en: {
    documentFallback: 'Contract',
    loadFailed: 'We could not load your contracts.',
    missing: 'This contract is not available for your account.',
    retry: 'Try again',
    back: 'Go back',
    storedDocument: 'The document is stored with this contract.',
    noText: 'This contract has no readable text.',
    alreadySigned: 'You already signed this contract.',
    notWaiting: 'This contract is not waiting for your signature.',
    code: 'Authenticator code',
    sign: 'Sign',
    decline: 'Decline',
    actionFailed: 'We could not complete this. Check the code and try again.',
  },
  es: {
    documentFallback: 'Contrato',
    loadFailed: 'No pudimos cargar tus contratos.',
    missing: 'Este contrato no está disponible para tu cuenta.',
    retry: 'Intentar de nuevo',
    back: 'Volver',
    storedDocument: 'El documento está guardado con este contrato.',
    noText: 'Este contrato no tiene texto para leer.',
    alreadySigned: 'Ya firmaste este contrato.',
    notWaiting: 'Este contrato no está esperando tu firma.',
    code: 'Código de la app de autenticación',
    sign: 'Firmar',
    decline: 'Rechazar',
    actionFailed: 'No pudimos completar esto. Revisa el código e inténtalo de nuevo.',
  },
  zh: {
    documentFallback: '合同',
    loadFailed: '无法加载你的合同。',
    missing: '你的账户无法查看此合同。',
    retry: '重试',
    back: '返回',
    storedDocument: '文件已随此合同保存。',
    noText: '此合同没有可阅读的文本。',
    alreadySigned: '你已签署此合同。',
    notWaiting: '此合同不在等待你签署。',
    code: '身份验证器代码',
    sign: '签署',
    decline: '拒绝',
    actionFailed: '操作未完成。请检查代码后重试。',
  },
};

/** The texts of a locale with the host's replacements on top. */
export function contractSigningCopyOf({ locale = 'en', copy = null } = {}) {
  return merge(CONTRACT_SIGNING_COPY[languageOf(locale)], copy);
}
