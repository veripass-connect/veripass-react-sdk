# Account security

**Written: 2026-12-18** (Phase 7). State: programmed, uncommitted, unpublished; exported from
`src/index.js`. The pure rules pass their tests and the stories run in Storybook against a
stand-in service (see "Tests and stories"). It ran against a local backend in the laboratory of
the client portal on 2026-12-18 and is mounted in no product yet (see "Not built, not verified"). The design was approved by the founder on 2026-12-18 (canvas
"Veripass: pantallas de acceso", boards 32 to 59).

Where a person looks after their own account: the password, passkeys, the two-step verification,
recovery codes, open sessions, remembered devices, personal keys and the applications that use the
account. Any product mounts the whole panel or one section in a page of its own; veripass.me is
where all of them always are. Source in `src/components/security/account/`.

## What a product mounts

| Component                       | Hook                       | What it is                                                                                                         |
| ------------------------------- | -------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `VeripassAccountSecurity`       | `useAccountSecurity`       | The whole panel: three groups, eight rows that open in their place, one "Confirm it is you" dialog for all of them |
| `VeripassSecurityPassword`      | `useSecurityPassword`      | The password row and the dialog that changes it                                                                    |
| `VeripassSecurityPasskeys`      | `useSecurityPasskeys`      | The passkeys, adding one with the browser, removing one                                                            |
| `VeripassSecurityTwoStep`       | `useSecurityTwoStep`       | The second step: authenticator app, code by email, code by text message                                            |
| `VeripassSecurityRecoveryCodes` | `useSecurityRecoveryCodes` | How many codes are left and generating new ones                                                                    |
| `VeripassSecuritySessions`      | `useSecuritySessions`      | Open sessions, closing one, closing all                                                                            |
| `VeripassSecurityDevices`       | `useSecurityDevices`       | Browsers the service remembers, forgetting one                                                                     |
| `VeripassSecurityPersonalKeys`  | `useSecurityPersonalKeys`  | Personal API keys: create, copy once, revoke                                                                       |
| `VeripassSecurityConnectedApps` | `useSecurityConnectedApps` | Applications that act with the account, disconnecting one                                                          |
| `VeripassSecurityProof`         | `useSecurityProof`         | The "Confirm it is you" dialog and the guard that repeats an action after the proof                                |

A hook answers the state and the actions without drawing anything, for a product that wants its own
interface. A section component is that hook plus the approved look. Texts: `SECURITY_COPY`,
`securityCopyOf` (`en`, `es`, `zh`). Names of the sections: `SECURITY_SECTIONS`.

```jsx
import { VeripassAccountSecurity, SECURITY_SECTIONS } from '@veripass/react-sdk';

<VeripassAccountSecurity locale="es" defaultOpen={SECURITY_SECTIONS.sessions} onChanged={track} />;
```

## Props

Every component of the family takes:

| Prop                    | What it does                                                                                                                              |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| `locale`                | `en` (default) or `es`. A regional tag falls to its base, then to `en`                                                                    |
| `ui.theme`, `ui.copy`   | As in the access screens. `ui.copy` has the shape of `SECURITY_COPY.en`; a key the SDK does not know is ignored                           |
| `apiKey`, `environment` | Passed to the services, as in the rest of the SDK                                                                                         |
| `services`              | Stand-ins for the service classes and for the browser's passkey functions (see "Stand-ins"). Stories and tests use it; a product does not |
| `onChanged(change)`     | Called after a change that was saved                                                                                                      |

`VeripassAccountSecurity` also takes `isFramed` (default `true`: the page background and the 880 px
column; `false` leaves the rows for a host that already has its page), `defaultOpen` (one of
`SECURITY_SECTIONS`) and `onSignedOut` (called after "Close all sessions"; by default the session
of the SDK is closed with `useAuth().logout`). Its `onChanged` receives `{ section, change, ... }`.

A section component takes `defaultOpen` as a boolean. `VeripassSecuritySessions` takes
`onSignedOut` too.

## What each row does

| Row                    | Reads                                               | Changes                                                            | Asks for a recent proof |
| ---------------------- | --------------------------------------------------- | ------------------------------------------------------------------ | ----------------------- |
| Password               | `GET /security/account-security/mine`               | `PATCH /security/password`                                         | Yes                     |
| Passkeys               | `GET /security/passkey/mine`                        | Registration in two calls around the browser's ceremony; `DELETE`  | Adding and removing     |
| Two-step verification  | `GET /security/factor/mine`                         | `POST /security/factor`, `POST /security/factor/confirm`, `DELETE` | Adding and removing     |
| Recovery codes         | `GET /security/recovery-code/mine`                  | `POST /security/recovery-code`                                     | Yes                     |
| Open sessions          | `GET /security/session/mine`                        | Closing one or all                                                 | No                      |
| Remembered devices     | `GET /security/known-device/mine`                   | `DELETE`                                                           | No                      |
| Personal keys          | `GET /security/personal-api-key/mine` and `options` | `POST`, `DELETE`                                                   | Creating                |
| Connected applications | `GET /oauth-registry/connected-application/mine`    | `DELETE`                                                           | No                      |

The services are the classes of `src/services/` with the names of the backend
(`AccountSecurityService`, `FactorService`, `PasskeyService`, `RecoveryCodeService`,
`SessionService`, `KnownDeviceService`, `PersonalApiKeyService`, `ConnectedApplicationService`).
The backend side is described in its `docs/authentication/account-security.md`.

Rules the screens keep:

- **A list that cannot be read is a failure with "Try again", never an empty list.** An empty
  answer and a failed one are told apart (`readList`).
- **A row opens in its place** (a collapse). Nothing slides in from a side.
- **An action that does not apply stays in its place, disabled, with the reason**: "Change
  password" for an account of a provider, "Add a passkey" in a browser without passkeys, a kind of
  second step that reached its limit, "Generate new ones" without a second step.
- **A secret is shown once**: the seed of an authenticator, the recovery codes and a new personal
  key are in the answer that creates them and nowhere else. Their dialogs never close by a click
  away or Escape, only by their own buttons (`closesOnClickAway={false}` on `SecurityDialog`; the
  dialog of a sent code does the same while the code is typed); the codes have no close button and
  ask the person to confirm they saved them.
- **Dates**: the last week is told relative to now ("2 hours ago", "yesterday"), before that by
  its day. Sessions and devices show the country only.
- **On a phone** (the panel narrower than 520 px, by a container query, so it follows the column
  the host gives it and not the window) the action of a row goes under its text, the heading and
  the closed rows of passkeys and sessions say the short text of the phone board.
- **A name that ends in a full stop** ("Acme S.A.S.") does not double the stop of the sentence
  (`fill`, `sentencesOf`).

### The account of a provider

When the session was opened with a provider (`sign_in.method` is `federated` or `directory`), the
password row says where it is managed and its action is disabled, the passkeys, the two-step
verification and the recovery codes are not drawn, and a notice at the top says why. The service
does not record which connector opened a session yet (KI-85 in the backend), so `sign_in.provider`
is null and the screen says "the provider"; it draws the name when the service
sends it.

### An organization that requires the second step

`organization.second_factor_requirement` is the rule of the organization that was active when the
session opened. When it is `required` and the person has no method of their own, the row says the
code by email is used because the organization requires it, a notice at the top says it, and
removing the only method warns that the code by email takes its place.

## Confirm it is you

A sensitive route answers 401 with `transport.stepUp` when the person did not prove who they are a
moment ago. `useSecurityProof().guard(action)` runs the action; on that answer it opens the dialog,
and after a right proof it runs the action again. The person never repeats what they typed.

- The methods offered are worked out by `proofMethodsOf` from what the person has: a passkey first
  (only where the browser has passkeys), the authenticator, each code that can be sent, and a
  recovery code only beside another method. The password is offered only when there is nothing
  else.
- Which password that is comes from the service (`password_proof` of the factors listing, read by
  `passwordProofOf`): the one of Veripass, or, for a session opened with the password of a
  directory, the one of that directory (`PROOF_METHODS.directory`, sent as `method: 'directory'`).
  The dialog then names the field "Password of the directory" and says Veripass does not keep it.
  When the directory was switched off (`password_proof: null`) and the person has no method of
  their own, the dialog says there is no way to confirm it now instead of asking for a password
  that cannot be checked.
- An account without a password (a quick sign-up, see
  [access-screens.md](access-screens.md#the-quick-sign-up-2026-12-18)) proves it with a code to its
  address: `password_proof: { method: 'email_code', hint }` becomes the method "Code by email",
  sent without a factor id. The panel says "Your account has no password" and does not show the
  notice of an account that enters with a password alone (`isPasswordOnly` takes `hasPassword`).
  Story `ProofWithACodeWhenThereIsNoPassword`. Added on 2026-12-18.
- The panel names the directory in "How you sign in" (`sign_in.provider` of the overview).
- A single method that is typed (the password, the authenticator) goes straight to its field.
- A wrong proof (469) stays in the dialog with its message. Cancelling answers the action with
  `{ success: false, isCancelled: true }` and nothing is changed.
- The panel shares one proof among its eight rows. The group "Face and voice" inside it mounts its
  own dialog, so a person may confirm once for a row and again for a face or a voice. A section
  mounted alone has its own; a product that mounts several sections side by side passes them one:
  `proof={{ guard }}` in each hook.

## Stand-ins (`services`)

`{ accountSecurityService, authService, connectedApplicationService, factorService, knownDeviceService, passkeyService, personalApiKeyService, recoveryCodeService, sessionService, webauthn }`.
Any of them given replaces the real one. `webauthn` is
`{ createPasskey, getPasskey, isPasskeySupported }` with the answers of `src/utils/webauthn.js`.
`src/stories/security/account/security-service.fixture.js` is a complete example: an account kept
in memory that answers what the services answer.

## Tests and stories

- `node --test tests/security-flow.test.js tests/qr-code.test.js`: the pure rules
  (`shared/security-flow.js`), the two languages carrying the same keys and marks, the Spanish
  texts of the boards, and the QR encoder against digests taken from a reference encoder.
- `src/stories/security/account/VeripassAccountSecurity.stories.jsx`: the panel in each state of
  the boards (full, only password, required by the organization, account of a provider, a phone, a
  list that fails) and every flow with its `play` function (turn on with an authenticator, wrong
  codes, add by text message, remove, new codes, add and fail a passkey, change the password with
  each proof, close one and all sessions, forget a device, create and revoke a key, disconnect an
  application).
- `VeripassSecuritySections.stories.jsx`: each section mounted alone.

## Departures from the boards

Decisions taken while programming, for the founder to confirm:

- A confirmation before "Generate new ones" and before removing a passkey: neither is a board.
- The dialogs of the code by email and by text message follow the authenticator board.
- "Step 1 of 3" and "Step 3 of 3" are shown only when it is the person's first method.
- A notice at the top after each saved change.
- The phone board shortens one label ("Type the 6-digit code"); the full sentence is shown at
  every width.
- The panel always draws its three groups; board 33 draws fewer.
- The QR of the authenticator is drawn by an encoder of the SDK (`src/utils/qr-code.js`), with no
  library. It matched a reference encoder in 96 of 96 inputs.

## Not built, not verified

- Mounted only in the laboratory of the client portal, where it ran against a local backend on
  2026-12-18: the real state of the account, the confirmation of a sensitive change, the enrolment
  of an authenticator and two steps turned on. Not seen there: passkeys, the step that shows the
  recovery codes (the dialog closed before it could be read), sessions and devices beyond the
  current one, keys and applications. A click on the backdrop closed the authenticator dialog in
  the middle of an enrolment; since 2026-12-19 the dialogs of a secret and of a code ignore the
  backdrop and Escape (not yet seen again in the laboratory).
- No screen reader. Keyboard and focus were checked only through the roles the stories query.
- "You used it to sign in this time" on a passkey waits for the service to say which passkey
  opened the session.
- "Changed on" is unknown for a password set before 2026-12-18: the row then says only that it is
  set.
- The titles of the permissions (keys and applications) come from the service in English only.
- Approving a sign-in from the phone and registering face and voice are other phases (9 and 6).
