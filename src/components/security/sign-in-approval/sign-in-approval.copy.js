import { merge } from '../../auth/access/shared/access.copy.js';

/** Texts of `VeripassSignInApprovalRequest` (veripass.me), per locale. `{name}` marks are filled by `fill`. */
export const SIGN_IN_APPROVAL_COPY = {
  en: {
    toast: 'Someone is trying to sign in with your account from {device}.',
    toastUnknown: 'Someone is trying to sign in with your account.',
    review: 'Review',
    title: 'Is it you signing in?',
    facts: { where: 'Where', from: 'From', into: 'Signing in to', when: 'When' },
    device: '{browser} on {system}',
    unknownDevice: 'Unknown device',
    justNow: 'A few seconds ago',
    tapNumber: 'Tap the number you see on the other screen.',
    numbers: 'Numbers',
    expiresIn: 'Expires in {time}',
    notMe: 'It is not me',
    notMeHint: 'If you are not signing in, tap «It is not me». Nobody gets in without your approval.',
    approve: 'Approve',
    approveHint: 'We will ask you to confirm it is you.',
    approveWith: {
      passkey: { label: 'Approve with passkey', hint: 'Confirm with your fingerprint, your face or the PIN of this phone.' },
      authenticator: {
        label: 'Approve with authenticator app',
        hint: 'Confirm with the 6-digit code of your authenticator app.',
      },
      email_code: { label: 'Approve with a code by email', hint: 'Confirm with the 6-digit code we send you by email.' },
      phone_code: {
        label: 'Approve with a code by text message',
        hint: 'Confirm with the 6-digit code we send you by text message.',
      },
      password: { label: 'Approve with password', hint: 'Confirm with the password of your account.' },
      directory: { label: 'Approve with the directory password', hint: 'Confirm with the password of your work computer.' },
    },
    approvedTitle: 'Approved',
    approvedText: '{device} is now signed in to {application}. You can close this notice.',
    showSessions: 'See my sessions',
    wrongTitle: 'That was not the number',
    wrongText: 'For your safety we cancelled this sign-in. If it was you, try again on the other screen.',
    reviewSecurity: 'Review my security',
    deniedTitle: 'Nobody got in',
    deniedText: 'You denied the sign-in from {device}, in {country}. If it was not you, someone knows your password.',
    deniedTextNoCountry: 'You denied the sign-in from {device}. If it was not you, someone knows your password.',
    changePassword: 'Change my password',
    expiredTitle: 'This request expired',
    expiredText: '2 minutes went by without an answer. If you are signing in, ask for another one on the other screen.',
    answeredTitle: 'It was already answered',
    answeredText: 'This request was answered in another tab or device.',
    failed: 'We could not send your answer. Nothing changed. Try again.',
    close: 'Close',
    dialog: 'Sign-in request',
  },
  es: {
    toast: 'Alguien intenta entrar con tu cuenta desde {device}.',
    toastUnknown: 'Alguien intenta entrar con tu cuenta.',
    review: 'Revisar',
    title: '¿Eres tú quien está entrando?',
    facts: { where: 'Dónde', from: 'Desde', into: 'Entrando a', when: 'Cuándo' },
    device: '{browser} en {system}',
    unknownDevice: 'Dispositivo desconocido',
    justNow: 'Hace unos segundos',
    tapNumber: 'Toca el número que ves en la otra pantalla.',
    numbers: 'Números',
    expiresIn: 'Vence en {time}',
    notMe: 'No soy yo',
    notMeHint: 'Si no estás entrando, toca «No soy yo». Nadie entra sin tu aprobación.',
    approve: 'Aprobar',
    approveHint: 'Te pediremos confirmar que eres tú.',
    approveWith: {
      passkey: { label: 'Aprobar con passkey', hint: 'Confirma con tu huella, tu rostro o el PIN de este celular.' },
      authenticator: {
        label: 'Aprobar con aplicación autenticadora',
        hint: 'Confirma con el código de 6 dígitos de tu aplicación autenticadora.',
      },
      email_code: {
        label: 'Aprobar con código por correo',
        hint: 'Confirma con el código de 6 dígitos que te enviamos por correo.',
      },
      phone_code: {
        label: 'Aprobar con código por mensaje de texto',
        hint: 'Confirma con el código de 6 dígitos que te enviamos por mensaje de texto.',
      },
      password: { label: 'Aprobar con contraseña', hint: 'Confirma con la contraseña de tu cuenta.' },
      directory: {
        label: 'Aprobar con contraseña del directorio',
        hint: 'Confirma con la contraseña de tu equipo de trabajo.',
      },
    },
    approvedTitle: 'Aprobado',
    approvedText: '{device} ya entró a {application}. Puedes cerrar este aviso.',
    showSessions: 'Ver mis sesiones',
    wrongTitle: 'Ese no era el número',
    wrongText: 'Por seguridad cancelamos este inicio de sesión. Si eras tú, vuelve a intentarlo en la otra pantalla.',
    reviewSecurity: 'Revisar mi seguridad',
    deniedTitle: 'Nadie entró',
    deniedText: 'Negaste el inicio de sesión desde {device}, en {country}. Si no fuiste tú, alguien conoce tu contraseña.',
    deniedTextNoCountry: 'Negaste el inicio de sesión desde {device}. Si no fuiste tú, alguien conoce tu contraseña.',
    changePassword: 'Cambiar mi contraseña',
    expiredTitle: 'Esta solicitud venció',
    expiredText: 'Pasaron 2 minutos sin respuesta. Si estás entrando, pide otra en la otra pantalla.',
    answeredTitle: 'Ya se respondió',
    answeredText: 'Esta solicitud ya se respondió en otra pestaña o dispositivo.',
    failed: 'No pudimos enviar tu respuesta. Nada cambió. Inténtalo de nuevo.',
    close: 'Cerrar',
    dialog: 'Solicitud de inicio de sesión',
  },
};

export function signInApprovalCopyOf({ locale = 'en', copy = null } = {}) {
  const base =
    SIGN_IN_APPROVAL_COPY[locale] || SIGN_IN_APPROVAL_COPY[String(locale || '').slice(0, 2)] || SIGN_IN_APPROVAL_COPY.en;

  return merge(base, copy);
}
