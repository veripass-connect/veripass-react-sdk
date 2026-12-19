# Passkeys in a screen

**Written: 2026-12-18** (Phase 7). The service side is in the backend, `docs/authentication/passkeys.md`.

The SDK uses no library for this. `src/utils/webauthn.js` turns the options the service sends into
what `navigator.credentials` takes, and the browser's answer into JSON.

## Sign in

```javascript
import { AuthStandardService, getPasskey, isPasskeySupported } from '@veripass/react-sdk';

const service = new AuthStandardService({ apiKey });
const started = await service.startPasskeyAuthentication();
const asked = await getPasskey(started.result.options);

if (asked.success) {
  const response = await service.signInWithPasskey({
    ceremony_id: started.result.ceremony_id,
    response: asked.response,
  });
}
```

## Register one (signed in, with a recent proof)

```javascript
import { PasskeyService, createPasskey } from '@veripass/react-sdk';

const service = new PasskeyService();
const started = await service.startRegistration();
const created = await createPasskey(started.result.options);

if (created.success) {
  await service.finishRegistration({ ceremony_id: started.result.ceremony_id, response: created.response, label });
}
```

`startRegistration` answers 401 with `transport.stepUp` when the last proof is older than five
minutes: ask for one with `SessionService.stepUp` and start again.

## What the helpers answer

`createPasskey` and `getPasskey` never throw. They answer `{ success, reason, response }`, with
`reason` one of `PASSKEY_ERRORS`:

| Reason | When | What a screen says |
|---|---|---|
| `unsupported` | The browser has no passkeys. Check first with `isPasskeySupported()` and do not draw the button | Offer another method |
| `cancelled` | The person closed the prompt, or it timed out | Nothing alarming: let them try again |
| `already_registered` | This device already holds a passkey of the account | Say it is already there |
| `wrong_site` | The page is not one of the addresses the service allows (`security.webauthn.origins`) | A configuration error: the host reports it |
| `failed` | Anything else | A generic error |

## Limits

- A passkey belongs to the domain of `security.webauthn.rpId` and its subdomains. A product on
  another domain cannot ask for it; `getAuthOptions` answers `methods.passkey: false` when the
  service has no passkeys configured, but it does not know the domain of the page that asks.
- Not tried with a real authenticator from this SDK. The tests use a stand-in for the browser.
