# Access screens

**Written: 2026-12-18** (Phase 7). State: published in 1.1.55. Every story passes
in Storybook. On 2026-12-18 the sign-in, the second step, sign-up, recover and new password ran in
the client portal against a local backend (see "Not verified" for what that leaves out).

One family, one look: the cover of the host on one side, the form on the other, the same fields,
buttons, notices and texts. Source in `src/components/auth/access/`.

## The screens

| Component | What it is | Service calls |
|---|---|---|
| `VeripassAccessSignIn` | The person types their email and sees only the ways their organization allows: passkey, password, a code by email, the providers of the organization. Then the second step, or the proof of their address, when one is owed | `auth/options`, `signin/standard`, `signin/code`, `signin/code/verify`, `signin/passkey`, `passkey/authentication/options`, `signin/second-factor`, `signin/second-factor/code`, `auth/federated/authorize` |
| `VeripassAccessSignUp` | The quick sign-up by default: the email, then the code sent to it; the account has no password. With `mode="password"`: name, email and password, then the code. The account exists only after the code. See [The quick sign-up](#the-quick-sign-up-2026-12-18) | `signup/code`, `signup/code/verify`; with a password `signup/standard`, `signup/standard/verify`; `auth/register-app` when it enters alone |
| `VeripassAccessRecover` | Asks for the link to set a new password. Says the same whether or not the address has an account | `password/reset/standard` |
| `VeripassAccessNewPassword` | Sets the password with the link. Reads `?token=` of the address. Ends in "sign in": the service closed every session. With `?protect=` (the link "it was not me" of a notice) it first closes the sessions of the account, then asks for the password | `password/new/standard`, `password/protect` |
| `VeripassAccessUnlock` | Lock screen: a sign-in for the one person of the session, with every rule of their organization | Those of the sign-in |
| `VeripassAccessFederatedReturn` | Where the browser lands back from a provider. Exchanges the one-use code for the result | `auth/federated/exchange` |
| `VeripassAccessSignedOut` | Signs out when mounted and says so | `DELETE session` |

Hooks for a host that draws its own screen: `useAccessSignIn`, `useAccessSignUp`. Building blocks:
`VeripassAccessShell`, `VeripassAccessCodeInput`. Texts: `ACCESS_COPY`, `accessCopyOf`.

## The components of before

They are kept and now draw the screens above. A host that raises the SDK version sees the new
screens without changing a line; it must look at them once.

| Before | Now draws | What changes for the host |
|---|---|---|
| `VeripassSignInManager`, `VeripassStandardSignin` | `VeripassAccessSignIn` | `signinType` no longer changes anything: there is one flow, and the organization decides what it shows |
| `VeripassStandardSignup` | `VeripassAccessSignUp` | A second step with a code. Name fields. No terms box unless `termsUrl` and `privacyUrl` are given |
| `VeripassStandardRecoverPassword` | `VeripassAccessRecover` | It used to call the sign-in route and could never work |
| `VeripassNewPassword` | `VeripassAccessNewPassword` | It used to call the sign-in route. It no longer signs the person in: it sends them to sign in |
| `VeripassStandardUnlock` | `VeripassAccessUnlock` | It used to send a password with no account. It needs a person: `person`, or the session of `useAuth()` |
| `VeripassFederatedCallback` | `VeripassAccessFederatedReturn` | It now also handles `?code=`, which is all a service in `enforce` sends. `?redirect=` of the address is followed only when it is a path of the same site |
| `VeripassLogoutSuccess` | `VeripassAccessSignedOut` | `signinUrl` and `texts` are still read |

`VeripassAuthLayout` was removed on 2026-12-20: nothing used it any more.

## Props every screen shares

| Prop | What it does |
|---|---|
| `ui.theme` | `brandPrimary`, `brandPrimaryForeground`, `linkColor`. Hex colours only; anything else falls back to the Veripass brand `#101C42`. They paint the light mode; in dark the accent is the link tone of the host (see `styles.md`) |
| `ui.heroImage` | `{ src, alt, title, subtitle }`. Without it the screen is the form alone, narrower |
| `ui.logo.src`, `organization.logoSrc` | Logo of the host. The Veripass logo when there is none |
| `ui.logo.srcOnDark`, `organization.logoOnDarkSrc` | The logo with light letters, for the host's dark mode. Without it the same logo is drawn on both grounds, so one with dark letters is lost in dark. The logo over the cover does not change |
| `ui.copy` | Any text, by the same keys as `ACCESS_COPY.en`. Merged over the locale; unknown keys are ignored |
| `ui.applicationName` | The name of the product, said to a person it does not know yet. Without it: "this application" |
| `locale` | `en` (default), `es` or `zh`. A regional tag (`es-CO`) falls to its base, then to `en` |
| `onNavigate(target, event)` | Called instead of following a link. Targets: `sign-up`, `recover`, `sign-in`. Without it the link follows its `href` (`registerUrl`, `recoverUrl`, `signInUrl`, `loginUrl`) |
| `apiKey`, `environment` | As in every component of the SDK. Without `apiKey` the one of `configureVeripass` is used |

Each screen has one more callback that replaces what it does at the end: `onSignedIn`,
`onSignedUp`, `onSent`, `onSaved`, `onUnlocked`, `onDecision`. The default of a sign-in, a sign-up
and an unlock is `useAuth().login({ user, redirectUrl })`. An unlock without `redirectUrl` goes to the page the person was on or
asked for while it was locked, else to the start of the host.

A code is sent to the service once. It goes out when its last box is filled, and pressing "Verify" before the product opens hands
over the answer that already came: the service would refuse the same code as used.

## What the screens decide, and where

No screen reads a status code. Pure functions in `shared/access-flow.js` turn an answer into an
outcome (`readSignInAnswer`, `readSignUpAnswer`, `readNewPasswordAnswer`, `readAuthOptions`,
`readFederatedReturn`), and the hooks turn an outcome into a view and an error with its place
(`email`, `password`, `code`, `form`).

| Answer | What the person sees |
|---|---|
| 461, 462, 464 | "The email or the password do not match", under the password |
| 463, 466, 467 | Signed in; the host routes the onboarding |
| 467 (`needs_app_registration`) when the screen cannot register | "Your account does not have access to {application} yet": the organization to ask, the email, back to the sign-in. Drawn when the host gives no `onSignedIn` and no `registersInApp`, or the registration was refused (KI-89, boards 458 and 459) |
| 468 | The second step, with the first way the person has and the others listed |
| 469 | "That code is not right", under the boxes |
| 470 | A screen that says the organization does not allow it, with no detail |
| 471 | "Confirm this email is yours": a code, asked once |
| 429 | A notice with the wait counted down from `Retry-After`; the buttons wait with it |
| No answer | "We could not reach the service" |
| 464 from a directory | "The user or the password do not match the directory", under the password |
| 502 from a directory | A notice: the directory could not be asked and the password was not checked. The button becomes "Try again" and the passkey block steps aside while the notice is shown |

## The quick sign-up (2026-12-18)

Asked by the founder: a person registers with their email and nothing else, because many products
are quick services that need neither a password nor an organization. It is the default of
`VeripassAccessSignUp` since this date.

| Prop | Values | What it does |
|---|---|---|
| `mode` | `quick` (default), `password` | `quick` asks for the email alone and opens an account without a password. `password` is the form of before: name, email, password |
| `afterSignUp` | `host` (default), `organization`, `enter` | What follows the account. `host`: `onSignedUp(account)` and the product routes, as before. `organization`: the screen draws `VeripassOrganizationStart` (join, create, go on alone) in the same card. `enter`: the person enters the product without an organization, at once |
| `organizationProps` | Props of `VeripassOrganizationStart` | Passed through when `afterSignUp="organization"`: `joinCreatedUrl`, `ui.defaultAction`, `services`, and so on |
| `onDone` | `({ kind, session, organization, result })` | Called at the end of `organization` and `enter` (`kind`: `join`, `create`, `solo`). Without it the screen gives the session to `useAuth().login` and goes to `redirectUrl`; with no session (an organization that reviews who joins) it goes to the sign-in |

Constants: `SIGN_UP_MODES`, `SIGN_UP_NEXT` (exported). `useAccessSignUp({ mode, next, onEntered })`
takes the same choices for a host that draws its own screen.

```jsx
// A quick service: email, code, in.
<VeripassAccessSignUp apiKey={key} afterSignUp="enter" redirectUrl="/home" />

// A product where people work in organizations.
<VeripassAccessSignUp apiKey={key} afterSignUp="organization" redirectUrl="/home" />

// The form of before.
<VeripassAccessSignUp apiKey={key} mode="password" onSignedUp={toMyOnboarding} />
```

What a host must know:

- **The default changed.** A host that mounted the sign-up without `mode` showed name, email and
  password; with this version it shows the email alone. A host that needs the password at sign-up
  sets `mode="password"`. The legacy `VeripassStandardSignup` passes its props through, so the same
  holds for it.
- **The service must have the two routes** (`POST /security/signup/code` and `/verify`). Raise the
  backend first.
- **An account without a password comes back with a code.** The sign-in offers "Send me a code by
  email" where the organization takes it. A product of quick accounts sets `opensWithCode` on
  `VeripassAccessSignIn`: the code goes out as soon as the address is typed, and the other ways
  stay behind "Use another method". The service never says whether one person has a password, so
  this is a choice of the product, for everybody.
- **The name is not asked at sign-up.** The organization step asks for it once, when a path needs it.
- **A password typed elsewhere is never sent**: the quick mode keeps only the address in memory.
- `enter` calls `auth/register-app` with the one-use ticket of the sign-up. When that call fails
  the account still exists: the screen hands it to `onSignedUp`, as `host` does.

Drawn on boards 194 to 200 of the canvas (the email, with terms, an address not complete, the code,
a wrong code, the organization step, coming back) and two for a phone.

## The password of a directory (2026-12-18)

An organization may check passwords in its own directory (LDAP, Active Directory). The options of
the sign-in say so (`directories`, `methods.directory_password`) and `readAuthOptions` keeps the
first one as `directory: { id, name, asksUsername }`. The boards are `Dir-elegir`, `Dir-directorio`,
`Dir-usuario`, `Dir-solo`, `Dir-incorrecta`, `Dir-sin-conexion` and `Dir-confirmar` of the canvas,
approved by the founder on 2026-12-18.

| The organization has | What the methods step shows |
|---|---|
| Only the password of Veripass | As before |
| Both | A choice, "Sign in with the password of": Veripass or the name of the directory (`AccessChoice`, a radio group: arrows move it, 44 px targets). `passwordSourceOf` decides which is in use |
| Only the directory (external-only organization) | No choice; a notice says the organization signs in with the password of its directory |
| A directory that names people by a user (`identifier: 'username'`) | A field "User of the directory" above the password |

- The field is labelled by its source ("Password of Veripass", "Password of the directory"). Under
  the directory's: "The same you use to sign in to your work computer. Veripass does not keep it."
- "Forgot your password?" is offered only for the password of Veripass. For the directory the text
  says who changes it: whoever administers the directory of the organization.
- Choosing with the pointer moves the focus to the first field; with the arrows it stays in the
  choice. What was typed for one password is never kept for the other, nor for a later visit to
  the step.
- The request is `{ email, password, provider_id }`, plus `username` when the directory asks for one
  (`signInWithDirectory` of `useAccessSignIn`). The choice is `actions.choosePasswordSource`, the
  one in use `flow.passwordSource` (`PASSWORD_SOURCES`).
- Only the first directory of an organization is drawn.

## Rules the screens keep

- **Nothing of the address bar is shown.** A provider, or anybody with a link, can write any
  sentence in `?error=`. The return screen says only that the sign-in did not complete.
- **A return path is a path.** `?redirect=` is followed only when it starts with one `/`.
- **A return somebody else started.** The browser leaves a mark when it goes to a provider and
  takes it back when it returns (`shared/federated-start.js`, ten minutes, one use). A return
  without the mark is logged to the console; with `strict` it is refused. `strict` is off by
  default because a host that starts the sign-in with its own code leaves no mark. Turn it on
  once the host uses `VeripassAccessSignIn` or `useFederatedAuth`.
- **The result goes only to the browser that started it.** Since 2026-12-21 the start keeps a
  random secret in `sessionStorage` and sends only its SHA-256 (`binding_challenge`,
  `prepareFederatedBinding`); the return sends the secret with the code (`binding_verifier`,
  `takeFederatedBinding`). The service gives the result only for the right secret, so a return
  link opened in another browser signs nobody in, whatever `strict` says. A host that starts the
  sign-in with its own code must do the same: a service in `enforce` refuses a start without the
  challenge.
- **What is typed belongs to one step.** A password or a code never survives a change of step.
  The sign-up keeps the password in memory between its two steps, because the service keeps
  nothing of the first, and drops it when the account opens.
- **A password is never asked below 8 characters**, whatever `passwordMinLength` says.
- **Focus.** A new step puts the focus on its first field, or on its title when there is none.
  An error under a field returns the focus to it. Code boxes stay focusable while a request is
  out (`readOnly`, not `disabled`), so a wrong code can be typed again at once.
- **Targets.** Links inside the screens have a tall enough target for a finger; fields are 46 px.

## Stories and tests

| What | Where | Count |
|---|---|---|
| Pure logic: texts, outcomes, rules, return address, provider mark, theme, the password in use | `tests/access-flow.test.js` | 24 |
| Sign-in | `src/stories/auth/access/VeripassAccessSignIn.stories.jsx` | 29 (8 of the directory, 3 of the sign-in that opens with the code) |
| Sign-up | `VeripassAccessSignUp.stories.jsx` | 24 (13 of the quick sign-up) |
| Recover and new password | `VeripassAccessRecover.stories.jsx` | 12 |
| Unlock, return, signed out | `VeripassAccessSession.stories.jsx` | 10 |

Run the pure tests with `node --test tests/`. Start Storybook with
`npm run storybook` (Node 22) and open `Authentication/access`. Every story has a play
function that drives the screen and asserts what the person sees.

The stories talk to a stand-in (`access-service.fixture.js`) that answers each route from a
script; `parameters.accessService` of a story overrides one answer. Stories wrap the screen in
`<AuthProvider debug>`: without `debug` the provider redirects a person without a session.

**Typing in a story.** In a window that is not the front one the browser fires no focus event.
The testing library then does not know which field has the focus and React misses what it types:
the field shows the text and the form submits it empty. `typeInto` in
`access-story.helpers.jsx` dispatches the focus event first. Use it instead of `userEvent.type`
for any field a play function types into.

## Not verified

- **Seen against a running service** (2026-12-18, the laboratory of the client portal (`reversebytes.veripass.client.webapp/docs/lab.md`)):
  sign-in with a password, the choice of methods, the second step with an authenticator app, the
  forms of sign-up, recover and new password, at 1140 and 375 px. It found three faults, fixed:
  the frame shrank inside a host that centres its page (it now keeps the width of a page), a long
  email pushed the frame off a phone (what the frame holds never sets its width:
  `contain: inline-size`), and the second step never opened because the ticket was read inside
  `result` (the service sends `second_factor` beside it).
- **The password of a directory, seen against a running service and a laboratory directory**
  (2026-12-18, an LDAP conversation over TLS): the choice, the right and the wrong password, the
  directory down and back, a directory that asks for a user, at 1140 and 375 px. It found that a
  password typed before leaving the step was still there on coming back (now cleared on every
  change of step) and that choosing with the pointer left the focus on the choice.
  Not seen: Active Directory or OpenLDAP, and an organization with the directory as its only
  password.
- **Not seen against a running service:** a code by email, a recovery code, the unlock screen,
  sign-up to its end.
- **A passkey with a real authenticator**, at sign-in, second step and unlock.
- **The trip to a real provider and back**, the mark included.
- **A host.** No product has been opened with this version. Sommatic's own return page
  (`AuthCallback.page.jsx`) reads `?token=` by hand and will not understand `?code=` when the
  service enforces: it must mount `VeripassAccessFederatedReturn` or exchange the code itself.
- **Screen readers.** Roles, labels and live regions are asserted in the stories; no reader was run.
- **Languages other than `en` and `es`.**

## Still to build in this family

The organization screens are built ([organization-screens.md](organization-screens.md)).

Board 200 (the sign-in that opens with the code) is built as `opensWithCode` and waits for the
founder's approval of the board, like boards 194 to 199 of the quick sign-up.

## The page a person lands on after signing out (2026-12-18)

`/auth/logout` is in `DEFAULT_PUBLIC_PATHS` (`src/hooks/auth-paths.js`): a host that has a page at
that address keeps it on screen once the session is gone, instead of being sent to the sign-in.
`VeripassAccessSignedOut` links to `ui.signInUrl`, then `signInUrl`, then `DEFAULT_LOGIN_PATH`.
A decision of the founder: signing out always shows the goodbye screen with "sign in again".

