# Vault and sign-in approval

The vault keeps passwords, secure notes and 6-digit codes encrypted on the device. The server keeps
ciphertext, wrapped keys, who holds an envelope and an activity without content; it never sees a
phrase, a private key or an item. The same family has the approval of a sign-in from veripass.me.

Design: boards 394 to 449 of the canvas «Veripass: pantallas de acceso» (450 to 457, the extension,
are not built). Shared contract with the backend:
`sommatic-ai/docs/veripass-plan/traspaso/vault-contract.md`. Backend:
`reversebytes.veripass.backend.svc/docs/vault/README.md`.

## Pieces

| Piece | Where it is mounted | Hook |
|---|---|---|
| `VeripassVault` | veripass.me, «Bóveda» | `useVault` |
| `VeripassOrganizationVaults` | the portal, the vaults of an organization and its teams | `useOrganizationVaults` (needs what `useVault` answers) |
| `VeripassSignInApprovalRequest` | veripass.me, once, anywhere: it listens and shows the toast and the request | `useSignInApprovalRequests` |
| `VeripassSignInApprovalWait` | inside `VeripassAccessSignIn`, second step, method `approval` | `useSignInApprovalWait` |

Also exported: `useVaultServices`, `useVaultBase`, `useVaultLook`, `VAULT_COPY`, `vaultCopyOf`,
`VAULT_EVENTS`, `VAULT_STAGES`, `VAULT_KINDS`, `vaultCrypto` (the whole `src/utils/vault-crypto`
namespace), `APPROVAL_WAIT_STATES`, `APPROVAL_REQUEST_STATES`, `SIGN_IN_APPROVAL_COPY`,
`signInApprovalCopyOf`, `approvalIdOf`, `focusedEntryOf`, `SIGN_IN_APPROVAL_PUSH_TYPE`, `useSecurityProof` (now with
`guardWith(action, entry)`, which asks only the way `entry` names), and the services `VaultKeyService`, `VaultService`, `VaultItemService`,
`SignInApprovalService` with `SIGN_IN_APPROVAL_EVENTS`, `SIGN_IN_APPROVAL_PHONE_EVENTS` and
`SIGN_IN_APPROVAL_CANCEL_REASONS`.

## Props

`VeripassVault`: `ui` (`{ copy, theme, securityCopy }`), `locale` (`en` | `es`), `services`
(stand-ins), `apiKey`, `environment`, `person` (`{ email, name }` for the kit; by default the session),
`onEvent(name, payload)`.

`VeripassOrganizationVaults`: the same plus `organizationId` (by default the active organization of
the session), `organizationName` (for the lead), `userId` (by default the session).

`VeripassSignInApprovalRequest`: `ui`, `locale`, `apiKey`, `environment`, `services` (security
stand-ins for «Confirm it is you»), `service` (a stand-in of `SignInApprovalService`), `isEnabled`,
`approvalId`, `onDismiss`, `onShowSessions`, `onReviewSecurity`, `onChangePassword`.

Opening a request from a notification: pass its id as `approvalId` and the dialog opens on it as soon
as it is read (`GET /security/sign-in-approval/id?search=<id>`), without the toast. Each id opens once.
A request already decided or expired opens to say so; one the server does not find reads as already
answered. `onDismiss` tells the host the dialog closed, so it can forget the id. `approvalIdOf(payload)`
reads the id from the push payload (`{ type: 'sign_in_approval', approval_id }`, alone or under
`data`) and answers null for any other notification:

```jsx
const approvalId = approvalIdOf(notificationTapped);

<VeripassSignInApprovalRequest locale="es" approvalId={approvalId} onDismiss={() => setTapped(null)} />;
```

**The proof that approves.** The server accepts an approval only with a proof given after the request
arrived (backend KI-115); denying asks only a recent one, so «No soy yo» never waits. When a request
opens, the component reads the ways of the person (`loadProofMethodsOf`, the same order as «Confirm it
is you») and takes the first that is not a recovery code (`approvalProofOf`): a passkey this phone can
use, else the authenticator app, a code by email or text message, the password or the directory
password. The button names it (`copy.approveWith[method]`: «Aprobar con passkey», «Aprobar con
aplicación autenticadora», «Aprobar con código por correo», «Aprobar con código por mensaje de
texto», «Aprobar con contraseña», «Aprobar con contraseña del directorio», each with its line under it;
«Aprobar» and «Te pediremos confirmar que eres tú.» while the ways are not known) and the approval asks
exactly that way: a passkey asks the device at once, a code or a password opens the code view of the
dialog. `useSignInApprovalRequests` takes `approveGuard` for this (by default `guard`).

**The facts of the card** (`requestFactsOf`): «Dónde», «Desde», «Entrando a», «Cuándo», as the boards.
«Entrando a» is `application_name` (the display name the registry gives, never a slug) and
`organization_name`, joined by a comma; only the organization when the application has no display
name. A fact the server did not send (no country, no names) is left out, never shown empty.

`SignInApprovalService.requestApproval({ ticket })` asks for the approval from the sign-in screen
(it was `request`, which overrode the method `BaseApi` builds every call with).

`VeripassAccessSignIn` gains `approvalService` (a stand-in). Nothing else changes for a host: the
option appears only when the service offers the method `approval` in the second step.

## Events (`onEvent`)

Never with a secret, an item name or a value. `vault.created`, `vault.unlocked`, `vault.locked`
(`{ reason: manual | idle | hidden }`), `vault.item.created`, `vault.item.changed`,
`vault.item.deleted`, `vault.imported` (`{ count }`), `vault.phrase.changed`, `vault.kit.changed`,
`vault.passkey.changed`, `vault.organization.created`, `vault.organization.changed`,
`vault.access.changed`, `vault.rotated` (`{ vault_id, key_version }`), `vault.item.shared`.

## States

- Personal: checking, unsupported (no WebCrypto, X25519 or WebAssembly), failed, none (create:
  phrase, kit, confirm, creating), locked (phrase, passkey where stored, wait after 5 tries,
  recovery with the kit or its QR), opening, ready (list and item side by side from 1040 px of its
  own width, one column below), with report, settings, import, generator and edit dialogs.
  Auto-lock after 15 minutes by default, warned 30 seconds before; also when the tab is hidden.
- Organization: loading, missing organization, refused, failed, empty, list; create dialog; record
  dialog (`min(760px, 94vw)`, same height on every tab) with Items (member: locked until the
  personal vault opens, then the items; not a member: says so; no keys yet: says so), Access (add a
  team or people, remove with a change of key on the device: confirm, rotating with its three steps,
  rotated), Activity (who, what, item name only when decrypted here, device and country, never the
  address) and Data (rename; delete keeps its slot with its reason); share an item of the personal
  vault.
- Sign-in screen: requesting, waiting (two-digit number, time left, «Use another method»), denied
  (also a wrong number: the screen does not say which), expired, failed.
- veripass.me: toast, request with three numbers, chosen (the button names the proof), sending,
  approved, wrong number, denied, expired, answered elsewhere. Stories in
  `src/stories/vault/VeripassSignInApproval.stories.jsx` (`Vault/SignInApproval`), among them
  `ApprovedWithAuthenticator`, `RequestWithoutCountry` and `RequestWithoutProductName`, each also at
  phone width.

## Crypto format

Every value is `{ v, alg, kid, data }` as JSON text, `data` in base64url, AES-256-GCM with additional
data `veripass-vault|purpose|context…|v1|alg|kid`.

| Use | Algorithm | Notes |
|---|---|---|
| Content and wrapping | `A256GCM` | 96-bit random IV |
| Derivations | `HKDF-SHA256` | fixed labels per use |
| Phrase | `ARGON2ID` (hash-wasm 4.13.0) | m = 64 MiB, t = 3, p = 1, 16-byte salt, NFC phrase; `kdf` = `{ algorithm, salt, memory, iterations, parallelism }` |
| Phrase, read only | `PBKDF2-SHA256` | can open an old record, never writes |
| Envelopes | `X25519-MLKEM768` | X25519 (WebCrypto) + ML-KEM-768 (`@noble/post-quantum` 0.8.0); both secrets through HKDF-SHA-256 under `veripass-vault/v1/X25519-MLKEM768`, salt = ephemeral key, KEM ciphertext and recipient key; then AES-256-GCM |

Public key: X25519 raw (32 bytes) followed by ML-KEM-768 public key (1184). Private bytes: X25519
PKCS#8 (48) followed by the ML-KEM seed (64). Envelope data: ephemeral X25519 key (32), KEM ciphertext
(1088), IV, ciphertext.

Binding: an envelope is bound to its recipient by the KEM and to the key version by `kid`; an item key
and its content are bound to the vault id (ids are made by the server, so the item id cannot be in the
data it is created with). Each item has its own key, wrapped with the key of the vault, so a change of
key wraps item keys again without touching contents.

Audit status: neither library has an independent audit. `@noble/post-quantum` was self-audited at
0.6.1 and has a NIST-vector reproducibility study; its dependencies `@noble/curves` and
`@noble/hashes` were audited by Cure53. `hash-wasm` has no audit. Cross-checks in
`tests/vault-crypto-crosscheck.test.js`: ML-KEM-768 with Node native in both directions and its
deterministic key generation, Argon2id equal to Node `crypto.argon2` and the RFC 9106 vector. They skip
when the Node in use lacks the native API (Node 20 skips 5; `/opt/homebrew/bin/node` 26 runs all).

## What is provisional or differs from the boards

Everything the backend lacked in the first round is now drawn as the boards show it: opening with a
passkey (`/vault/passkey-unlocks`), what a device showed, copied or filled (`/vault/device-events`,
and «used in the last 90 days» from `/vault/vaults/used-by`), deleting a vault, the levels
«Usar», «Usar y editar» and «Administrar», «Para qué es», groups (a team or the whole organization),
editable shared items (read-only only with «Usar»), and people waiting for their key, whose envelope
any member who holds the key writes when opening the vault. What still differs:

- On the phone the heading carries the settings gear next to the lock (board 404 draws only the lock,
  and no board gives settings another entry), and «Importar de otro gestor» is the last option of
  «Agregar» (board 412 does not draw where it opens from).
- After someone leaves a team, only whoever manages the vault changes the key (the backend allows
  nothing else). A member who does not manage sees «La llave cambia cuando quien administra la bóveda
  la abra.»; a manager changes it on opening the vault.
- People who came in through a group keep the level of their group: their picker and «Quitar» keep
  their slot, disabled with the reason (the backend answers 409).
- The number of people who keep the key counts envelopes: a person still waiting for her key is not
  counted (boards 445 and 447 count her).
- «Códigos» lists the 6-digit codes of other accounts (kind `code`); a password with a seed stays under
  «Contraseñas», as the counts of board 404 add up.
- The list is ordered by last change, newest first, as the boards order it.
- In the activity, removing a person and the change of key that follows from the same actor read as
  one row («Quitó a Diego Mora y cambió la llave»).
- The browser extension (boards 450 to 457) is not part of this package.
- Creating the personal vault is two writes (keys, then the vault). If the second fails, opening the
  vault later creates it. Importing writes items one by one.

## Stories and tests

Stories in `src/stories/vault/` run on an in-memory backend with real encryption
(`vault-service.fixture.js`; the phrase of the stories is `STORY_PHRASE`), one story per board
(394 to 449, named by its number) with the data of the boards: 24 personal items, Acme S.A.S. with
86 people and five vaults. `node --test tests/` covers the crypto, the cross-checks, the tools and `vault-flow`.
