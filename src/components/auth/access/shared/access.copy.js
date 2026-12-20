/**
 * Texts of the access screens, per locale. A host picks the language with the `locale` prop (`en`
 * by default) and replaces any text with `ui.copy`, which has the same shape. An unknown locale
 * falls back to its two-letter base and then to English. `{name}` marks are filled by `fill`.
 */
export const ACCESS_COPY = {
  en: {
    common: {
      email: 'Email',
      emailPlaceholder: 'name@company.com',
      password: 'Password',
      showPassword: 'Show the password',
      hidePassword: 'Hide the password',
      continue: 'Continue',
      verify: 'Verify',
      change: 'Change',
      or: 'or',
      loading: 'Loading',
      codeLabel: '6-digit code',
      digit: 'Digit {position}',
      resendIn: 'Did not arrive? You can ask for another in {time}',
      resend: 'Send another code',
      firstName: 'First name',
      lastName: 'Last name',
      signIn: 'Sign in',
      ruleMet: 'met',
      rulePending: 'not yet',
      useAnotherMethod: 'Use another method',
      useAnotherAccount: 'Sign in with another account',
      backToSignIn: 'Back to sign in',
    },
    signIn: {
      title: 'Sign in',
      identifyLead: 'Type your email to continue.',
      noAccount: 'No account yet?',
      createAccount: 'Create account',
      withPasskey: 'Sign in with a passkey',
      passkeyHint: 'Fingerprint, face or PIN of this device.',
      orPassword: 'or with your password',
      forgotPassword: 'Forgot your password?',
      submit: 'Sign in',
      sendCode: 'Send me a code by email',
      orContinueWith: 'or continue with',
      continueWith: 'Continue with {provider}',
      organizationProvider: 'Single sign-on',
      passwordOf: 'Sign in with the password of',
      veripass: 'Veripass',
      veripassPassword: 'Password of Veripass',
      directory: 'Directory of the organization',
      directoryPassword: 'Password of the directory',
      directoryUser: 'User of the directory',
      directoryHelp: 'The same you use to sign in to your work computer. Veripass does not keep it.',
      directoryForgot: 'If you forgot it, whoever manages the directory of {organization} changes it.',
      directoryOnly: '{organization} signs in with the password of its directory.',
      yourOrganization: 'your organization',
      retry: 'Try again',
    },
    code: {
      title: 'Check your email',
      lead: 'We sent a 6-digit code to {destination}. It expires in 10 minutes.',
    },
    second: {
      title: 'Two-step verification',
      authenticatorLead: 'Type the code of your authenticator app.',
      emailLead: 'Type the 6-digit code we sent to {destination}.',
      phoneLead: 'Type the 6-digit code we sent to {destination}.',
      passkeyLead: 'Confirm with the fingerprint, face or PIN of this device.',
      recoveryLead: 'Type one of the codes you saved when you turned on two-step verification. Each code works once.',
      passwordLead: 'Type your password to finish.',
      usePasskey: 'Confirm with a passkey',
      recoveryLabel: 'Recovery code',
      others: 'Other ways to verify',
      methods: {
        authenticator: { title: 'Authenticator app', hint: 'The 6-digit code of your app' },
        passkey: { title: 'Passkey', hint: 'Fingerprint, face or PIN of this device' },
        email_code: { title: 'Code by email', hint: 'We send it to {destination}' },
        phone_code: { title: 'Code by text message', hint: 'We send it to {destination}' },
        recovery_code: { title: 'Recovery code', hint: 'One of the codes you saved' },
        password: { title: 'Password', hint: 'The password of your account' },
        approval: { title: 'Approve in veripass.me', hint: 'We send a notice to your phone' },
      },
    },
    approval: {
      title: 'Approve on your phone',
      lead: 'Open veripass.me on your phone and tap this number.',
      numberLabel: 'Number {number}',
      waiting: 'Waiting for your answer. Expires in {time}',
      closedHint: 'We notify you in veripass.me even if you have it closed.',
      requesting: 'Sending the request',
      otherMethod: 'Use another method',
      deniedTitle: 'It was not approved',
      deniedLead: 'The sign-in was denied in veripass.me or another number was tapped.',
      deniedNotice: 'You did not get in. If it was you, ask for the approval again or use another method.',
      again: 'Ask for another approval',
      expiredTitle: 'The request expired',
      expiredLead: '2 minutes went by without an answer in veripass.me.',
      failed: 'We could not send the request. Try again or use another method.',
    },
    proveEmail: {
      title: 'Confirm this email is yours',
      lead: 'Your password is right. Before you get in, type the 6-digit code we sent to {destination}. It is asked only once.',
      submit: 'Confirm and sign in',
    },
    providerOnly: {
      notice: '{organization} signs in with its own identity provider.',
      noticeUnnamed: 'Your organization signs in with its own identity provider.',
      hint: 'We take you to the sign-in page of your organization.',
    },
    notRegistered: {
      title: 'Your account does not have access to {application} yet',
      lead: 'You signed in well with your Veripass account, but this application only takes the people its organization registers. Nothing changed in your account.',
      hint: 'Ask whoever administers {organization} to give you access to {application} with this email:',
      thisApplication: 'this application',
    },
    denied: {
      title: 'You cannot sign in from here',
      lead: 'Your email and your password are right, but the access rules of your organization do not allow this sign-in.',
      hint: 'It may be the network, the country, the time or the device. If you think it is a mistake, talk to whoever administers your organization.',
    },
    signUp: {
      title: 'Create your account',
      lead: 'One identity for all your organizations.',
      quickLead: 'Type your email and we will send you a code. You do not need a password.',
      quickSubmit: 'Continue',
      quickCodeTitle: 'Check your email',
      terms: 'I accept the {terms} and the {privacy}.',
      termsLink: 'Terms of service',
      privacyLink: 'Privacy policy',
      submit: 'Create account',
      haveAccount: 'Already have an account?',
      signIn: 'Sign in',
      ruleLength: '{count} characters or more',
      ruleHint: 'A long phrase protects better than loose symbols',
    },
    verifyEmail: {
      title: 'Confirm your email',
      lead: 'We sent a 6-digit code to {destination}. Your account is created when you type it. It expires in 10 minutes.',
      submit: 'Create my account',
      useAnotherEmail: 'Use another email',
    },
    recover: {
      title: 'Recover your access',
      lead: 'Type your email and we will send you a link to create a new password.',
      submit: 'Send the link',
      sent: 'If that email has an account, the link is on its way. It expires in 30 minutes and works once.',
      resendIn: 'Send again in {time}',
      resend: 'Send again',
    },
    newPassword: {
      title: 'Create a new password',
      label: 'New password',
      repeat: 'Repeat the password',
      ruleMatch: 'Both passwords match',
      submit: 'Save password',
      hint: 'Saving it closes your sessions on other devices.',
      doneTitle: 'Your password was changed',
      doneLead: 'Sign in with your new password.',
      invalidTitle: 'This link no longer works',
      invalidLead: 'It was already used or it expired. Ask for a new one.',
      askAgain: 'Ask for a new link',
      protecting: 'Protecting your account',
      protectedNotice: 'We closed your sessions on every device. Create a new password to finish.',
      protectFailedTitle: 'We could not protect your account yet',
    },
    unlock: {
      title: 'Session locked',
      lead: 'Confirm it is you to continue where you were.',
      withPasskey: 'Unlock with a passkey',
      submit: 'Unlock',
    },
    federatedReturn: {
      title: 'Finishing your sign-in',
      lead: 'We are checking the answer of your identity provider. It takes a few seconds.',
      failedTitle: 'We could not complete the sign-in',
      failedLead: 'Your identity provider did not confirm who you are or the request expired. No session was opened.',
      retry: 'Try again',
      otherWay: 'Sign in another way',
    },
    signedOut: {
      title: 'You signed out',
      lead: 'Your session was closed on this device.',
      submit: 'Sign in again',
    },
    errors: {
      emailRequired: 'Type your email.',
      emailInvalid: 'That does not look like an email.',
      passwordRequired: 'Type your password.',
      codeRequired: 'Type the 6 digits of the code.',
      recoveryRequired: 'Type a recovery code.',
      badCredential: 'The email or the password do not match.',
      badDirectoryCredential: 'The user or the password do not match the directory.',
      usernameRequired: 'Type your user of the directory.',
      directoryUnreachable:
        'We could not ask the directory of {organization}. Your password was not checked. Try again in a moment or sign in another way.',
      badCode: 'That code is not right or it expired.',
      tooManyAttempts: 'Too many attempts. You can try again in {time}.',
      tooManyAttemptsNoTime: 'Too many attempts. Wait a moment and try again.',
      unreachable: 'We could not reach the service. Check your connection and try again.',
      failed: 'Something went wrong on our side. Try again.',
      passkeyCancelled: 'The passkey was not confirmed. You can try again.',
      passkeyUnavailable: 'This device could not use a passkey here. Use another method.',
      providerFailed: 'We could not start the sign-in with that provider. Try again.',
      expired: 'This step expired. Start again.',
      passwordShort: 'Use {count} characters or more.',
      passwordWeak: 'That password is too easy to guess. Try a longer phrase.',
      passwordMismatch: 'The two passwords are not the same.',
      termsRequired: 'Accept the terms to create your account.',
      badProof: 'That is not right. Try again.',
      signUpFailed: 'We could not create the account. If you already have one, sign in.',
    },
  },
  es: {
    common: {
      email: 'Correo',
      emailPlaceholder: 'nombre@empresa.com',
      password: 'Contraseña',
      showPassword: 'Mostrar la contraseña',
      hidePassword: 'Ocultar la contraseña',
      continue: 'Continuar',
      verify: 'Verificar',
      change: 'Cambiar',
      or: 'o',
      loading: 'Cargando',
      codeLabel: 'Código de 6 dígitos',
      digit: 'Dígito {position}',
      resendIn: '¿No llegó? Puedes pedir otro en {time}',
      resend: 'Enviar otro código',
      firstName: 'Nombre',
      lastName: 'Apellido',
      signIn: 'Iniciar sesión',
      ruleMet: 'cumplida',
      rulePending: 'falta',
      useAnotherMethod: 'Usar otro método',
      useAnotherAccount: 'Entrar con otra cuenta',
      backToSignIn: 'Volver al inicio de sesión',
    },
    signIn: {
      title: 'Inicia sesión',
      identifyLead: 'Escribe tu correo para continuar.',
      noAccount: '¿No tienes cuenta?',
      createAccount: 'Crear cuenta',
      withPasskey: 'Entrar con passkey',
      passkeyHint: 'Huella, rostro o PIN de este dispositivo.',
      orPassword: 'o con tu contraseña',
      forgotPassword: '¿Olvidaste tu contraseña?',
      submit: 'Entrar',
      sendCode: 'Enviarme un código al correo',
      orContinueWith: 'o continúa con',
      continueWith: 'Continuar con {provider}',
      organizationProvider: 'Acceso de tu organización',
      passwordOf: 'Entrar con la contraseña de',
      veripass: 'Veripass',
      veripassPassword: 'Contraseña de Veripass',
      directory: 'Directorio de la organización',
      directoryPassword: 'Contraseña del directorio',
      directoryUser: 'Usuario del directorio',
      directoryHelp: 'La misma con la que entras a tu equipo de trabajo. Veripass no la guarda.',
      directoryForgot: 'Si la olvidaste, la cambia quien administra el directorio de {organization}.',
      directoryOnly: '{organization} inicia sesión con la contraseña de su directorio.',
      yourOrganization: 'tu organización',
      retry: 'Intentar de nuevo',
    },
    code: {
      title: 'Revisa tu correo',
      lead: 'Enviamos un código de 6 dígitos a {destination}. Vence en 10 minutos.',
    },
    second: {
      title: 'Verificación en dos pasos',
      authenticatorLead: 'Escribe el código de tu aplicación autenticadora.',
      emailLead: 'Escribe el código de 6 dígitos que enviamos a {destination}.',
      phoneLead: 'Escribe el código de 6 dígitos que enviamos a {destination}.',
      passkeyLead: 'Confirma con la huella, el rostro o el PIN de este dispositivo.',
      recoveryLead:
        'Escribe uno de los códigos que guardaste al activar la verificación en dos pasos. Cada código sirve una sola vez.',
      passwordLead: 'Escribe tu contraseña para terminar.',
      usePasskey: 'Confirmar con passkey',
      recoveryLabel: 'Código de recuperación',
      others: 'Otras formas de verificar',
      methods: {
        authenticator: { title: 'Aplicación autenticadora', hint: 'El código de 6 dígitos de tu aplicación' },
        passkey: { title: 'Passkey', hint: 'Huella, rostro o PIN de este dispositivo' },
        email_code: { title: 'Código por correo', hint: 'Lo enviamos a {destination}' },
        phone_code: { title: 'Código por mensaje de texto', hint: 'Lo enviamos a {destination}' },
        recovery_code: { title: 'Código de recuperación', hint: 'Uno de los códigos que guardaste' },
        password: { title: 'Contraseña', hint: 'La contraseña de tu cuenta' },
        approval: { title: 'Aprobar en veripass.me', hint: 'Te enviamos un aviso a tu celular' },
      },
    },
    approval: {
      title: 'Aprueba en tu celular',
      lead: 'Abre veripass.me en tu celular y toca este número.',
      numberLabel: 'Número {number}',
      waiting: 'Esperando tu respuesta. Vence en {time}',
      closedHint: 'Te avisamos en veripass.me aunque la tengas cerrada.',
      requesting: 'Enviando la solicitud',
      otherMethod: 'Usar otro método',
      deniedTitle: 'No se aprobó',
      deniedLead: 'El inicio de sesión se negó en veripass.me o se tocó otro número.',
      deniedNotice: 'No entraste. Si fuiste tú, vuelve a pedir la aprobación o usa otro método.',
      again: 'Pedir otra aprobación',
      expiredTitle: 'La solicitud venció',
      expiredLead: 'Pasaron 2 minutos sin respuesta en veripass.me.',
      failed: 'No pudimos enviar la solicitud. Inténtalo de nuevo o usa otro método.',
    },
    proveEmail: {
      title: 'Confirma que este correo es tuyo',
      lead: 'Tu contraseña es correcta. Antes de entrar, escribe el código de 6 dígitos que enviamos a {destination}. Solo se pide una vez.',
      submit: 'Confirmar y entrar',
    },
    providerOnly: {
      notice: '{organization} inicia sesión con su propio proveedor de identidad.',
      noticeUnnamed: 'Tu organización inicia sesión con su propio proveedor de identidad.',
      hint: 'Te llevamos a la página de acceso de tu organización.',
    },
    notRegistered: {
      title: 'Tu cuenta todavía no tiene acceso a {application}',
      lead: 'Entraste bien con tu cuenta de Veripass, pero esta aplicación solo recibe a las personas que su organización registra. No se cambió nada en tu cuenta.',
      hint: 'Pide a quien administra {organization} que te dé acceso a {application} con este correo:',
      thisApplication: 'esta aplicación',
    },
    denied: {
      title: 'No puedes entrar desde aquí',
      lead: 'Tu correo y tu contraseña son correctos, pero las reglas de acceso de tu organización no permiten este inicio de sesión.',
      hint: 'Puede deberse a la red, el país, el horario o el dispositivo. Si crees que es un error, habla con quien administra tu organización.',
    },
    signUp: {
      title: 'Crea tu cuenta',
      lead: 'Una sola identidad para todas tus organizaciones.',
      quickLead: 'Escribe tu correo y te enviamos un código. No necesitas contraseña.',
      quickSubmit: 'Continuar',
      quickCodeTitle: 'Revisa tu correo',
      terms: 'Acepto los {terms} y la {privacy}.',
      termsLink: 'Términos del servicio',
      privacyLink: 'Política de privacidad',
      submit: 'Crear cuenta',
      haveAccount: '¿Ya tienes cuenta?',
      signIn: 'Inicia sesión',
      ruleLength: '{count} caracteres o más',
      ruleHint: 'Una frase larga protege mejor que símbolos sueltos',
    },
    verifyEmail: {
      title: 'Confirma tu correo',
      lead: 'Enviamos un código de 6 dígitos a {destination}. Tu cuenta se crea cuando lo escribas. Vence en 10 minutos.',
      submit: 'Crear mi cuenta',
      useAnotherEmail: 'Usar otro correo',
    },
    recover: {
      title: 'Recupera tu acceso',
      lead: 'Escribe tu correo y te enviaremos un enlace para crear una contraseña nueva.',
      submit: 'Enviar el enlace',
      sent: 'Si ese correo tiene una cuenta, el enlace ya va en camino. Vence en 30 minutos y sirve una sola vez.',
      resendIn: 'Enviar de nuevo en {time}',
      resend: 'Enviar de nuevo',
    },
    newPassword: {
      title: 'Crea una contraseña nueva',
      label: 'Contraseña nueva',
      repeat: 'Repite la contraseña',
      ruleMatch: 'Las dos contraseñas coinciden',
      submit: 'Guardar contraseña',
      hint: 'Al guardarla se cierran tus sesiones en otros dispositivos.',
      doneTitle: 'Tu contraseña cambió',
      doneLead: 'Inicia sesión con tu contraseña nueva.',
      invalidTitle: 'Este enlace ya no sirve',
      invalidLead: 'Ya se usó o venció. Pide uno nuevo.',
      askAgain: 'Pedir un enlace nuevo',
      protecting: 'Protegiendo tu cuenta',
      protectedNotice: 'Cerramos tus sesiones en todos los dispositivos. Crea una contraseña nueva para terminar.',
      protectFailedTitle: 'Aún no pudimos proteger tu cuenta',
    },
    unlock: {
      title: 'Sesión bloqueada',
      lead: 'Confirma que eres tú para continuar donde ibas.',
      withPasskey: 'Desbloquear con passkey',
      submit: 'Desbloquear',
    },
    federatedReturn: {
      title: 'Terminando tu inicio de sesión',
      lead: 'Estamos comprobando la respuesta de tu proveedor de identidad. Toma unos segundos.',
      failedTitle: 'No pudimos completar el inicio de sesión',
      failedLead: 'Tu proveedor de identidad no confirmó quién eres o la solicitud venció. No se abrió ninguna sesión.',
      retry: 'Intentar de nuevo',
      otherWay: 'Entrar de otra forma',
    },
    signedOut: {
      title: 'Cerraste sesión',
      lead: 'Tu sesión quedó cerrada en este dispositivo.',
      submit: 'Iniciar sesión de nuevo',
    },
    errors: {
      emailRequired: 'Escribe tu correo.',
      emailInvalid: 'Eso no parece un correo.',
      passwordRequired: 'Escribe tu contraseña.',
      codeRequired: 'Escribe los 6 dígitos del código.',
      recoveryRequired: 'Escribe un código de recuperación.',
      badCredential: 'El correo o la contraseña no coinciden.',
      badDirectoryCredential: 'El usuario o la contraseña no coinciden con el directorio.',
      usernameRequired: 'Escribe tu usuario del directorio.',
      directoryUnreachable:
        'No pudimos consultar el directorio de {organization}. Tu contraseña no se comprobó. Intenta de nuevo en un momento o entra con otro método.',
      badCode: 'Ese código no es correcto o ya venció.',
      tooManyAttempts: 'Demasiados intentos. Podrás intentarlo de nuevo en {time}.',
      tooManyAttemptsNoTime: 'Demasiados intentos. Espera un momento e inténtalo de nuevo.',
      unreachable: 'No pudimos conectar con el servicio. Revisa tu conexión e inténtalo de nuevo.',
      failed: 'Algo falló de nuestro lado. Inténtalo de nuevo.',
      passkeyCancelled: 'La passkey no se confirmó. Puedes intentarlo de nuevo.',
      passkeyUnavailable: 'Este dispositivo no pudo usar una passkey aquí. Usa otro método.',
      providerFailed: 'No pudimos iniciar el acceso con ese proveedor. Inténtalo de nuevo.',
      expired: 'Este paso venció. Empieza de nuevo.',
      passwordShort: 'Usa {count} caracteres o más.',
      passwordWeak: 'Esa contraseña es muy fácil de adivinar. Prueba con una frase más larga.',
      passwordMismatch: 'Las dos contraseñas no son iguales.',
      termsRequired: 'Acepta los términos para crear tu cuenta.',
      badProof: 'Eso no es correcto. Inténtalo de nuevo.',
      signUpFailed: 'No pudimos crear la cuenta. Si ya tienes una, inicia sesión.',
    },
  },
};

const isPlainObject = (value) => Boolean(value) && typeof value === 'object' && !Array.isArray(value);

export function merge(base, overrides) {
  if (!isPlainObject(overrides)) {
    return base;
  }

  return Object.fromEntries(
    Object.entries(base).map(([key, value]) => {
      const override = overrides[key];

      if (isPlainObject(value)) {
        return [key, merge(value, override)];
      }

      return [key, typeof override === 'string' && override ? override : value];
    }),
  );
}

/** The texts of a locale with the host's replacements on top. Keys the SDK does not know are ignored. */
export function accessCopyOf({ locale = 'en', copy = null } = {}) {
  const base = ACCESS_COPY[locale] || ACCESS_COPY[String(locale || '').slice(0, 2)] || ACCESS_COPY.en;

  return merge(base, copy);
}

/* A name that ends in a full stop ("Acme S.A.S.") before the stop of the sentence. */
const DOUBLE_STOP = /(?<!\.)\.\.(?=[\s»)"'”’]|$)/g;

/* `{name|one|other}`: the words for one and for any other number, `#` standing for the number. */
const COUNT_MARK = /\{(\w+)\|([^|{}]*)\|([^{}]*)\}/g;

/**
 * Fills the `{name}` marks of a text. A mark with no value is left out. A count mark
 * `{items|the item|the # items}` picks its words by the number, so a sentence agrees with it.
 */
export function fill(text, values = {}) {
  return String(text || '')
    .replace(COUNT_MARK, (match, name, one, other) =>
      (Number(values[name]) === 1 ? one : other).replace(/#/g, `${values[name] ?? ''}`),
    )
    .replace(/\{(\w+)\}/g, (match, name) => (values[name] === undefined || values[name] === null ? '' : `${values[name]}`))
    .replace(DOUBLE_STOP, '.');
}
