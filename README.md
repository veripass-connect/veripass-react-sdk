# @veripass/react-sdk

The React components and hooks of Veripass. A product mounts them to sign people in, manage their
organization and verify who they are, and they talk to the Veripass service for it.

## How it fits in Veripass

Veripass is an identity service: one identity per person, across organizations, with access decided
by context, role and risk. It is split into pieces:

| Piece | What it does |
|---|---|
| Veripass service (backend) | Issues and checks identities, sessions, permissions and verifications. It decides what a person may do, route by route |
| **This SDK** | The screens a product mounts: access, organization, account security, verification of people and companies, teams, applications, audit, vault |
| veripass.me | The personal app of a person: their public profile, Present, their security and their vault. Built on this SDK |
| Client portal | The corporate app: organizations, teams, members, roles, connectors, policies, audit. Built on this SDK |
| Browser extension | Fills and saves passwords of the vault on other sites. Reuses the vault cryptography of this SDK |

The SDK holds no tenant, domain or key: the host gives them. Nothing in it is a security boundary;
the service decides, and the SDK shows what the service answers.

## Install

```bash
npm install @veripass/react-sdk
```

Peer dependencies, installed by the host:

| Package | Versions |
|---|---|
| `react` | 17, 18 or 19 |
| `react-dom` | 17, 18 or 19 |
| `react-router-dom` | 5, 6 or 7 (optional) |

The SDK brings its own MUI 6, Bootstrap styles namespaced to the SDK, and `@link-loom/react-sdk`.

## Minimal integration

Point the SDK at the service once, wrap the routes that need a session in `AuthProvider`, and mount
a screen:

```jsx
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider, VeripassAccessSignIn, configureVeripass, useAuth } from '@veripass/react-sdk';

configureVeripass({
  baseUrl: import.meta.env.VITE_APP_SERVICE_VERIPASS_URL, // the Veripass service
  apiKey: import.meta.env.VITE_APP_VERIPASS_API_KEY, // the publishable key of your product
  authContract: 'v2', // every call carries the person; needed once the service enforces its routes
});

function Home() {
  const { logout } = useAuth();
  return <button onClick={() => logout()}>Sign out</button>;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/auth/login" element={<VeripassAccessSignIn redirectUrl="/home" />} />
          <Route path="/home" element={<Home />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
```

`AuthProvider` sends a visitor without a session to `/auth/login` (`loginPath`). It lets a few
default paths through (`/auth/login`, `/auth/signup`, `/auth/logout`, `/auth/callback`,
`/setup/workspace`); add the others a visitor must reach, such as a recover-password page, with
`publicPaths`. `VeripassAccessSignIn` shows only the ways of signing in that the
person's organization allows, then calls `useAuth().login` and goes to `redirectUrl`. The
configuration keys and what each one changes are in [docs/transport.md](docs/transport.md); where
the session lives in the browser is in [docs/session.md](docs/session.md). To take the person back to
the page they asked for before signing in, use `consumeReturnTo()`
([docs/session.md](docs/session.md#going-back-to-the-page-somebody-asked-for)).

## Languages and themes

**Languages.** Every screen speaks English, Spanish and Simplified Chinese. Pass the host's language
in `locale` (`en`, `es`, `zh`; tags such as `es-CO` or `zh-CN` work too, and any other language
reads English) and replace any text with `ui.copy`, by the keys of the screen's `*.copy.js`.
`tests/copy-parity.test.js` fails when a text file lacks a key or a `{placeholder}` in one of the
three languages. The vault's recovery words stay in the language the phrase was made in: a Chinese
screen shows the English word list.

**Light, dark and system.** The SDK follows the host: it reads no setting of its own. When the host
puts `data-bs-theme="dark"` on `<html>` (`@link-loom/react-shell` does it for dark, and for
"system" when the device is dark), every screen takes the host's Link Loom tokens (`--ll-text-*`,
`--ll-bg-*`, `--ll-border*`, `--ll-link`), or Veripass's own dark scale in a host without them. In
light, and in a host without a dark mode, every colour stays as it was. The host's brand still comes
through `ui.theme` as hex: pass a light brand in dark if the screens should keep contrast. How the
colours are written is in [docs/styles.md](docs/styles.md#light-dark-and-system).

## Storybook

```bash
npm run storybook          # http://localhost:6006
npm run build-storybook    # static build in storybook-static/
```

The stories live in `src/stories/` and run every screen against stand-in services, without a
backend. Many stories have a `play` function that drives the screen; they run when the story is
opened. There is no headless runner for them in this repository yet.

## Tests

```bash
npm ci
node --test tests/
```

The unit tests use the Node test runner, with no browser. On Node 26 all of them run; on Node 20, 5
cross-checks against the native ML-KEM and Argon2id of Node 26 are skipped. (`npm test` passes a
glob that Node 20 does not expand, so call `node --test tests/` directly.)

## Build

```bash
npm run build   # namespaced Bootstrap CSS, then rollup into dist/
```

`rollup.config.cjs` reads `.env` and writes three service addresses into the bundle
(`VERIPASS_PRODUCTION_SERVICE_URL`, `VERIPASS_DEVELOPMENT_SERVICE_URL`, `VERIPASS_LOCAL_SERVICE_URL`).
They are addresses, not secrets; nothing else from `.env` reaches `dist/`.

## Documentation

| Where | What |
|---|---|
| [docs/README.md](docs/README.md) | Index of the SDK documentation: one document per family of components, plus transport, session, passkeys and styles |
| [docs/transport.md](docs/transport.md) | Configuration, contracts, what the SDK keeps in the browser, failures |
| [docs/vault.md](docs/vault.md) | The vault, its cryptography and its audit status |
| [docs/security/rotation-before-opening.md](docs/security/rotation-before-opening.md) | What was checked for secrets before opening the repository |
| [CONTRIBUTING.md](CONTRIBUTING.md) | How to work on the SDK, the checks a change must pass, and CI |
| [SECURITY.md](SECURITY.md) | How to report a vulnerability |

## Component notes

## Tenancy onboarding

`VeripassTenancyOnboardingManager` takes a new account into an organization: join the host, choose an organization or create one. Its `mode` says who is onboarding:

- **`mode="host"`** (default): the person uses the host product of the `api-key`. Creating an organization is the last step: it is created right away, the person becomes its administrator and a member of the host, and receives the host's `creator` access profile in it. No application is created.
- **`mode="developer"`**: the person builds a product on Veripass. After the organization comes the application step (`ui.defaultCreateApp`), which explains what an application is and generates its API keys.

```jsx
<VeripassTenancyOnboardingManager
  mode="host"
  organization={{ name: 'Virtual Capital of America', logoSrc, slogan }}
  ui={{ title, theme, copy }}
  user={user}
  apiKey={apiKey}
  environment={environment}
  onEvent={handleOnboardingEvent}
/>
```

Copy keys (`ui.copy`), all optional with English defaults:

| Step | Keys |
|---|---|
| Any | `stepIndicator` (`'STEP {current} OF {total}'`), `backLabel`, `backToSetupLabel`, `securityFooter`, `slugAutoBadge` |
| Create organization | `createTitle`, `createSubtitle`, `createHostNotice` (`'Your organization will use {host}.'`, host mode), `nameLabel`, `namePlaceholder`, `orgSlugLabel`, `orgSlugPrefix` (hidden in host mode unless given), `slugPlaceholder`, `orgSlugInfoText`, `slugAutoText`, `slugCheckingText`, `submitLabel` (developer mode), `createSubmitLabel` / `createSubmitLoadingLabel` (host mode), `createProvisioningSteps` |
| Hub | `hubSubtitle`, `hubJoinTitle`, `hubJoinSubtitle`, `hubCreateTitle`, `hubCreateSubtitle`, `hubChooseTitle`, `hubChooseSubtitle`, `hubContinueLabel` |
| Join the host | `joinTitle` (`'Joining {host}...'`), `joinSubtitle`, `joinModeTitle`, `joinModeSubtitle`, `joinProvisioningSteps`, `joinLoadingLabel`, `joinSuccessLabel` |
| Choose organization | `chooseTitle`, `chooseSubtitle`, `chooseFilterPlaceholder`, `chooseLoadingText`, `chooseNoMatchText`, `chooseEmptyText`, `chooseMemberLabel`, `chooseHelpText`, `createNewLabel` |
| Complete profile | `completeProfileTitle`, `completeProfileSubtitle`, `firstNameLabel`, `firstNamePlaceholder`, `lastNameLabel`, `lastNamePlaceholder`, `displayNameLabel`, `displayNamePlaceholder`, `displayNameHelperText`, `completeProfileSubmitLabel`, `completeProfileSavingLabel` |
| Errors | `errorViewTitle`, `errorViewSubtitle`, `errorViewErrorTitle`, `errorViewErrorBody`, `errorRetryLabel`, `errorTimeoutTitle`, `errorTimeoutMessage`, `nameAndSlugRequiredText` |
| All set | `allSetTitle`, `allSetSubtitle`, `allSetRedirectText`, `allSetActiveBadge`, `allSetCountdownLabel`, `allSetContinueLabel`, `allSetDashboardLabel`, `allSetSupportText`, `allSetSupportLinkLabel`, `allSetSupportHref` |
| Create application (developer mode) | `createAppTitle`, `createAppSubtitle`, `createAppToggleTitle`, `createAppToggleSubtitle`, `createAppExplanation`, `appNameLabel`, `appNamePlaceholder`, `appSlugLabel`, `appSlugPrefix`, `appSlugPlaceholder`, `appSlugInfoText`, `createAppSubmitLabel`, `createAppSubmitLoadingLabel`, `createAppProvisioningSteps` |

The previous shared keys (`slugLabel`, `slugInfoText`, `slugPrefix`, `provisioningSteps`, `ui.primaryActionLabel`) still work as fallbacks.

## Organization switcher and organization creation

`VeripassOrganizationSwitcher` works with no props: it reads the session, remembers the connection (base URL, api-key, environment) used at sign-in, and opens its own "Create organization" dialog. A host that wants to replace the dialog passes `onCreateOrganizationClick`.

```jsx
<VeripassOrganizationSwitcher />
```

`VeripassOrganizationCreate` (page, drawer or any container) and `VeripassOrganizationCreateDialog` (modal) are the same flow: name and slug (suggested while typing, editable, availability checked), creation by the signed-in person, and the new organization becomes their active context. Props: `apiKey`, `environment`, `ui`, `onCreated`, `onError`, `onEvent`.

### Events for the host

The SDK announces changes with cancelable DOM events on `window`. The host implements nothing of Veripass; it only reacts.

| Event | `detail` | When |
|---|---|---|
| `veripass::organization-created` | `{ organization, session }` | An organization was created (`session` is `null` for a host administrator, who is not switched). |
| `veripass::organization-switched` | `{ organization, session }` | The active organization changed (`organization` is `null` when an administrator returns to Global). |

```js
window.addEventListener('veripass::organization-created', (event) => {
  event.preventDefault(); // the host handles navigation: the SDK will not reload the page
  startOnboarding(event.detail.organization);
});
```

Without `preventDefault()` the SDK reloads the page after a switch, so the host reloads its data under the new organization. The names are exported as `VERIPASS_ORGANIZATION_EVENTS`.

### Host administrator context

A person who administers the host organization sees two modes in the switcher: **Global** (everything, as before) and **Fixed context** (work inside one organization, chosen from a searchable list of every organization of the host; creating an organization fixes the context to it). The administrator keeps their own identity; entering and leaving a context is audited.

The context lives in memory only (a reload returns to Global). Hosts read and set it with `useAdminContext()`:

```js
const { isAdmin, adminContext, setAdminContext, clearAdminContext } = useAdminContext();
// adminContext: { organization_id, identity, slug, display_name } | null
```

`getContextAsHeaders()` adds `x-veripass-admin-context-organization` while a context is fixed, so the host can forward it to its backend, which verifies it through `session/introspect` (`admin_context.valid`).

## Business verification (KYB)

`VeripassKybWizard` lets an administrator verify their business. Veripass decides the level automatically, with no human review:

| Level | Meaning |
|---|---|
| `unverified` | The core data is incomplete. |
| `basic` | Registered, **not verified by Veripass**: core data only. It can operate with the low limits the host sets (the case of informal businesses). |
| `verified` | Core data plus the country's documents and the beneficial owners. |

Steps: Your company · Where it is · What it does · Who represents it · Owners · Documents · Review. Any step can be skipped ("I'll do it later"); skipping never blocks. Every change is saved automatically and the wizard resumes at the first pending step. Field names, the tax ID, the legal forms, the documents and the beneficial owner threshold come from the country pack Veripass serves (United States and Colombia today). The activity uses ISIC Rev. 4 (exported as `ISIC_SECTIONS`, `ISIC_DIVISIONS`, `searchIsicDivisions`).

```jsx
<VeripassKybWizard
  mode="dialog"            // or "page" (default)
  open={open}
  onClose={() => setOpen(false)}
  organizationId={organizationId}
  user={signedInUser}       // prefills the legal representative when the case has none
  defaultCountryCode="CO"   // used when the organization has no country yet
  locale="es"               // picks the pack labels; copy comes from ui.copy
  onEvent={({ action, payload }) => {}}
  ui={{ theme: { brandPrimary: '#193796' }, copy: spanishCopy, compact: false, showShell: true }}
/>
```

Other props: `initialStep` (`company` … `review`), `autosaveDelay` (ms, default 900), `apiKey`, `environment`, `services` (`{ verification }`, an `IdentityVerificationService`-shaped object, used by the stories). Every visible text is a `ui.copy` key with an English default (`KYB_WIZARD_DEFAULT_COPY`); `ui.copy.checks` holds one message per engine check code.

Calls (session + api-key) go through `IdentityVerificationService`: `getCountryPacks()`, `getCurrent({ organizationId })`, `saveStep({ organizationId, step, data, skipped })`, `uploadDocument({ organizationId, file, kind })` (`/storage/file/upload/single`) and `submit({ organizationId })`.

Events on `window` (`VERIPASS_VERIFICATION_EVENTS`), both with `detail: { organization_id, status, level, checks }`:

| Event | When |
|---|---|
| `veripass::verification-submitted` | The case is sent to Veripass. |
| `veripass::verification-decided` | Veripass decided the level. |

`onEvent` receives `{ action, namespace: 'veripass-kyb-wizard', payload }` for `loaded`, `step-changed`, `step-saved`, `step-skipped`, `document-uploaded`, `submitted`, `decided` and `closed` (`KYB_WIZARD_ACTIONS`).

`VeripassOrganizationVerificationStatus` shows the level (`profile.verification_level`, else `is_verified`) and, with an `onVerify` prop, offers "Verify" (unverified) or "Raise level" (basic). `veripassVerificationLevelOf(organization)` returns the level.

## Person verification

`VeripassPersonVerification` verifies the identity of the signed-in person in four steps (data, document, face, result), as a dialog (`isOpen`, `onClose`) or in the page. Where a document cannot be read or a face enrolled it ends in "identified", never in "verified".

| Piece | What it is |
|---|---|
| `VeripassPersonVerificationCard`, `VeripassPersonVerificationBanner`, `VeripassPersonVerificationButton` | The level of the signed-in person and the way into the assistant |
| `VeripassPersonVerificationSeal` | The level in a line of a list (`level` or `entity`); it asks nothing |
| `VeripassFaceCapture`, `VeripassVoiceEnrolment` | Enrol the face or the voice on their own |
| `VeripassPersonVerificationPhone` | The page a host mounts on the route it gives as `continueUrl`, for the step continued on a phone |
| `VeripassBiometricChallenge` | Confirms a delicate action with the face or the voice: `onPassed({ challengeId, modality })` |
| `VeripassSignaturePad` | A handwritten signature as strokes: `onUse({ strokes })` |
| `VeripassSecurityBiometrics` | "Face and voice" of the account security (already inside `VeripassAccountSecurity`) |

Common props: `locale` (`en`, `es`, `zh`), `ui.theme.brandPrimary`, `ui.copy`, `apiKey`, `environment`, `onEvent({ action, namespace: 'veripass', payload })`. Details in `docs/person-verification.md`.

## Teams and people

| Piece | What it is |
|---|---|
| `VeripassTeamManagementList` | The teams of the organization: search, create, and the record of a team (members and data). `readOnly` keeps every action in place, off, with its reason |
| `VeripassMyPrincipalTeamList` | The card "My team" of the signed-in person |
| `VeripassUserManager` | The account of a person in twelve sections chosen by the hash (`#overview` … `#settings`). Pages of the host are asked through `onNavigate(target, userId, detail)`. On the own account, "Verification" is the verification card with the way into the assistant. The look of its panel (elevation, radius, colours) is `ui.card` |
| `VeripassUserQuickStandardCreate`, `VeripassUserQuickStandardCreateDialog` | Create a person by document; an existing account is found, not duplicated. Events `veripass-user-quick-standard::created` / `::error` |
| `VeripassQuickUserPreview`, `VeripassQuickUserPreviewDialog` | The quick view of a person; `onNavigate('account', id)` opens the account |
| `VeripassAssignAccessProfile` | Gives a person the roles of an access profile. Events `veripass-assign-access-profile::assigned` / `::error` |
| `VeripassUserProfileView` | The person card; `onNavigate('profile-edit', id)` |

Details in `docs/teams-and-users.md`.

## Contributing and security

Read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a pull request. Report vulnerabilities
privately, as [SECURITY.md](SECURITY.md) explains, never in a public issue. Everyone taking part
follows the [Code of Conduct](CODE_OF_CONDUCT.md).

## License

`package.json` declares **Apache-2.0** and [LICENSE](LICENSE) holds the Apache License 2.0 text.
**This is a draft:** the license of the open repository is pending the review of the maintainers'
lawyer and may change before the repository is opened.
