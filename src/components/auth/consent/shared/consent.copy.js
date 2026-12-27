import { languageOf } from '../../../../i18n/locale.js';
import { merge } from '../../access/shared/access.copy.js';

/**
 * Texts of the consent screen, per locale (`en`, `es`, `zh`). A host picks the language with the
 * `locale` prop (`en` by default) and replaces any text with `ui.copy`, which has the same shape.
 * `{name}` marks are filled by `fill`: `{application}` is the application that asks, `{host}` where the browser goes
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
      published:
        'This application is published by {publisher}. Veripass has not reviewed it. Allow it only if you trust that site.',
      publishedOnDevice:
        'This application says it is the one published by {publisher}, and it runs on your computer, where Veripass cannot check it. Allow it only if you just started this yourself.',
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
      published: 'Esta aplicación la publica {publisher}. Veripass no la ha revisado. Permítela solo si confías en ese sitio.',
      publishedOnDevice:
        'Esta aplicación dice ser la que publica {publisher} y corre en tu computador, donde Veripass no puede comprobarlo. Permítela solo si acabas de iniciar esto tú.',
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
  zh: {
    common: {
      change: '更改',
    },
    ask: {
      title: '{application} 想要使用你的账号',
      titleConnector: '{application} 想要连接到 {resource}',
      lead: '完成后你将返回 {host}。',
      unverified: 'Veripass 尚未核实此应用的发布者。只有在你信任 {host} 时才允许。',
      unverifiedNoHost: 'Veripass 尚未核实此应用的发布者。只有在你信任它时才允许。',
      published: '此应用由 {publisher} 发布。Veripass 尚未审核它。只有在你信任该网站时才允许。',
      publishedOnDevice:
        '此应用自称是 {publisher} 发布的应用，并在你的电脑上运行，Veripass 无法核实。只有在你刚刚自己发起此操作时才允许。',
      organization: '组织',
      noOrganization: '没有这个名称的组织',
      list: '它将能够',
      onResource: '{permission}（{resource}）',
      allow: '允许',
      cancel: '取消',
      smallPrint: '它只会获得你在该组织中拥有的权限。你可以随时在“安全”中断开连接。',
      personalSmallPrint: '它只会获得列出的、与你有关的信息。你可以随时在“安全”中断开连接。',
      connectorSmallPrint: '它只会获得你本人有权执行的操作。每次查询都会记入审计日志。',
    },
    scopes: {
      openid: '知道你在 Veripass 中的身份',
      profile: '查看你的姓名和头像',
      email: '查看你的电子邮箱',
      profile_email: '查看你的姓名和电子邮箱',
      offline_access: '保留访问权限，直到你撤销',
    },
    nothing: {
      title: '{application} 无法在 {organization} 中使用你的账号',
      lead: '你在该组织中的角色不具备它请求的任何权限。',
      hint: '请选择其他组织，或向该组织的管理员申请权限。',
    },
    loading: {
      title: '请稍候',
      lead: 'Veripass 正在读取应用的请求。',
      label: '正在读取请求',
    },
    returning: {
      title: '正在返回 {application}',
      lead: '它现在可以在 {organization} 中使用你的账号了。如果没有自动返回，你可以关闭此窗口。',
      personalLead: '它现在可以使用你的账号了。如果没有自动返回，你可以关闭此窗口。',
      label: '正在返回',
    },
    cancelled: {
      title: '你没有允许访问',
      lead: '{application} 没有从你的账号获得任何信息。你可以关闭此窗口。',
    },
    failed: {
      title: '无法继续',
      lead: 'Veripass 无法读取应用的请求。请返回应用并重新开始。',
    },
    problems: {
      credentials: '该邮箱和密码与任何账号都不匹配。',
      limited: '尝试次数过多。请稍后再试。',
      locked: '多次尝试失败后，此账号已暂时停用。请稍后再试。',
      second_step: '验证码无效。请检查后重试。',
      code_not_sent: '无法发送验证码。请稍后重试。',
      passkey_only: '此账号的第二步只能使用通行密钥完成，而此页面目前还无法请求通行密钥。请添加身份验证器应用或使用恢复码。',
      no_organization: '你的账号不属于任何可以使用此应用的组织。',
      nothing_to_give: '在该组织中，你无权执行此应用请求的任何操作。',
      second_step_owed: '该组织要求登录时完成第二步验证。请退出后重新登录。',
      expired: '此次登录已过期，或在其他浏览器中打开。请返回应用并重新开始。',
      unavailable: '我们这边出了点问题。请稍后重试。',
      request: '应用发送的请求无法被 Veripass 接受。',
      refused: '该组织的一条访问规则不允许此次登录。请选择其他组织，或联系该组织的管理员。',
    },
  },
};

/** The texts of a locale with the host's replacements on top. Keys the SDK does not know are ignored. */
export function consentCopyOf({ locale = 'en', copy = null } = {}) {
  return merge(CONSENT_COPY[languageOf(locale)], copy);
}
