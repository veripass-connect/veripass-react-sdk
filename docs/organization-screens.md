# Organization screens

**Written: 2026-12-18** (Phase 7). State: programmed, uncommitted, unpublished. Every story passes
in Storybook with a stand-in for the service; two screens ran against a local backend in the
laboratory of the client portal (see "Not verified"). The design was approved by the founder on 2026-12-18 (canvas "Veripass: pantallas
de acceso").

Where a person starts once their account exists: they join an organization, create one, or go on
without one. They share the look of the access family (`VeripassAccessShell`, its fields, buttons
and notices). Source in `src/components/organization/start/`.

## The components

| Component | What it is |
|---|---|
| `VeripassOrganizationStart` | Every step in one component: the three choices, the name of the person when it is missing, the organizations they may join, the form that creates one, the progress while it is created, and the end of each path |
| `VeripassOrganizationInvitation` | The page an invitation email opens (`/auth/invitation?invitation=<token>`). It reads the token of the address and draws the same component on the invitation |
| `VeripassOrganizationCreate` | The form alone, for a product where the person is already signed in. Same props as before, new look, live check of the identifier |
| `VeripassOrganizationCreateDialog` | Creating an organization in the guided dialog, with the brand banner and its steps. Closes itself when the person goes into the organization ([guided-dialogs.md](guided-dialogs.md)) |
| `VeripassTenancyOnboardingManager` | The component hosts already mount. It now draws `VeripassOrganizationStart` and keeps its contract (see "The component of before") |
| `useOrganizationStart` | The steps without the screens, for a host that draws its own |

Texts: `src/components/organization/start/shared/organization.copy.js` (`en`, `es`, `zh`). Pure rules:
`shared/organization-flow.js`. Service: `OrganizationAdmissionService`
(`src/services/security/organization-admission/`).

## The views of `VeripassOrganizationStart`

| View | When | Service calls |
|---|---|---|
| Choices | First. Three radios; the arrow keys move, Enter continues | none |
| Name | The profile has no first name, last name or display name. Asked once, before the first path that needs it | `PATCH user/profile` |
| Organizations to join | "Join my organization". Only the organizations that invited the person or admit the domain of their proved email. Search always; the list scrolls inside | `GET security/admission/joinable`, then `POST security/admission/invitation/accept` or `POST security/auth/join-organization` |
| Invitation | Opened from the email, with the token | `GET security/admission/invitation`, `POST security/admission/invitation/accept` or `.../decline` |
| Create | Name and identifier. The identifier follows the name until the person edits it; the service says while typing whether it is free | `GET organization/management/slug-available` |
| Application | Only with `mode="developer"`: a first application, or none | none |
| Creating | Three lines: created, connected to the host, access prepared | `POST tenancy/provisioning`, then `POST security/auth/switch-context` when the person has a session |
| Ready, joined, alone | The end of each path, with one button that enters | `POST security/auth/register-app` for "alone" |
| Could not, refused, no longer available | A failure with "try again" and the way back; an organization that only takes invited people; an invitation that expired, was answered, was taken back or is for another account | none |

No view reads a status code: `readJoinable`, `readInvitation`, `readJoinAnswer`, `readCreateAnswer`
and `readSlugAnswer` turn an answer into an outcome. An answer that cannot be read is a failure,
never a success.

## Props of `VeripassOrganizationStart`

| Prop | What it does |
|---|---|
| `organization` | `{ name, logoSrc }` of the **product** that mounts the screen (the host). Its name fills the texts; `Veripass` when there is none |
| `user` | The signed-in person, or the partial session a sign-up left. The one of `useAuth()` when it is not given. The id is read from `id` or `identity`; the profile from `payload.profile` |
| `mode` | `host` (default) or `developer`, which adds the application step |
| `ui.theme`, `ui.logo`, `ui.heroImage`, `ui.copy` | As in the access screens |
| `ui.defaultAction` | The choice selected at first: `join`, `create`, `solo`. The names of before are read too (`choose-organization`, `create-organization`, `join-host`) |
| `ui.defaultCreateApp` | Whether the switch of the application step starts on. `true` by default |
| `ui.loginUrl` | Where "Sign in with another account" goes when `onNavigate` is not given. Without either the link is not drawn |
| `locale` | `en` (default) or `es` |
| `invitationToken` | Opens on that invitation |
| `services` | Stand-ins for the services: `admissionService`, `organizationService`, `provisioningService`, `userProfileService`, `authService`, `membershipService` (asked only after a create timed out). When given, all of them are taken from it |
| `apiKey`, `environment` | As in every component |
| `onNavigate(target, event)` | Called instead of following a link: `sign-in`, `invite-team`, `verify-organization`. The two options of the "ready" view are drawn only when the host handles them |
| `onDone({ kind, result, session, organization })` | Called when the person presses the button that enters. `kind` is `created`, `joined` or `solo`. `session` is the session the service opened, already given to `useAuth().login`, or `null` when the person must sign in again |

### Mounted by the sign-up (2026-12-18)

`VeripassAccessSignUp` with `afterSignUp="organization"` draws this screen in its own card once the
account is opened, with the account as `user`, the same theme, logo and image, and whatever the
host puts in `organizationProps`. The product no longer needs a route of its own for this step.
The one-use ticket of the sign-up is what the calls of this screen go out with, so the person must
finish it in the same visit; whoever leaves comes back through the sign-in, where an account
without an organization is led here by the host as before. With `afterSignUp="enter"` the sign-up
skips this screen and takes the "continue without an organization" path by itself.

## The component of before

`VeripassTenancyOnboardingManager` keeps its props (`ui`, `organization`, `user`, `onEvent`,
`services`, `mode`, `environment`, `apiKey`) and adds `locale` and `onNavigate`. A host that raises
the SDK version sees the new screens without changing a line; it must look at them once.

| Before | Now |
|---|---|
| Four events along the flow | One: `veripass-tenancy-onboarding::all-set/continue`, with `{ result, session }`, when the person presses the button that enters. `result` keeps the shape of each path: `{ organization, application }` after creating, `{ organization: { id }, applicationRoleAssignment, organizationMembership }` after going on alone, `{ organizationId, organization }` after joining |
| `veripass-tenancy-onboarding::all-set/go-dashboard` | No longer sent: the final view has one button. A host that listened to both loses nothing |
| A countdown that entered by itself (`countdownSeconds`) | Removed: the approved design has none. The prop is ignored |
| The list of **every** organization of the directory, to join any | Only the organizations the person may join (see the backend's `organization-admission.md`) |
| State kept in `localStorage` (`veripass::tenancy-onboarding::state`) and in `#view=` | What the person typed is kept in `sessionStorage` for the tab, tied to that person, and dropped at the end. The old key is removed when the component mounts. `#view=create-organization` and `#view=choose-organization` still open those views; nothing is written to the address |
| Texts by flat keys (`hubSubtitle`, `createTitle`, `backLabel`...) | The same keys are still read and mapped onto the new texts. `ui.copy` also takes the new shape (`{ hub: { title } }`), which wins |
| Without a session at the end, the partial session of the sign-up was dropped from `localStorage` | The same |

The step components of before (`VeripassTenancyHub`, `...CreateOrganization`,
`...CreateApplication`, `...ChooseOrganization`, `...AllSet`, `VeripassSlugInput`,
`VeripassSelectableCard`) are still exported and unchanged. Nothing in the SDK draws them any more:
they are deprecated and leave in the next major version.

`VeripassOrganizationCreate` and its dialog keep `apiKey`, `environment`, `organizationForm`,
`onCreated`, `onError`, `onEvent`, `onCancel`, the events `veripass-organization-create::created`
and `::failed`, and the window event `veripass::organization-created`. New: `locale`, `services`.
The old `ui.copy` keys `createTitle`, `createSubtitle`, `submitLabel`, `cancelLabel` and
`slugInfoText` are read. A failure now shows a text of the SDK, not the message of the service;
`onError` still receives the answer.

## Rules these screens keep

- The session token is never written by these screens: a session the service opens goes to
  `useAuth().login`, which stores it as the host configured (see `session.md`).
- The draft in `sessionStorage` holds the choice and the two forms, never a token, and is not shown
  to another person who uses the same tab.
- The token of an invitation is read from the address and sent only to the service.
- An identifier is checked while typing, but the form also sends when the check cannot be read:
  the service decides again when it creates.
- A load asked twice (a list, an invitation) shows only the last answer.

## The link "it was not me"

The emails that tell a person about a new device or a changed password carry a link to
`<new-password page>?protect=<token>`. `VeripassAccessNewPassword` reads it: it calls
`POST security/password/protect`, which closes every session of the account, and goes on to the
form with the one-use token of the answer. A host needs no new route. The service sends that email
only to accounts of hosts that set `rememberDevice: true` (see `transport.md`). Texts added:
`newPassword.protecting`, `.protectedNotice`, `.protectFailedTitle`. These three states were not on
the approved canvas.

## What a host must do

1. Route `/auth/invitation` to `VeripassOrganizationInvitation` (the path is
   `security.links.invitation` of the service). A person who is not signed in signs in first and
   comes back: the component does not do that trip.
2. Keep its new-password route where `security.links.newPassword` points.
3. Look at the onboarding once after raising the version.

## Stories and tests

| Where | What |
|---|---|
| `src/stories/organization/start/VeripassOrganizationStart.stories.jsx` | 35 stories with interaction tests: the choices and the keyboard; the name first; lists of 1, 5 and 50 organizations, none, and a list that did not load; joining by domain, by invitation, refused, failed then retried; the identifier from the name, in use, not valid; creating, created with and without a session, timed out, taken while sending; with and without an application; alone; the invitation from the email accepted, declined, gone, for another account, not opened; Spanish; the brand of the host |
| `src/stories/organization/onboarding/tenancy/manager/` | 6 stories that hold the contract of before: the event and its payload on each path, the old texts, the timeout |
| `src/stories/organization/VeripassOrganizationCreate.stories.jsx` | 11 stories: the old form (unchanged) and the old manager |
| `src/stories/organization/VeripassOrganizationCreateDialog.stories.jsx` | 17 stories of the dialog: the name, the identifier in use, cancel, Escape when empty and with something typed, creating and going in, in English, while it is created, inviting people afterwards, closing when ready, with and without a first application, failing and trying again, a product that does not admit it, the identifier taken meanwhile, created but not entered, for an administrator of the host |
| `src/stories/auth/access/VeripassAccessRecover.stories.jsx` | 3 more for "it was not me" |
| `tests/organization-flow.test.js` | 26 tests of the pure rules and of the texts (every text in both languages with the same marks), the recovery after a timeout and the texts of the branding |

`organization-start.fixture.js` stands in for the services by props; no story goes to the network.
Checked at 1140 px and at 375 px: no horizontal scroll.

## Not verified

- **Against a running service**, on 2026-12-18 in the laboratory of the client portal (`reversebytes.veripass.client.webapp/docs/lab.md`):
  the choice of how to start and an invitation whose token does not exist ("no longer available").
  Joining, creating an organization and a real invitation were not run.
- **An invitation needs a session.** The service answers 401 to a visitor and the screen then says
  "we could not open the invitation". The host sends a visitor to its sign-in and back before it
  mounts the component, as the client portal does.
- **A host.** Sommatic, Link Loom Cloud and Mi Retail mount `VeripassTenancyOnboardingManager`;
  none was opened with this version.
- **The return after sign-in to an invitation.** The component assumes a signed-in person.
- **A screen reader.** Roles, names and focus are asserted in the stories; nobody listened to them.

## Not built

- The list of invitations an administrator sent, and the form that invites: Phase 8, in the portal.
  The service routes exist.
- "Invite your team" and "Verify your company" only call `onNavigate`.
- The SDK does not send `x-veripass-locale`; the service falls back to `Accept-Language`.
