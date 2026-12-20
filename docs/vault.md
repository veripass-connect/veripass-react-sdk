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
`signInApprovalCopyOf`, and the services `VaultKeyService`, `VaultService`, `VaultItemService`,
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
`onShowSessions`, `onReviewSecurity`, `onChangePassword`.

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
- veripass.me: toast, request with three numbers, chosen, sending, approved, wrong number, denied,
  expired, answered elsewhere.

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

- Opening with a passkey (PRF) needs a field in `PATCH /vault/user-key` that the backend does not take
  yet (`passkey_unlocks`). The setting keeps its slot, disabled with its reason; the unlock screen
  offers it only when the keys carry that field.
- The backend does not record device actions (shown, copied, filled), so after removing a member the
  screen cannot list «passwords they used in the last 90 days»; it says to change the ones that
  matter.
- There are no roles in a shared vault: members are the people holding an envelope. The «What they
  can do» field and the role column are not shown. A team vault takes only people of its team.
- There is no «What it is for» field and no endpoint to delete a vault (personal or shared): delete
  keeps its slot with its reason.
- A person without keys in veripass.me cannot be added (an envelope needs their public key): the
  screen says how many were left out.
- Creating the personal vault is two writes (keys, then the vault). If the second fails, opening the
  vault later creates it.
- Items of a shared vault open read-only here; editing happens where they were shared from.

## Stories and tests

Stories in `src/stories/vault/` run on an in-memory backend with real encryption
(`vault-service.fixture.js`; the phrase of the stories is `STORY_PHRASE`), each state at 1140 and
390. `node --test tests/` covers the crypto, the cross-checks, the tools and `vault-flow`.
