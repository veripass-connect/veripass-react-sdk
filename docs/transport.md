# Transport: how a request reaches Veripass

**Written: 2026-12-18** (Phase 7).

## Configuration

```javascript
import { configureVeripass } from '@veripass/react-sdk';

configureVeripass({
  baseUrl: import.meta.env.VITE_APP_SERVICE_VERIPASS_URL,
  apiKey: import.meta.env.VITE_APP_VERIPASS_API_KEY, // the publishable key of the product
  authContract: 'v2',
  tokenContract: 2,
  rememberDevice: true,
});
```

| Key | Default | What it changes |
|---|---|---|
| `baseUrl`, `apiKey`, `environment` | none | Where the service is and which product calls. A service instance may override them |
| `authContract` | not set | `'v2'`: sends `x-veripass-auth-contract: v2`, and every call carries the person (see below) |
| `tokenContract` | not set | `2`: sends `x-veripass-token-contract: 2`. Sign-ins answer a short access token and a refresh token |
| `rememberDevice` | not set | `true`: sends `x-veripass-device`, `new` the first time and the token of this browser afterwards |
| `protectedSession` | not set | `true`: the session leaves `localStorage` and is bound to a key of this browser. Implies `tokenContract: 2`. See [session.md](session.md) |
| `locale` | not set | `'es'` or `'en'`: sends `x-veripass-locale`, so codes and notices by email come in the language of the screens. Without it the service reads `Accept-Language` |

With none of these set, the SDK sends exactly the requests it sent before. Each can also be set
on one service (`new XService({ settings: { authContract: 'v2' } })`) or one call.

## What changes under the auth contract v2

| | Without | With `authContract: 'v2'` |
|---|---|---|
| Sign-in that needs to join an organization or register in a product | 466 / 467 (463 for old clients) | 200 with `result.authorization = { decision, reason, next }`, `token: null` and a `ticket` |
| Who a call acts for | Only the methods written with `session: true` carry the session | Every call carries the session, unless the call says `session: false` |
| A person without a session yet | Nothing | Their one-use ticket travels in `x-veripass-ticket` |

The service decides by route who may call. Under v2 the SDK stops guessing which methods need the
person and always says who is in front of the screen.

**A host needs v2 once the service enforces its routes.** Without it most reads arrive without the
person and are refused 401: the client portal showed an empty dashboard until it configured
`authContract: 'v2'` with its `apiKey`. A method that takes `{ session }` and is called without it
follows the contract; `organization-management` and `organization-application` used to default to
`session: false` and no longer do.

## The access ticket

A sign-in that cannot open a session yet (the person must join an organization or register in the
product) answers a ticket: one use, ten minutes. Each request that spends it gets the next one in
the response header `x-veripass-ticket`.

The SDK does this alone: `BaseApi` keeps the ticket from the body or the header of any answer and
sends it on the next call that carries the person. A screen never reads or writes it. It is
cleared when a session starts (`useAuth().login` with a token) and at sign-out.

The ticket of a second step (`second_factor.ticket`, beside `result`) is another thing: the screen passes it
in the body of `signInSecondFactor`. The transport does not keep it.

## What the SDK keeps in the browser

| What | Where | Why there |
|---|---|---|
| The session (`veripass::auth::user-data`) | `localStorage` | As before, token included, unless the host sets `protectedSession`: then the person without any token, and the tokens as [session.md](session.md) says |
| The sign-in connection (`veripass::auth::connection`) | `localStorage` | Base address, product key and environment of the last sign-in. No secret |
| Access ticket (`veripass::auth::ticket`) | `sessionStorage` | It must survive the reload between the sign-in and the onboarding screen, and die with the tab |
| Refresh token (`veripass::auth::refresh`) | `sessionStorage` | Never `localStorage`. Kept only when a sign-in answers one |
| Device token (`veripass::auth::device`) | `localStorage` | It says "this browser was seen before" and opens nothing by itself. It outlives the tab and the sign-out |

Every one falls back to memory when the storage is missing or refuses.

## Failures

Every service method answers the envelope of the service, also when the request fails:

```javascript
const response = await new AuthStandardService({ apiKey }).signInStandard({ email, password });

if (!response.success) {
  response.status;                       // 461, 464, 468, 469, 470, 429...
  response.message;
  response.result;                       // null on most refusals
  response.second_factor;                // for 468 and 471: { ticket, methods }
  response.authorization;                // the decision of the service: { decision, reason, next }
  response.transport?.retryAfterSeconds; // for 429: how long to wait, from Retry-After
  response.transport?.stepUp;            // for 401 on a sensitive action: { maxAgeSeconds }
  response.isTimeout;                    // the request took too long
  response.isNetworkError;               // the service could not be reached
}
```

Before 2026-12-18 `getByParameters`, `update`, `delete` and `get` answered `undefined` on any
failure. They now answer the same envelope as the rest.

Status codes and their texts are in `SECURITY_REASON_CODES` and `SECURITY_STATUS_CODE_MESSAGES`.

| Status | Meaning | What a screen does |
|---|---|---|
| 461, 464 | Wrong credential. The same answer whether or not the account exists | An inline error under the field |
| 468 | A second step is needed | Show the methods of `second_factor.methods` |
| 471 | The account never proved its address | The same screen as a second step, with a code by email: `sendSecondFactorCode({ ticket, method: 'email_code' })`, then `signInSecondFactor({ ticket, method: 'email_code', challenge_id, code })`. `authorization.next.action` is `email_proof` |
| 469 | Wrong code or proof of the second step | An inline error; the ticket is still good |
| 470 | A rule of the organization refuses this sign-in | Say so. No retry |
| 429 | Too many attempts | Disable the action for `transport.retryAfterSeconds` |
| 401 with `transport.stepUp` | The action asks to prove it again | Ask for a proof with `SessionService.stepUp`, then repeat the call |
| 409 on `TokenService.refresh` | Another tab renewed first | Use the pair the other tab stored |

`Retry-After` reaches a browser on another origin only with the Link Loom SDK release after 7.4.0
on the service (backend KI-78). Before it, `retryAfterSeconds` is `null` and a screen shows the
message without a countdown.

## Sign-in, by method

| Method | Calls |
|---|---|
| What to draw | `AuthFederatedService.getAuthOptions({ queryselector: 'slug' \| 'email-domain' \| 'organization', search })` answers `providers`, `methods: { password, email_code, passkey }` and `is_external_only`. It describes the organization, never a person. Since 2026-12-18 the backend also answers `directories` and `methods.directory_password` (LDAP connectors, whose password goes in `signInStandard` with `provider_id`). **The access screens do not read them yet**: how a person chooses between the password of Veripass and the one of a directory is a design decision that is still open. A SAML connector needs nothing new: it arrives in `providers` and its button works like any other |
| Sign up | `signUpStandard({ email, password })` answers `verification.challenge_id`; `verifySignUp({ email, challenge_id, code, password })` opens the account. The screen keeps the password in memory between the two and never stores it |
| Password | `AuthStandardService.signInStandard({ email, password })` |
| Code by e-mail | `sendSignInCode({ email })` answers a `challenge_id`; `signInWithCode({ email, challenge_id, code })` |
| Passkey | `startPasskeyAuthentication()`, `getPasskey(options)`, `signInWithPasskey({ ceremony_id, response })`. See [passkeys.md](passkeys.md) |
| Provider of the organization | `AuthFederatedService.authorize({ provider_id, redirect_after_login })` answers `redirect_url`; on the way back `exchange({ code })` |
| Second step (after 468) | `sendSecondFactorCode({ ticket, method, factor_id })` for a sent code; `signInSecondFactor({ ticket, method, ...proof })` |
| Sign out | `useAuth().logout()`: closes the session on the service (`DELETE /security/session`) and clears the browser |

Which methods a person has is known only after the first proof, in the 468. No route tells it from
an e-mail address: that would let anybody learn who has an account.

## Services that mirror the backend

| Class | Backend module | Methods |
|---|---|---|
| `AuthStandardService` | `security/auth-standard` | `signUpStandard`, `verifySignUp`, `signInStandard`, `sendSignInCode`, `signInWithCode`, `startPasskeyAuthentication`, `signInWithPasskey`, `sendSecondFactorCode`, `signInSecondFactor`, `switchContext`, `registerApp`, `joinOrganization`, `emailRecoverPassword`, `newPassword`, `logout` |
| `AuthFederatedService` | `security/auth-federated` | `getAuthOptions`, `authorize`, `exchange` |
| `SessionService` | `security/session` | `get` (`mine`, `current`), `close`, `sendStepUpCode`, `stepUp` |
| `TokenService` | `security/token` | `refresh` |
| `FactorService` | `security/factor` | `get` (`mine`, `catalogs`), `create`, `confirm`, `remove` |
| `PasskeyService` | `security/passkey` | `get`, `startRegistration`, `finishRegistration`, `remove` |
| `RecoveryCodeService` | `security/recovery-code` | `get`, `create` |
| `KnownDeviceService` | `security/known-device` | `get`, `remove` |
| `PersonalApiKeyService` | `security/personal-api-key` | `get` (`mine`, `id`), `create`, `remove` |
| `OrganizationPolicyService` | `security/organization-policy` | `get` (`organization-id`, `catalogs`), `update` |
| `IdentityBiometricService` | `identity/identity-biometric` | `get` (`mine`, `challenge`, `catalogs`), `startEnrolment`, `startChallenge`, `completeFace`, `completeVoice`, `remove` |
| `IdentityPersonVerificationService` | `identity/identity-person-verification` | `get` (`mine`, `country-packs`, `catalogs`), `update`, `readDocument`, `submit` |

`AuthEntraService` is kept for the hosts that use it; its routes delegate to the federated ones.

## An answer that is not a fault

`getByParameters` logs a failed request to the console. A caller that expects a status says so,
and nothing is logged:

```javascript
// An organization or a domain without providers of its own answers 404: the default methods apply.
service.getByParameters({ queryselector: 'email-domain', search }, { expectedStatuses: [404] });
```

`AuthFederatedService.getAuthOptions` does it for 404. The answer is the same envelope either way.

## Tests

`node --test tests/`: `transport-headers.test.js`, `transport-store.test.js`, `webauthn.test.js`.
They cover the pure functions. `BaseApi` itself, the services and `AuthProvider` have no test yet:
they import without the `.js` extension and need a browser. The laboratory of the client portal
exercises them by hand (`reversebytes.veripass.client.webapp/docs/lab.md`); nothing automatic does.

## Not built, and decisions that are open

- **Where the session lives.** Decided on 2026-12-18: out of `localStorage`, with
  `protectedSession` ([session.md](session.md)). A host that only sets `tokenContract: 2` still
  gets the refresh token in `sessionStorage` and no renewal: use `protectedSession` instead.
  Hosts reach the session through the SDK; the few readers of their own are listed in
  [session.md](session.md) and change before that product turns it on.
- **Tried against a running service from a browser on 2026-12-18**, in the laboratory of the
  client portal: the headers of the contract v2, the session on every call, the 401 that asks to
  confirm a sensitive change, 468 and the second step. Not tried: the access ticket of a person
  without a session (466 / 467), 429 with `Retry-After`, the renewal of a session, `protectedSession`.
- **Sign-out does not wait for the service.** If the request does not arrive, the session stays
  open on the service until it expires; the person can close it from another device.
