# The session in the browser

**Written: 2026-12-18** (Phase 7). Published. The portal of organizations uses it; no other product
does, because their backends do not accept the proof yet.

## Why

By default the SDK keeps the session in `localStorage` (`veripass::auth::user-data`), token
included. Anything that can read the storage of the page has the session: a script injected into
the page, a browser extension, a person at the computer, a copy of the profile folder. The token
works from any machine until it expires. In development sessions were handed over by copying that
value, which is the same thing an attacker does.

## What `protectedSession` changes

```javascript
configureVeripass({
  baseUrl: import.meta.env.VITE_APP_SERVICE_VERIPASS_URL,
  apiKey: import.meta.env.VITE_APP_VERIPASS_API_KEY,
  authContract: 'v2',
  protectedSession: true,
});
```

| What                                          | Without it                                            | With it                                                                                                              |
| --------------------------------------------- | ----------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Access token                                  | In `localStorage`, good for 24 hours                  | In memory only, good for 15 minutes, renewed by the SDK                                                              |
| `veripass::auth::user-data` in `localStorage` | The person and the token                              | The person, their memberships and the decision. No token. `has_session: true` when a session is open                 |
| Refresh token                                 | None (or in `sessionStorage` with `tokenContract: 2`) | In IndexedDB (`veripass-session`), one per browser profile and origin                                                |
| Key of the browser                            | None                                                  | A P-256 key pair made by WebCrypto as not extractable, in IndexedDB. Scripts can ask it to sign; nothing can read it |
| Sign-in and renewal                           | Plain                                                 | Carry a `DPoP` proof signed with that key. The service binds the session to the key and renews only with it          |
| A reload                                      | The token is read from storage                        | One renewal brings a new access token before the children render                                                     |
| A second tab                                  | Reads the same token                                  | Renews for itself with the same key; renewals are one at a time across tabs (Web Locks)                              |
| Signing out                                   | Clears the storage                                    | Also forgets the refresh token and the key: the next session gets a new key                                          |

It implies the token contract 2. It does not change which requests carry the person: that is
still `authContract`.

What it stops: taking a session out of the browser. A refresh token copied anywhere else renews
nothing, because the service asks for a signature of a key that never left the browser, made for
that very token.

What it does not stop:

- A script running inside the page while it is open can still act as the person from there. That
  is what a Content-Security-Policy and escaping are for.
- The access token is still a bearer for its 15 minutes: copied out of a running page it works
  elsewhere until it ends. Closing that needs a proof on every request, on Veripass and on every
  product that receives the token (backend `05-known-issues.md`, KI-79).

## What a host must change before turning it on

1. **Check that nothing reads the token from `localStorage`.** With the setting on there is none
   there. A host that reaches the session only through the SDK (`useAuth()`: `user`, `login`,
   `logout`, `getToken`) changes nothing in this step: that is how the hosts are written, and the
   facade answers the token from memory. An inventory of 2026-12-18 across the products found
   these readers of their own, which are the only code to change:

   | Product                                        | File                                                         | What it does                                                                                                                                             |
   | ---------------------------------------------- | ------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
   | veripass.me                                    | `src/utils/session.util.js`                                  | Done on 2026-12-21: reads through `readVeripassSessionPerson`, `hasVeripassSession` and `readVeripassSessionToken`, and signs out with `signOutVeripass` |
   | Link Loom Cloud admin                          | `src/services/platform-infrastructure/credential.service.js` | Reads the stored session for its headers                                                                                                                 |
   | Mi Campus client                               | `src/hooks/useSessionUser.hook.js`                           | Reads the stored person                                                                                                                                  |
   | ÊTRUNE ID admin                                | `src/services/base/backend-access-token.js`                  | Reads the stored token                                                                                                                                   |
   | Sommatic client                                | `KnowledgeResourceAppSurface.component.jsx`                  | Reads nothing: it listens to the `storage` event of the key to notice a sign-out in another tab. Still fires, since the person stays under that key      |
   | Tools (StoneOS QA harness, the video recorder) |                                                              | Put or read a session to drive a browser; they sign in with a seeded identity instead                                                                    |

   Where a host does need the token outside the facade:

   | Where the host needs the token                               | Read it from                                                                                                                                                                        |
   | ------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
   | A React component                                            | `useAuth().user.token`                                                                                                                                                              |
   | A function called from one                                   | `useAuth().getToken().token`                                                                                                                                                        |
   | Code outside React (an axios instance of the host, a socket) | `readVeripassAccessToken()`, and `onVeripassAccessToken(listener)` to hear it change                                                                                                |
   | A page outside `AuthProvider` (a public page)                | `readVeripassSessionToken()`: the token in memory under a protected session, the stored one otherwise. None on a fresh load under a protected session, until the provider renews it |

   Under a protected session the token works only with a proof of this browser's key: the SDK's
   own requests carry one. A request the host makes itself with that token adds the header `DPoP`
   with `await createVeripassKeyProof({ method, url, token })`, for that method, that address and
   that access token, and a new one for every request: Veripass takes each proof once. Without it
   Veripass answers 401.

   A page outside `AuthProvider` that only needs to know who is signed in reads
   `readVeripassSessionPerson()` (the person without any token) and `hasVeripassSession()`, and
   signs out with `await signOutVeripass()`, which closes the session on the service and forgets it
   as `useAuth().logout()` does.

2. **Renew when a request of the host is refused because the token ended.** The provider renews a
   minute before the token ends and when the tab returns, so this is the rare case (a computer
   that slept). `await renewVeripassSession()` answers `{ status, token }` with status `renewed`,
   `none`, `refused` or `unreachable`; repeat the request once on `renewed`.
3. **Give the provider something to show for one request after a reload**:
   `<AuthProvider restoringFallback={<Splash />}>`. Without it nothing is rendered meanwhile. The
   children never see a person without their token.
4. **List the host's own address on the service** if it reaches Veripass through a same-origin
   proxy: `security.tokens.proofHosts` of the backend. A proof is made for the address the browser
   calls, and the service accepts its own and the ones listed. Without it the sign-in is refused.
5. **Let the `DPoP` header through** if the service or a proxy restricts request headers (CORS).
6. **Sign in to development with a seeded identity.** A session can no longer be handed over.

The first load after turning it on signs people out once: the stored session has no refresh
token to renew with, and its token is removed from `localStorage` at once.

## Locking instead of signing out

A host that gives `AuthProvider` a `lockPath` (its lock screen, under its public paths) locks a
session that ends on its own instead of signing the person out: the token expired, the renewal was
refused or there is none, or a restore after a reload failed. `useAuth().lock()` does the same on
purpose (a "Lock" button, the lock page itself).

- A lock closes the session like a sign-out (tokens, refresh token and key forgotten) and remembers
  only who it was, `{ name, email }`, under `veripass::auth::locked-person` in `localStorage`, so
  the lock screen can ask that person to confirm it is them.
- While locked, every page that is not public goes to the lock screen, the back button included
  (the guard runs again on `popstate`). `login()` and `logout()` clear the lock; "Sign in with
  another account" on the lock screen calls `logout()`.
- **Opening the lock screen locks.** `VeripassAccessUnlock` (and `VeripassStandardUnlock`), mounted over a session that is still
  open, closes it: typing another address in the bar no longer opens the product. The page it is on is kept as the lock screen, so
  it works in a host that never gave `lockPath`. It does not lock when the host passes `person`: then the host owns the lock.
- Without `lockPath` a session that ends on its own still ends with a sign-out; only opening the lock screen locks it.
- The page the person was on, or asked for while it was locked, is kept (see the next section) and is where they go once they
  unlock, unless the screen has a `redirectUrl`, `onUnlocked` or `onSignedIn`. With none kept, they go to the start of the host.
- The guard reaches the lock screen with a full page load. A host with a boot loader must remove it on that page too.
- `VeripassAccessUnlock` shows `useAuth().lockedPerson` when the session is already closed.

The decision of the guard is `guardTargetOf`, and the address that keeps a session locked `lockUrlOf`, in `src/hooks/session-lock.js`, tested in
`tests/session-lock.test.js`.

## Going back to the page somebody asked for

When a person without a session opens a page that is not public (a link from an e-mail, from another
application), the guard sends them to sign in and keeps the page they asked for: path, query and
fragment. After the sign-in the host takes them back:

```javascript
import { consumeReturnTo } from '@veripass/react-sdk';

const returnTo = consumeReturnTo();
window.location.replace(returnTo || '/client');
```

- **It is read once.** The second call answers `''`: call it at the moment of going, not on every
  render, and only when the person is really let in.
- It includes the router `basename`. `navigate()` of React Router adds it again: use
  `window.location.replace`, or take it off first.
- It is always a path of the same site. An address that a browser would take elsewhere (`//host`,
  `/\\host`, another scheme) is never kept, and it is checked again when it is read.
- It lives in `sessionStorage` (`veripass::auth::return-to`): this tab only, for one hour. Finishing
  the sign-in in another tab lands where the host decides.
- A session that expired and went to sign in keeps the page too. Signing out on purpose forgets it.
  A locked session does not use it: the lock screen is not a sign-in.
- A host that never calls it behaves as before.

## When the browser cannot do it

Without IndexedDB or WebCrypto (an old browser, some private modes), the tokens stay in memory:
the session works and ends with the tab or a reload. If the browser cannot sign, no proof is sent
and the service opens a session bound to no key.

## Files

| File                                             | What it holds                                                                                |
| ------------------------------------------------ | -------------------------------------------------------------------------------------------- |
| `src/config/veripass-session-vault.js`           | The access token in memory, the refresh token and the key in IndexedDB, the proof            |
| `src/services/security/token/session-renewal.js` | One renewal at a time, the 409 of another tab, what each failure means                       |
| `src/services/security/token/renew-session.js`   | `renewVeripassSession()`, the renewal against Veripass                                       |
| `src/hooks/session-persistence.js`               | What is persisted of a protected session                                                     |
| `src/hooks/useAuth.hook.jsx`                     | `AuthProvider`: restore after a reload, renew ahead of time, sign-out, lock                  |
| `src/hooks/session-lock.js`                      | Who a locked session belongs to, and where the guard sends a page                            |
| `src/hooks/return-to.js`                         | The page asked for before the sign-in: `consumeReturnTo()`                                   |
| `src/services/base/api.service.js`               | Adds the proof to every request of a protected host and keeps the refresh token in the vault |

## Tests

`tests/session-vault.test.js` (12): the proof verifies and names the method, the address and the
token; the key cannot be exported; sign-out forgets it; renewal keeps the new pair; two renewals
at once are one request; 401 ends the session; no answer keeps it; the 409 of another tab.

The same proof was given to the reader of the backend (`_shared/key-proof.js`) and accepted, and
the backend flow ran against a real service (`tests/integration/sessions/key-bound.scenario.js`).

## Not verified

- **Seen in a browser on 2026-12-20** (veripass.me in the laboratory, with the setting turned on
  only for the run, against a local backend): the first load signed the person out once and
  removed the token from `localStorage`; after signing in, no token was in `localStorage` or
  `sessionStorage`, IndexedDB held the refresh token and an ECDSA key with `extractable: false`,
  and the session of the service was bound to that key. A reload restored the session with one
  renewal before anything rendered. Two tabs loading at the same time both renewed (200). With the
  access token set to 120 seconds, the timer renewed at 61 seconds. The refresh token read out of
  IndexedDB and posted without a proof was refused (401), and the session went on working.
- **Not seen:** the renewal when a tab returns, a computer that slept, and a browser without
  IndexedDB or WebCrypto. `AuthProvider` still has no automated test.
- **veripass.me is not ready to turn it on.** Seen in the same run: its own readers (the table
  above) find no token, so the header offers "Sign in" and the owner menu of the profile is not
  drawn, although the session is open. Its public pages are outside `AuthProvider`
  (`LayoutSession` wraps only the session routes), so nothing renews there and the token in
  memory is empty. And `signOutOnThisDevice` removes only the stored person: the refresh token
  would stay in IndexedDB. Before turning it on, veripass.me needs `AuthProvider` over every page
  that acts as the person, its readers on `useAuth()` or `has_session`, and its sign-out through
  `useAuth().logout`.
- **The portal is the first host with it on** (2026-12-22, with `lockPath`). Seen in the
  laboratory: the first load signed the person out once; signing in with an e-mail code worked
  once the backend accepted the address the portal calls (`proofHosts`, step 4); a reload restored
  the session; the lock screen locked it, the back button and a typed address of a page went back
  to it, and a code by e-mail unlocked it. Not seen: the renewal at minute 14 and a refused
  renewal ending in the lock screen. The portal's own requests to Link Loom Cloud (billing, App
  Engine) send the token without a proof; whether Link Loom accepts it was not checked.
- **Other hosts do not have it on.** Hosts reach the session through the SDK, so most need only
  the setting and a look at their own requests (step 2). The few readers of their own are listed
  above.
- **A refused request is not retried by the SDK's own services.** They rely on the renewal ahead
  of time.
