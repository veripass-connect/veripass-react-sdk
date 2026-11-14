# @veripass/react-sdk

## Description

The @veripass/react-sdk is a collection of React-based UI components designed to aid in the development of web applications. This library includes a variety of user interface elements ranging from simple alerts and spinners to more complex components like document viewers and data grids, providing developers with essential tools to create intuitive and engaging user interfaces.

## Installation

Install the library in your project with the following command:

> npm install @veripass/react-sdk

## Components

- **VeripassStandardSignin**: A React component designed to handle user authentication via email and password to create an intuitive sign-in experience.


For more details on each component, including usage and configuration options, please refer to the full documentation.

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

## Development

### Requirements

> npm install -g sass

### Compile

> sass src/styles/_bootstrap-namespaced.scss src/styles/bootstrap-namespaced.css;npm run build

### Debug with Storybook

> npm run storybook

### Publish

⚠️ Compile first!

> npm version patch;npm publish

## Documentation

For detailed information on each component, including the props they accept and the events they emit, refer to the comprehensive documentation provided with the library.

## Contributions

Contributions to the library are welcome. If you wish to contribute, please review the contribution guidelines provided in the repository.

## License

This project is licensed under the Apache License. For more details, see the LICENSE file in the repository.
