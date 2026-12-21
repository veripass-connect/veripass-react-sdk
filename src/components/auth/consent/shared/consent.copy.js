import { merge } from '../../access/shared/access.copy.js';

/**
 * Texts of the consent screen, per locale. A host picks the language with the `locale` prop (`en`
 * by default) and replaces any text with `ui.copy`, which has the same shape. `{name}` marks are
 * filled by `fill`: `{application}` is the application that asks, `{host}` where the browser goes
 * back to, `{organization}` the organization chosen. The sentences of `scopes` and `problems` are
 * the ones of the page the service draws (`interaction-copy.js`), by the same names.
 */
export const CONSENT_COPY = {
  en: {
    common: {
      change: 'Change',
    },
    ask: {
      title: '{application} wants to use your account',
      titleConnector: '{application} wants to connect to {resource}',
      lead: 'When you finish you go back to {host}.',
      unverified: 'Veripass has not verified who publishes this application. Allow it only if you trust {host}.',
      unverifiedNoHost: 'Veripass has not verified who publishes this application. Allow it only if you trust it.',
      organization: 'Organization',
      noOrganization: 'No organization with that name',
      list: 'What it will be able to do',
      onResource: '{permission} in {resource}',
      allow: 'Allow',
      cancel: 'Cancel',
      smallPrint:
        'It only receives permissions that you hold in that organization. You can disconnect it whenever you want from Security.',
      personalSmallPrint: 'It receives only what is listed, about you. You can disconnect it whenever you want from Security.',
      connectorSmallPrint: 'It receives only what you may do yourself. Every query is kept in the audit log.',
    },
    scopes: {
      openid: 'Know who you are in Veripass',
      profile: 'See your name and picture',
      email: 'See your email address',
      profile_email: 'See your name and your email',
      offline_access: 'Keep its access until you take it away',
    },
    nothing: {
      title: '{application} cannot use your account in {organization}',
      lead: 'Your role in that organization has none of the permissions it asks for.',
      hint: 'Choose another organization or ask whoever administers it for the permission.',
    },
    loading: {
      title: 'One moment',
      lead: 'Veripass is reading what the application asks for.',
      label: 'Reading the request',
    },
    returning: {
      title: 'Going back to {application}',
      lead: 'It can now use your account in {organization}. You can close this window if it does not go back by itself.',
      personalLead: 'It can now use your account. You can close this window if it does not go back by itself.',
      label: 'Going back',
    },
    cancelled: {
      title: 'You did not allow the access',
      lead: '{application} received nothing from your account. You can close this window.',
    },
    failed: {
      title: 'This could not go on',
      lead: 'Veripass could not read what the application asks for. Go back to the application and start again.',
    },
    problems: {
      credentials: 'That email and password do not match an account.',
      limited: 'Too many attempts. Try again in a while.',
      locked: 'This account is paused for a moment after several failed attempts. Try again later.',
      second_step: 'That code is not valid. Check it and try again.',
      code_not_sent: 'The code could not be sent. Try again in a moment.',
      passkey_only:
        'This account proves the second step only with a passkey, which this page cannot ask for yet. Add an authenticator app or use a recovery code.',
      no_organization: 'Your account is not a member of an organization that can use this application.',
      nothing_to_give: 'In that organization you may not do any of what this application asks for.',
      second_step_owed: 'That organization asks for a second step when signing in. Sign out and sign in again.',
      expired: 'This sign-in expired or was opened in another browser. Go back to the application and start again.',
      unavailable: 'Something failed on our side. Try again in a moment.',
      request: 'The application sent a request Veripass could not accept.',
      refused:
        'An access rule of that organization does not let this sign-in in. Choose another organization or ask whoever administers it.',
    },
  },
  es: {
    common: {
      change: 'Cambiar',
    },
    ask: {
      title: '{application} quiere usar tu cuenta',
      titleConnector: '{application} quiere conectarse a {resource}',
      lead: 'Al terminar vuelves a {host}.',
      unverified: 'Veripass no ha verificado quién publica esta aplicación. Permítela solo si confías en {host}.',
      unverifiedNoHost: 'Veripass no ha verificado quién publica esta aplicación. Permítela solo si confías en ella.',
      organization: 'Organización',
      noOrganization: 'Ninguna organización con ese nombre',
      list: 'Lo que podrá hacer',
      onResource: '{permission} en {resource}',
      allow: 'Permitir',
      cancel: 'Cancelar',
      smallPrint: 'Solo recibe permisos que tú tienes en esa organización. La desconectas cuando quieras desde Seguridad.',
      personalSmallPrint: 'Solo recibe lo que aparece en la lista, sobre ti. La desconectas cuando quieras desde Seguridad.',
      connectorSmallPrint: 'Solo recibe lo que tú puedes hacer. Cada consulta queda en la bitácora.',
    },
    scopes: {
      openid: 'Saber quién eres en Veripass',
      profile: 'Ver tu nombre y tu foto',
      email: 'Ver tu correo',
      profile_email: 'Ver tu nombre y tu correo',
      offline_access: 'Conservar el acceso hasta que se lo quites',
    },
    nothing: {
      title: '{application} no puede usar tu cuenta en {organization}',
      lead: 'Tu rol en esa organización no tiene ninguno de los permisos que pide.',
      hint: 'Elige otra organización o pide el permiso a quien la administra.',
    },
    loading: {
      title: 'Un momento',
      lead: 'Veripass está leyendo lo que pide la aplicación.',
      label: 'Leyendo la solicitud',
    },
    returning: {
      title: 'Volviendo a {application}',
      lead: 'Ya puede usar tu cuenta en {organization}. Puedes cerrar esta ventana si no vuelve sola.',
      personalLead: 'Ya puede usar tu cuenta. Puedes cerrar esta ventana si no vuelve sola.',
      label: 'Volviendo',
    },
    cancelled: {
      title: 'No permitiste el acceso',
      lead: '{application} no recibió nada de tu cuenta. Puedes cerrar esta ventana.',
    },
    failed: {
      title: 'No se pudo continuar',
      lead: 'Veripass no pudo leer lo que pide la aplicación. Vuelve a la aplicación y empieza de nuevo.',
    },
    problems: {
      credentials: 'Ese correo y esa contraseña no corresponden a una cuenta.',
      limited: 'Demasiados intentos. Vuelve a intentarlo en un rato.',
      locked: 'La cuenta está en pausa por un momento tras varios intentos fallidos. Vuelve a intentarlo más tarde.',
      second_step: 'Ese código no es válido. Revísalo e inténtalo de nuevo.',
      code_not_sent: 'No se pudo enviar el código. Inténtalo de nuevo en un momento.',
      passkey_only:
        'Esta cuenta confirma el segundo paso solo con una passkey, que esta página todavía no puede pedir. Agrega una app autenticadora o usa un código de recuperación.',
      no_organization: 'Tu cuenta no es miembro de una organización que pueda usar esta aplicación.',
      nothing_to_give: 'En esa organización no puedes hacer nada de lo que pide esta aplicación.',
      second_step_owed: 'Esa organización pide un segundo paso al iniciar sesión. Cierra la sesión y vuelve a entrar.',
      expired: 'Este inicio de sesión venció o se abrió en otro navegador. Vuelve a la aplicación y empieza de nuevo.',
      unavailable: 'Algo falló de nuestro lado. Inténtalo de nuevo en un momento.',
      request: 'La aplicación envió una solicitud que Veripass no pudo aceptar.',
      refused:
        'Una regla de acceso de esa organización no deja pasar este inicio de sesión. Elige otra organización o pregunta a quien la administra.',
    },
  },
};

/** The texts of a locale with the host's replacements on top. Keys the SDK does not know are ignored. */
export function consentCopyOf({ locale = 'en', copy = null } = {}) {
  const base = CONSENT_COPY[locale] || CONSENT_COPY[String(locale || '').slice(0, 2)] || CONSENT_COPY.en;

  return merge(base, copy);
}
