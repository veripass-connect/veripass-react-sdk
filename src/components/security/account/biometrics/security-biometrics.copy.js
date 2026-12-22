import { merge } from '../../../auth/access/shared/access.copy.js';
import { languageOf } from '../../../../i18n/locale.js';

/**
 * The sentences of the group "Face and voice" of the account security, in English, Spanish and Chinese.
 * A host changes any of them through `ui.copy.biometrics`, with the same keys.
 */
export const SECURITY_BIOMETRICS_COPY = Object.freeze({
  en: {
    group: 'Face and voice',
    faceTitle: 'Face',
    faceEnrolled: 'Enrolled on {day}',
    faceEnrolledPlain: 'Enrolled',
    faceNone: 'Not enrolled',
    faceEntryTitle: 'Encrypted template of your face',
    faceEntrySummary: 'It is used to verify your identity and to confirm sensitive actions',
    faceHint: 'If you erase it, your account stops being verified until you enroll it again.',
    voiceTitle: 'Voice',
    voiceEnrolled: 'Enrolled on {day}',
    voiceEnrolledPlain: 'Enrolled',
    voiceNone: 'Not enrolled. It is an additional signal, never the only one',
    voiceEntryTitle: 'Encrypted template of your voice',
    voiceEntrySummary: 'It is one more signal when you confirm a sensitive action',
    enroll: 'Enroll',
    enrollFace: 'Enroll your face',
    enrollVoice: 'Enroll your voice',
    erase: 'Erase',
    eraseFaceNamed: 'Erase the template of your face',
    eraseVoiceNamed: 'Erase the template of your voice',
    eraseFaceTitle: 'Erase your face',
    eraseFaceLead:
      'We erase the template at once and it cannot be recovered. Your account stops being verified until you enroll your face again.',
    eraseVoiceTitle: 'Erase your voice',
    eraseVoiceLead: 'We erase the template at once and it cannot be recovered.',
    eraseNote: 'We ask you to confirm it is you before erasing it.',
    eraseFailed: 'We could not erase it. Try again in a moment.',
    erasedFace: 'We erased the template of your face.',
    erasedVoice: 'We erased the template of your voice.',
  },
  es: {
    group: 'Rostro y voz',
    faceTitle: 'Rostro',
    faceEnrolled: 'Registrado el {day}',
    faceEnrolledPlain: 'Registrado',
    faceNone: 'Sin registrar',
    faceEntryTitle: 'Plantilla cifrada de tu rostro',
    faceEntrySummary: 'Sirve para verificar tu identidad y para confirmar acciones delicadas',
    faceHint: 'Si la borras, tu cuenta deja de estar verificada hasta que la registres otra vez.',
    voiceTitle: 'Voz',
    voiceEnrolled: 'Registrada el {day}',
    voiceEnrolledPlain: 'Registrada',
    voiceNone: 'Sin registrar. Es una señal adicional, nunca la única',
    voiceEntryTitle: 'Plantilla cifrada de tu voz',
    voiceEntrySummary: 'Es una señal más cuando confirmas una acción delicada',
    enroll: 'Registrar',
    enrollFace: 'Registrar tu rostro',
    enrollVoice: 'Registrar tu voz',
    erase: 'Borrar',
    eraseFaceNamed: 'Borrar la plantilla de tu rostro',
    eraseVoiceNamed: 'Borrar la plantilla de tu voz',
    eraseFaceTitle: 'Borrar tu rostro',
    eraseFaceLead:
      'Borramos la plantilla de inmediato y no se puede recuperar. Tu cuenta deja de estar verificada hasta que registres tu rostro otra vez.',
    eraseVoiceTitle: 'Borrar tu voz',
    eraseVoiceLead: 'Borramos la plantilla de inmediato y no se puede recuperar.',
    eraseNote: 'Te pedimos confirmar que eres tú antes de borrarla.',
    eraseFailed: 'No pudimos borrarla. Inténtalo de nuevo en un momento.',
    erasedFace: 'Borramos la plantilla de tu rostro.',
    erasedVoice: 'Borramos la plantilla de tu voz.',
  },
  zh: {
    group: '面容和声音',
    faceTitle: '面容',
    faceEnrolled: '已于 {day} 录入',
    faceEnrolledPlain: '已录入',
    faceNone: '未录入',
    faceEntryTitle: '你的面容加密模板',
    faceEntrySummary: '用于验证你的身份并确认敏感操作',
    faceHint: '如果删除它，你的账户将不再处于已验证状态，直到你重新录入。',
    voiceTitle: '声音',
    voiceEnrolled: '已于 {day} 录入',
    voiceEnrolledPlain: '已录入',
    voiceNone: '未录入。它只是一个辅助信号，绝不会单独使用',
    voiceEntryTitle: '你的声音加密模板',
    voiceEntrySummary: '确认敏感操作时多一个验证信号',
    enroll: '录入',
    enrollFace: '录入你的面容',
    enrollVoice: '录入你的声音',
    erase: '删除',
    eraseFaceNamed: '删除你的面容模板',
    eraseVoiceNamed: '删除你的声音模板',
    eraseFaceTitle: '删除你的面容',
    eraseFaceLead: '模板会立即删除且无法恢复。在你重新录入面容之前，你的账户将不再处于已验证状态。',
    eraseVoiceTitle: '删除你的声音',
    eraseVoiceLead: '模板会立即删除且无法恢复。',
    eraseNote: '删除前，我们会请你确认是本人操作。',
    eraseFailed: '无法删除，请稍后重试。',
    erasedFace: '已删除你的面容模板。',
    erasedVoice: '已删除你的声音模板。',
  },
});

/** The texts of a locale with the overrides of a host on top. An unknown locale falls back to its language, then to English. */
export function securityBiometricsCopyOf({ locale = 'en', copy = null } = {}) {
  const base = SECURITY_BIOMETRICS_COPY[languageOf(locale)] || SECURITY_BIOMETRICS_COPY.en;

  return merge(base, copy);
}
