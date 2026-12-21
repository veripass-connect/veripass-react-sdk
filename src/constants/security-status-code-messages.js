export const SECURITY_STATUS_CODE_MESSAGES = {
  461: 'The data provided does not match any registered application',
  462: 'The email or the password is not right.',
  463: 'The user is not registered in this application, needs to register',
  464: 'The email or the password is not right.',
  465: 'API key is missing or invalid',
  466: 'You do not belong to an organization yet. Create one or join one to continue.',
  467: 'You are not registered in this application yet — register to continue.',
  468: 'One more step: confirm it is you.',
  469: 'That code or proof is not right.',
  470: 'The rules of your organization do not allow this sign-in.',
  471: 'Confirm that your email address is yours to sign in.',
  429: 'Too many attempts. Wait a moment and try again.',
  502: 'The authentication provider could not complete the request.',
  551: 'The provided user is already registered',
  401: 'Error authenticating',
};

/**
 * Reason name -> status code. Mirrors the `name` field of the backend security status catalog,
 * so a redirect that carries `reason=<name>` (the federated callback cannot carry an HTTP status)
 * resolves to the same message a direct JSON response would produce.
 */
export const SECURITY_REASON_CODES = {
  ok: 200,
  no_api_key: 465,
  no_user: 461,
  bad_credential: 464,
  token_error: 401,
  needs_organization_join: 466,
  needs_app_registration: 467,
  needs_second_factor: 468,
  bad_second_factor: 469,
  access_rule_denied: 470,
  needs_email_proof: 471,
  too_many_attempts: 429,
  user_already_registered: 551,
  provider_error: 502,
};

/**
 * Backend authorization decisions (mirrors the AuthorizationDecision types). Hosts branch on
 * these to route: enter / onboarding manager / app registration / re-authenticate.
 */
export const AUTH_DECISIONS = {
  ALLOW: 'allow',
  NEEDS_ORGANIZATION_JOIN: 'needs_organization_join',
  NEEDS_APP_REGISTRATION: 'needs_app_registration',
  NEEDS_SECOND_FACTOR: 'needs_second_factor',
  DENY: 'deny',
};
