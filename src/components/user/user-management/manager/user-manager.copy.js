/**
 * Copy of the user manager (`VeripassUserManager`) and the sections it opens, per locale. The host picks the language
 * through the `locale` prop (`en` by default); an unknown locale falls back to its two-letter base and then to English.
 */
export const USER_MANAGER_COPY = {
  en: {
    groups: {
      general: 'General',
      access: 'Access',
      trust: 'Trust',
      system: 'System',
    },
    sections: {
      overview: 'Overview',
      profile: 'Profile',
      identity: 'Identity',
      information: 'Information',
      'access-map': 'Access map',
      security: 'Security',
      biometrics: 'Biometrics',
      contracts: 'Contracts',
      'sensitive-information': 'Sensitive information',
      logs: 'Logs',
      metadata: 'Metadata',
      settings: 'Settings',
    },
    cards: {
      'access-map': {
        title: 'Access map',
        description:
          'Visual tree that explains what this user can do and why: organization, project, app, role and each permission.',
      },
      organizations: { title: 'Organizations', description: 'Organizations this user belongs to.' },
      devices: { title: 'Devices', description: 'Physical devices linked to this user.' },
      profile: { title: 'Profile', description: 'Name, contact details and how this user appears across the platform.' },
      identity: { title: 'Identity', description: 'Official identity documents and verification data.' },
      security: { title: 'Security', description: 'Password, sessions and account protection.' },
      biometrics: { title: 'Biometrics', description: 'Fingerprints and biometric records enrolled for this user.' },
      contracts: { title: 'Contracts', description: 'Agreements signed by or bound to this user.' },
      'sensitive-information': {
        title: 'Sensitive information',
        description: 'Protected personal data with restricted access.',
      },
      logs: { title: 'Logs', description: 'Recent activity and audit trail for this account.' },
    },
    hero: {
      unnamedUser: 'Unnamed User',
      officialProfile: 'Official user profile',
      userId: 'User ID',
      copied: 'Copied!',
      copy: 'Copy',
      accessUrl: 'Access URL',
      publicSlug: 'Public Slug',
      primaryEmail: 'Primary Email',
      primaryPhone: 'Primary Phone',
      notPublished: 'Not published yet',
      notProvided: 'Not provided',
    },
    overview: {
      title: 'What this user can access',
      description: 'Permissions, devices and organizations linked to this user. Each card opens its view.',
    },
    alerts: {
      success: {
        title: 'Success',
        description: 'Operation completed successfully, do you want to continue editing?',
        confirmButtonText: 'Yes, continue editing',
        cancelButtonText: 'No',
      },
      error: {
        title: 'Error',
        description: 'Something was wrong while executing action.',
        confirmButtonText: 'Exit',
        cancelButtonText: 'Try again',
      },
    },
    common: {
      editMode: 'Edit mode',
      close: 'Close',
      editUser: 'Edit user',
    },
    security: {
      password: 'Password',
      resetPassword: 'Reset password',
      securityQuestions: 'Security questions',
      failedLoginAttempts: 'Failed login attempts',
      accountLocked: 'Account locked',
      twoFactorEnabled: '2FA enabled',
      notConfigured: 'Not configured',
      yes: 'True',
      no: 'False',
    },
    biometrics: {
      idDocument: {
        title: 'ID Document',
        subtitle: 'Identification details',
        description: 'Review your ID document information to ensure it accurately reflects your current identification status.',
      },
      selfie: {
        title: 'Selfie',
        subtitle: 'Live and personal photo',
        description:
          "Check your uploaded selfie, which is used for visual identity verification purposes. Ensure it's clear and up-to-date.",
      },
      fingerprints: {
        title: 'Fingerprints',
        subtitle: 'Biometric data',
        description: 'View your fingerprint records. This biometric data is crucial for secure access and authentication.',
      },
      voice: {
        title: 'Voice liveness',
        subtitle: 'Voice verification',
        description:
          'Review your voice liveness data, which helps to confirm your identity during secure transactions or access.',
      },
      signature: {
        title: 'Digital signature',
        subtitle: 'Authentication signature',
        description:
          'View your digital signature, used for signing documents and verifying your identity in digital environments.',
      },
    },
  },
  es: {
    groups: {
      general: 'General',
      access: 'Acceso',
      trust: 'Confianza',
      system: 'Sistema',
    },
    sections: {
      overview: 'Resumen',
      profile: 'Perfil',
      identity: 'Identidad',
      information: 'Información',
      'access-map': 'Mapa de accesos',
      security: 'Seguridad',
      biometrics: 'Biometría',
      contracts: 'Contratos',
      'sensitive-information': 'Información sensible',
      logs: 'Registros',
      metadata: 'Metadatos',
      settings: 'Configuración',
    },
    cards: {
      'access-map': {
        title: 'Mapa de accesos',
        description:
          'Árbol visual que explica qué puede hacer este usuario y por qué: organización, proyecto, aplicación, rol y cada permiso.',
      },
      organizations: { title: 'Organizaciones', description: 'Organizaciones a las que pertenece este usuario.' },
      devices: { title: 'Dispositivos', description: 'Dispositivos físicos vinculados a este usuario.' },
      profile: {
        title: 'Perfil',
        description: 'Nombre, datos de contacto y cómo aparece este usuario en la plataforma.',
      },
      identity: { title: 'Identidad', description: 'Documentos oficiales de identidad y datos de verificación.' },
      security: { title: 'Seguridad', description: 'Contraseña, sesiones y protección de la cuenta.' },
      biometrics: { title: 'Biometría', description: 'Huellas y registros biométricos inscritos para este usuario.' },
      contracts: { title: 'Contratos', description: 'Acuerdos firmados por este usuario o vinculados a él.' },
      'sensitive-information': {
        title: 'Información sensible',
        description: 'Datos personales protegidos con acceso restringido.',
      },
      logs: { title: 'Registros', description: 'Actividad reciente y rastro de auditoría de esta cuenta.' },
    },
    hero: {
      unnamedUser: 'Usuario sin nombre',
      officialProfile: 'Perfil oficial del usuario',
      userId: 'ID de usuario',
      copied: '¡Copiado!',
      copy: 'Copiar',
      accessUrl: 'URL de acceso',
      publicSlug: 'Identificador público',
      primaryEmail: 'Correo principal',
      primaryPhone: 'Teléfono principal',
      notPublished: 'Aún no publicado',
      notProvided: 'Sin registrar',
    },
    overview: {
      title: 'A qué puede acceder este usuario',
      description: 'Permisos, dispositivos y organizaciones vinculados a este usuario. Cada tarjeta abre su vista.',
    },
    alerts: {
      success: {
        title: 'Listo',
        description: 'La operación se completó. ¿Quieres seguir editando?',
        confirmButtonText: 'Sí, seguir editando',
        cancelButtonText: 'No',
      },
      error: {
        title: 'Error',
        description: 'Algo salió mal al ejecutar la acción.',
        confirmButtonText: 'Salir',
        cancelButtonText: 'Intentar de nuevo',
      },
    },
    common: {
      editMode: 'Modo edición',
      close: 'Cerrar',
      editUser: 'Editar usuario',
    },
    security: {
      password: 'Contraseña',
      resetPassword: 'Restablecer contraseña',
      securityQuestions: 'Preguntas de seguridad',
      failedLoginAttempts: 'Intentos de inicio de sesión fallidos',
      accountLocked: 'Cuenta bloqueada',
      twoFactorEnabled: 'Verificación en dos pasos',
      notConfigured: 'Sin configurar',
      yes: 'Sí',
      no: 'No',
    },
    biometrics: {
      idDocument: {
        title: 'Documento de identidad',
        subtitle: 'Datos de identificación',
        description: 'Revisa la información de tu documento de identidad para confirmar que refleja tu identificación actual.',
      },
      selfie: {
        title: 'Selfi',
        subtitle: 'Foto personal en vivo',
        description:
          'Revisa la selfi que subiste, que se usa para verificar tu identidad. Asegúrate de que sea clara y reciente.',
      },
      fingerprints: {
        title: 'Huellas',
        subtitle: 'Datos biométricos',
        description: 'Consulta tus huellas registradas. Estos datos biométricos protegen tu acceso y tu autenticación.',
      },
      voice: {
        title: 'Prueba de vida por voz',
        subtitle: 'Verificación por voz',
        description:
          'Revisa tus datos de prueba de vida por voz, que ayudan a confirmar tu identidad en operaciones y accesos seguros.',
      },
      signature: {
        title: 'Firma digital',
        subtitle: 'Firma de autenticación',
        description:
          'Consulta tu firma digital, que se usa para firmar documentos y verificar tu identidad en entornos digitales.',
      },
    },
  },
};

export const userManagerCopyOf = (locale = 'en') =>
  USER_MANAGER_COPY[locale] || USER_MANAGER_COPY[String(locale || '').slice(0, 2)] || USER_MANAGER_COPY.en;

export const userManagerAlertConfigsOf = (copy) => ({
  success: {
    ...copy.alerts.success,
    typeIcon: 'success',
    cancelButtonClass: 'btn btn-white',
    showCancelButton: true,
    currentAction: 'updated',
  },
  error: {
    ...copy.alerts.error,
    typeIcon: 'error',
    cancelButtonClass: 'btn btn-white',
    showCancelButton: true,
    currentAction: 'updated',
  },
});
