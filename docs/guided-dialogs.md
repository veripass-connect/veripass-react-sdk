# Guided dialogs: create an organization, create a person

Two dialogs that carry the brand banner on the left (the steps and their progress) and one step at
a time on the right. Both are built on `GuidedDialog`
([organization-verification-assistant.md](organization-verification-assistant.md), "The guided
dialog"). The banner is reserved for these first-time creation flows and for verifying a company:
the other dialogs of the SDK do not carry it.

Boards: 332 to 342 and `Telefono-guia` of the design canvas.

| Component                               | Source                                                                                          | Exported                                                        |
| --------------------------------------- | ----------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| `VeripassOrganizationCreateDialog`      | `src/components/organization/OrganizationCreate/VeripassOrganizationCreateDialog.component.jsx` | yes (same name as before)                                       |
| `useOrganizationCreate`                 | `src/components/organization/OrganizationCreate/useOrganizationCreate.hook.jsx`                 | no                                                              |
| `VeripassUserCreateGuidedDialog`        | `src/components/user/quick-actions/create/VeripassUserCreateGuidedDialog.component.jsx`         | yes                                                             |
| `VeripassUserQuickStandardCreateDialog` | `src/components/user/quick-actions/create/VeripassUserQuickStandardCreate.jsx`                  | yes: now the same component as `VeripassUserCreateGuidedDialog` |

Both are 920 px wide, keep one height on every step and are full screen on a phone, where the
banner gives way to a thin track of the steps.

## Create an organization

`VeripassOrganizationCreateDialog` replaces the 440 px dialog that wrapped the form. The props of
before keep their meaning; `mode`, `defaultCreateApp` and `onInvitePeople` are new and optional.

| Prop                                                                                          | What it does                                                                                                               |
| --------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `open`, `onClose`                                                                             | As before. Nothing is mounted while it is closed, so every opening starts clean                                            |
| `onCreated({ organization, session })`                                                        | Called when the person goes into the organization (not when the service answers)                                           |
| `mode`                                                                                        | `'host'` (default): the name and the organization, ready. `'developer'`: also asks for a first application                 |
| `defaultCreateApp`                                                                            | `true`: the toggle of the first application starts on                                                                      |
| `onInvitePeople({ organization })`                                                            | Shows "Invite people" at the end; called after the person went in                                                          |
| `ui`, `locale`, `apiKey`, `environment`, `organizationForm`, `services`, `onError`, `onEvent` | What `VeripassOrganizationCreate` takes. `ui.hostName` names the product in "Connecting it to {host}" (default `Veripass`) |

### The steps

| Step                                                          | What it shows                                                                                                                           | What stops it                                    |
| ------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| Your organization                                             | Name and identifier, with the live check of the identifier                                                                              | No name; identifier not valid or in use          |
| First application (`developer`, not for a host administrator) | The toggle, the name and the identifier of the application                                                                              | The toggle is on and the application has no name |
| Creating                                                      | The three lines of progress. It cannot be closed                                                                                        |                                                  |
| Ready                                                         | The organization card with "You manage it" and what comes next                                                                          |                                                  |
| Not created                                                   | Why (the service took too long, could not be reached, answered with an error, or the product does not admit it), "Back" and "Try again" |                                                  |

### What it asks the service

| Case                   | Request                                                                                                                      |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| Without an application | `OrganizationManagementService.create({ profile: { display_name, slug } }, { session: true })`                               |
| With an application    | `TenancyProvisioningService.provisionWorkspace({ organization, application, admin: { id } })`, with a timeout of 120 seconds |
| Entering               | `AuthStandardService.switchContext({ target_organization_id })`                                                              |

- The session changes only when the person presses "Enter {organization}", "Invite people" or the
  close button of the last step: then `login` is called, `veripass::organization-created` is sent,
  `onCreated` and `onEvent` are called, the dialog closes and the page reloads unless the host
  cancels the event.
- A `409` goes back to the first step with the identifier marked as in use (also from the step
  of the application in `mode="developer"`). A `403` says the product does not admit creating
  organizations and offers no retry.
- A timeout does not mean nothing was created: the service may finish after the browser stops
  waiting. "Try again" first looks the identifier up (`organizationService.getByParameters`,
  selector `slug`) and, when an organization holds it, asks whether the person is a member of it (`OrganizationMembershipService`, selector `user-id` with `organization_id`). Theirs:
  it is taken as created and the dialog goes on to enter it. Another's: the identifier is in use.
  Free: the request is sent again. When the service cannot tell, the timeout is shown again and
  nothing is sent (`recoverTimedOutCreate` in `organization-flow.js`; the same in
  `VeripassOrganizationStart`). Checked against a running service on 2026-12-20 (below).
- When the organization was created but could not be entered, the last step says to sign in again
  and `onCreated` gets `session: null`.
- A host administrator is not switched: the organization becomes their administrator context, as
  before, and they are not asked for an application.

`VeripassOrganizationCreate` (the form alone) draws the same as before and now reads its rules from
`useOrganizationCreate`.

### Differences from the boards

- A host that does not pass `mode="developer"` gets two steps in the banner, not three: an
  organization inside a product has no application to connect.
- "Invite people" appears only when the host passes `onInvitePeople`: the dialog has nowhere to
  send the person by itself.
- The hint of the identifier says "It is used in links and integrations." and not that it never
  changes: the service lets an administrator change it from the profile of the organization.

## Create a person

`VeripassUserCreateGuidedDialog` (also under its former name `VeripassUserQuickStandardCreateDialog`).

| Prop                                                           | What it does                                                                                                        |
| -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `isOpen`, `onClose`                                            | Nothing is mounted while it is closed                                                                               |
| `organization`                                                 | `{ id, name }`: the person is left a member of it. Without it the dialog only creates the account and has two steps |
| `onCreated(account, { warnings, isNew, failedTeams })`         | Called when the account was created or found                                                                        |
| `onOpenAccount(account)`                                       | "Open their account" at the end. Without it the button is there, off, and says why                                  |
| `sendsSignInEmail`                                             | `true`: a new account gets the link to create its password                                                          |
| `onEvent`, `ui`, `locale`, `services`, `apiKey`, `environment` | As the form                                                                                                         |

### The steps

| Step             | What it shows                                                                                                                      | What stops it                                              |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| Who they are     | Document, first names, last names, email, phone. Leaving the document looks the account up                                         | No document; for a new account, no names or no valid email |
| What they can do | The role in the organization and the teams, with what each chosen team gives. Not shown for an account that already exists         | Nothing: both are optional                                 |
| Review           | What was written, the role and the teams, and what happens with the email                                                          | The service refuses or fails: it says so and stays here    |
| Created          | The person, or the invitation, what could not be done, "Create another" and "Open their account" (only when the account was shown) |                                                            |

- **An account that already exists** keeps it as it is and, with an `organization`, gets an
  invitation to join it (`organizationAdmission.invite`): they become a member when they accept,
  and their role and teams are given then. The dialog learns it two ways. An account the person
  creating can already see is found by its document: its fields are off and are not filled in, and
  of that person the dialog shows the name only, never their email or phone; the review says
  "Review and invite" and its button "Send invitation". An account they cannot see (only in other
  organizations) is told by the service when creating (409, with nothing of the account): the
  invitation goes to the email that was written. Someone already in the organization is told so
  ("is already part of"). Without an `organization` nothing is sent.
- **The role** is one of the roles that reach the whole organization, one per kind
  (`organizationRolesOf`). It starts on the role the organization marks as its default (`member`).
  A role of one application is given from the account of the person, where its application is
  chosen. Under the field, what the role allows, for the six roles every organization is born with
  (`create.guided.roleHints`, written from `ROLE_PERMISSIONS` of the service).
- **The teams** are the ones of the organization that are not deleted. For each chosen team that
  gives roles, a line says which.
- If the roles and the teams cannot be read the step says so (with "Try again", or without it when
  the person is not allowed to see them) and "Continue" still works: the person is created as a
  member.

### What it asks the service

In this order, each one only if the one before went through:

| Request                                                                  | When                                                      |
| ------------------------------------------------------------------------ | --------------------------------------------------------- |
| `userManagement` `primary-national-id`                                   | Leaving the document, and again before creating           |
| `userManagement.create`                                                  | The document has no account the person can see            |
| `organizationAdmission.invite`                                           | The account already exists and there is an `organization` |
| `organizationMembership.create`                                          | The account is new and there is an `organization`         |
| `applicationEntitlement.create`, then `applicationRoleAssignment.create` | A role was chosen and the membership exists               |
| `teamUserMembership.create`, one per team                                | Teams were chosen and the membership exists               |
| `authStandard.emailRecoverPassword`                                      | The account is new and `sendsSignInEmail`                 |

What fails after the account exists does not undo it: the last step lists it
(`CREATE_WARNINGS`: `membershipFailed`, `invitationFailed`, `roleFailed`, `teamFailed`, `emailFailed`)
and `onCreated` receives the same list, with `invitation` (`INVITATION_STATES`: `sent`, `member`, or
`null`). For an account the service did not show, `onCreated` gets only the names and the email
that were written, without an `id`. Events are the ones of the form: `veripass-user-quick-standard::created`
and `::error`.

### Differences from the boards

- The last step does not say the person "shows as invited until they sign in": the service has no
  such state for an account.
- An account that already exists does not show its data in the fields.
- The role field is the simple picker of the family, with what the role allows under it.

## Stories and tests

| What                               | Where                                                                              | How many |
| ---------------------------------- | ---------------------------------------------------------------------------------- | -------- |
| Stories of the organization dialog | `src/stories/organization/VeripassOrganizationCreateDialog.stories.jsx`            | 15       |
| Stories of the person dialog       | `src/stories/user/quick-actions/create/VeripassUserCreateGuidedDialog.stories.jsx` | 14       |
| Rules of the person dialog         | `tests/user-create-flow.test.js`                                                   | 9        |

Checked by hand at 375 px (banner hidden, track shown, fields stacked, no sideways scroll).

## Closing

Escape and a click outside close a guided dialog only while nothing was typed. Once the person wrote
something (a field of the person, the name of the organization) only the close button and "Cancel"
close it, so a slip of the hand loses nothing. After the person or the organization was created,
Escape closes it again.

## Checked against a real service

On 2026-12-19, in the laboratory of the portal (`/client/lab/guided-dialogs`) against a local service
that protects its routes, signed in as an administrator of the organization:

- "Create a person", a new account: the roles are those of the organization (its default one comes
  chosen), the teams are its teams, and the service answered every step: the account, the
  membership, the place in the application, the role, the team and the email to sign in.
- "Create a person", a document that already has an account: only the name is shown, the fields are
  closed, no account is created and no email is sent; the membership, the place in the application
  and the role are given.
- A role that names no application (older data) was offered and came chosen as the default; the
  service could not give it. Such a role is no longer offered (`organizationRolesOf`).
- Escape with something typed no longer closes the dialog; Escape on an empty one does.
- The form `VeripassUserQuickStandardCreate` inside the popup of the portal: the popup sizes itself by
  its content and the root of the form is a size container, so the form was drawn with no width.
  The form now says its width (560 px, less when there is less room).

- "Create an organization", `mode="host"`: `POST /organization/management`, then the session enters
  it (`POST /security/auth/switch-context`). The creator is a member and holds `organization_admin`
  of the portal there; the dialog says "Administras".
- "Create an organization", `mode="developer"`: two steps, the name and a first application, through
  `POST /tenancy/provisioning`, then the session enters it. The service made the organization, its
  project, the application linked to it with its roles, and the creator holds `organization_admin`
  of that application and `member` of the portal, as provisioning documents. The application had no
  organization of its own, so nobody of the organization could change it: KI-99, resolved in the
  service.
- A role the service refuses: the administrator of the organization gave "Propietario", which carries
  permissions she does not hold. The account, the membership and the place in the application were
  made, `POST /user/application-role-assignment` answered 403, and the dialog ended with the account
  created and the warning that the role could not be given.

On 2026-12-20, in the same laboratory, in `enforce`:

- "Create an organization" after a timeout: the browser was made to give up on
  `POST /organization/management` while the service answered 200. The dialog said the service did
  not answer in time and that the organization may exist; "Try again" looked the identifier up
  (`GET /organization/management/slug`), found it theirs and entered it. One request created it and
  only one organization holds the identifier.
- "Create a person", then "Open their account": the portal opened `/client/users/management/{id}`
  of the person just created.
- The domains of the organization at their limit (50): adding one more said "Tu organización llegó
  al máximo de dominios que puede tener. Quita uno para agregar otro." (409 of the service).

Interaction tests in Storybook (`VeripassOrganizationCreateDialog.stories.jsx`): `EscapeClosesWhenEmpty`
and `EscapeKeepsWhatWasTyped`.

## Not verified

- A person created with a refused role is left in the organization with no role at all; the dialog
  says so, and the role is given afterwards from the person's page.
