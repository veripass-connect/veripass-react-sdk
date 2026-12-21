# Veripass React SDK: documentation

**Written: 2026-12-18** (Phase 7, in progress). It describes what is in the source today, not what
is planned. What is not built yet is listed at the end of each document.

| Document | What it answers |
|---|---|
| [transport.md](transport.md) | How a request reaches Veripass: configuration, the contracts a host opts into, what the SDK keeps in the browser, failures, and the services that mirror the backend |
| [session.md](session.md) | Where the session lives in the browser, what `protectedSession` changes, and what a host must change before turning it on |
| [passkeys.md](passkeys.md) | How a screen registers a passkey and signs in with one, without a library |
| [access-screens.md](access-screens.md) | The access family: sign-in, sign-up, recover, new password, unlock, the return from a provider and signed out. Props, texts and theme, what each answer of the service shows, stories and tests |
| [organization-screens.md](organization-screens.md) | The organization family: join, create or go on alone, the invitation, the form and its dialog; what the onboarding of before keeps and what changes for a host |
| [account-security.md](account-security.md) | The account-security family: the panel and each section with its hook, what each row reads and changes, "Confirm it is you", stand-ins, stories and tests, departures from the boards |
| [person-verification.md](person-verification.md) | The person-verification family: the assistant and each step with its hook, the status pieces, the face capture without a model of poses, the step handed to a phone and its page, the voice, the challenge, the signature pad, "Face and voice" in the account security, events, stand-ins, what the old names are now, what is real and what is pending |
| [teams-and-users.md](teams-and-users.md) | Teams and the user manager: pieces, props, events, hooks, the twelve sections, metadata and sensitive rules, stand-ins, stories and tests, what is real and what is pending |
| [organization-applications.md](organization-applications.md) | The applications of an organization in one panel: applications, services and agents, protected APIs, product keys and the access people gave; props, permissions, what is shown once, hooks, stories and tests |
| [organization-roles.md](organization-roles.md) | The roles and permissions of an organization in two layers: the roles of Veripass and the roles and permissions of each application; props, permissions, actions, the review of who administers through a product, hooks, stories and tests |
| [organization-audit.md](organization-audit.md) | The security log of an organization in one panel: the activity with its filters, an entry with its proof, the seals, verifying the chain and exporting it; props, hooks, states, stories and what differs from the boards |
| [organization-verification.md](organization-verification.md) | The verification of an organization in one panel: where the company stands with its six steps, the detail of the decision, the assistant and the level of each person; props, hook, states, stories and what differs from the boards |
| [organization-verification-assistant.md](organization-verification-assistant.md) | The assistant that verifies a company (`VeripassKybWizard`): props, events, texts in `en` and `es`, the seven steps and what stops each one, the guided dialog with the brand banner (`GuidedDialog`), stories, tests and what differs from the boards |
| [guided-dialogs.md](guided-dialogs.md) | The guided dialogs that create an organization and a person: props, steps, what they ask the service, differences from the boards, stories and tests |
| [organization-security.md](organization-security.md) | The security of an organization in one panel: identity providers, domains, directory, two steps and access rules; props, permissions, what an existing connector keeps, hooks, stories and tests |
| [vault.md](vault.md) | The vault and the approval of a sign-in from veripass.me: the personal vault, the vaults of an organization and its teams, the wait of the sign-in screen and the request on the phone; props, events, hooks, states, the crypto format and its audit status, what is provisional, stories and tests |
| [consent-screens.md](consent-screens.md) | The OAuth consent screen: the model it reads, props, views, what it posts, and `VeripassConsentRequest`, the page of a product the provider sends a consent to |
| [organization-switcher.md](organization-switcher.md) | The organization switcher: props, states, the rules of the list and of what the browser remembers, what the service answers about deleted organizations, what changes for a host |
| [styles.md](styles.md) | What the SDK styles and what it takes from the host: the namespaced Bootstrap, the territory of the SDK, the leaks that were closed, and the classes that still depend on the host |
| [security/rotation-before-opening.md](security/rotation-before-opening.md) | What was checked for secrets and vulnerable dependencies before opening the repository, what was found and what is left |

The laboratory where these pieces run against a local backend lives in the client portal:
`reversebytes.veripass.client.webapp/docs/lab.md`. It says how to bring it up, what was seen on
2026-12-18 and what it found. A piece is not finished until it was opened there.

## Where things are

| Folder | What it holds |
|---|---|
| `src/config/` | `configureVeripass`, the sign-in connection, what the transport remembers, and the vault of a protected session |
| `src/services/base/` | `BaseApi` (axios) and the pure functions of the contracts |
| `src/services/<domain>/<module>/` | One class per backend module, with the same names as the backend |
| `src/utils/webauthn.js` | Passkeys in the browser |
| `src/hooks/` | `AuthProvider`, `useAuth`, organization switch, federated sign-in |
| `src/components/` | The components a product mounts |
| `tests/` | `node --test tests/`: only modules whose imports carry the `.js` extension can be loaded |

## Rules this SDK keeps

- A change is retrocompatible and opt-in: a host that changes nothing sends the same requests.
- No component calls `axios`: it goes through a service class.
- The SDK holds no tenant, domain or key. The host gives them with `configureVeripass`.
- Nothing here is a security boundary. What a person may do is decided by the service, by route.
