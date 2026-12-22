import { merge } from '../../auth/access/shared/access.copy.js';

/**
 * The texts of the contracts of an organization (list, viewer and acceptance), in English, Spanish and Chinese.
 * A host changes any of them through `ui.copy`, with the same keys.
 */
export const CONTRACTS_COPY = Object.freeze({
  en: {
    allAccepted: 'All contracts accepted',
    allAcceptedBody: 'You have accepted all required contracts and agreements.',
    pendingOne: '{count} contract pending acceptance',
    pendingMany: '{count} contracts pending acceptance',
    reviewBody: 'Review and accept the following agreements to continue.',
    untitled: 'Untitled Contract',
    contract: 'Contract',
    read: 'Read',
    accepting: 'Accepting...',
    acceptAll: 'Accept all contracts',
    version: 'Version {version}',
    accepted: 'Accepted',
    pending: 'Pending',
    noContent: 'No content available for this contract.',
    noContracts: 'No contracts found for this application.',
  },
  es: {
    allAccepted: 'Todos los contratos están aceptados',
    allAcceptedBody: 'Ya aceptaste todos los contratos y acuerdos requeridos.',
    pendingOne: '{count} contrato por aceptar',
    pendingMany: '{count} contratos por aceptar',
    reviewBody: 'Revisa y acepta los siguientes acuerdos para continuar.',
    untitled: 'Contrato sin título',
    contract: 'Contrato',
    read: 'Leer',
    accepting: 'Aceptando...',
    acceptAll: 'Aceptar todos los contratos',
    version: 'Versión {version}',
    accepted: 'Aceptado',
    pending: 'Pendiente',
    noContent: 'Este contrato no tiene contenido disponible.',
    noContracts: 'Esta aplicación no tiene contratos.',
  },
  zh: {
    allAccepted: '所有合同均已接受',
    allAcceptedBody: '你已接受所有必需的合同和协议。',
    pendingOne: '{count} 份合同待接受',
    pendingMany: '{count} 份合同待接受',
    reviewBody: '请查看并接受以下协议后继续。',
    untitled: '未命名的合同',
    contract: '合同',
    read: '阅读',
    accepting: '正在接受...',
    acceptAll: '接受所有合同',
    version: '版本 {version}',
    accepted: '已接受',
    pending: '待接受',
    noContent: '该合同暂无内容。',
    noContracts: '该应用没有合同。',
  },
});

/** The texts of a locale with the host's `copy` on top. An unknown locale falls back to its language, then to English. */
export function contractsCopyOf({ locale = 'en', copy = null } = {}) {
  const language = String(locale || 'en').toLowerCase();
  const base = CONTRACTS_COPY[language] || CONTRACTS_COPY[language.slice(0, 2)] || CONTRACTS_COPY.en;

  return merge(base, copy);
}

/** Puts `{name}` values into a text. */
export const fillContractsCopy = (text, values = {}) =>
  String(text || '').replace(/\{(\w+)\}/g, (match, name) => (values[name] === undefined ? match : String(values[name])));
