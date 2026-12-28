# Teams and the user manager

**Written: 2026-12-18.** It describes what is in the source today. What is not built or could not be
verified is at the end.

The family has two halves that share one set of elements, hooks and conventions:

- **Teams**: the list of the teams of an organization, the dialog that creates one, the record of a
  team (members and data) and the card "My team".
- **People**: the account of a person in twelve sections (`VeripassUserManager`), the quick ways to
  create a person, to look at one and to give one an access profile, and the person card.

Everything is drawn with namespaced Bootstrap classes, MUI components and `sx`. Nothing in the family
holds an address of a host: a page of the host is asked for through `onNavigate`, and what leads to
one is drawn only when the host gave that way.

## What a product mounts

| Name                                   | File                                                                                      | What it is                                                                                                                                                                  |
| -------------------------------------- | ----------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `VeripassTeamManagementList`           | `src/components/team/team-management/list/VeripassTeamManagementList.jsx`                 | The teams of the organization: search, create, open one                                                                                                                     |
| `VeripassMyPrincipalTeamList`          | `src/components/team/team-management/preview/VeripassMyPrincipalTeamList.jsx`             | The card "My team": the team of who looks and its people                                                                                                                    |
| `VeripassUserManager` (default export) | `src/components/user/user-management/manager/VeripassUserManager.component.jsx`           | The account of a person, in twelve sections chosen by the hash of the address                                                                                               |
| `VeripassUserQuickStandardCreate`      | `src/components/user/quick-actions/create/VeripassUserQuickStandardCreate.jsx`            | "Create a person" as a form                                                                                                                                                 |
| `VeripassUserCreateGuidedDialog`       | `src/components/user/quick-actions/create/VeripassUserCreateGuidedDialog.component.jsx`   | "Create a person" as the guided dialog, with its role and its teams ([guided-dialogs.md](guided-dialogs.md)). `VeripassUserQuickStandardCreateDialog` is the same component |
| `VeripassQuickUserPreview`             | `src/components/user/quick-actions/preview/VeripassQuickUserPreview.jsx`                  | The quick view of a person as a card                                                                                                                                        |
| `VeripassQuickUserPreviewDialog`       | same file                                                                                 | The same view as a dialog (new name, exported from `src/index.js`)                                                                                                          |
| `VeripassAssignAccessProfile`          | `src/components/user/quick-actions/assign-access-profile/VeripassAssignAccessProfile.jsx` | Gives a person every role of an access profile                                                                                                                              |
| `VeripassUserProfileView`              | `src/components/user/profile/VeripassUserProfileView.jsx`                                 | The person card: name, verification, document end, phone, public link                                                                                                       |

Every piece takes the same five props besides its own:

| Prop       | What it does                                                                                                               |
| ---------- | -------------------------------------------------------------------------------------------------------------------------- |
| `ui.theme` | The accent and the colours (`accessThemeOf`). Default accent `#101C42`                                                     |
| `ui.copy`  | Any text to replace, with the shape of `TEAM_COPY[locale]` or `USER_MANAGER_COPY[locale]`                                  |
| `locale`   | `en` (default) or `es`; `es-CO` is `es`, anything else is `en`                                                             |
| `services` | Stand-ins of the services, for tests and stories. Any it leaves out is the real one, built with `apiKey` and `environment` |
| `onEvent`  | Called with `{ action, namespace: 'veripass', payload, error }`                                                            |

## Teams

### `VeripassTeamManagementList`

| Prop                                                           | Default          | What it does                                                                                                                                                               |
| -------------------------------------------------------------- | ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `readOnly`                                                     | `false`          | Nothing can be created or changed. "Create a team", the role of a member, "Remove", "Add a person", "Save" and "Delete the team" keep their place and say why they are off |
| `organization`                                                 | from the session | `{ id, name }`, when the host knows it better than the session                                                                                                             |
| `readOnlyAccess`                                               | as `readOnly`    | The roles a team gives cannot be changed. The service asks `members.manage` to give a role to a team and `teams.manage` for the rest, so a host that knows both sets each  |
| `isFramed`                                                     | `true`           | Draws the page behind. False when the host already gives one                                                                                                               |
| `apiKey`, `environment`, `services`, `ui`, `locale`, `onEvent` |                  | As above                                                                                                                                                                   |

States: loading (a table marked `aria-busy`), the list, no teams, nothing found by the search, the
organization could not be read, "you cannot see the teams" (403), no organization in the session.

The list has a column "Access" that counts the roles each team gives ("No access", "1 role",
"N roles"); it is hidden on a phone.

The row of a team opens its record, a dialog of one size with three tabs:

- **Members**: the leader first, then by name. Each row has the role (an autocomplete with "Leader"
  and "Member") and "Remove". "Add a person" opens a list of the directory of the organization where
  who is already in the team is marked, not hidden. Removing asks first. When the team gives roles, a
  notice says what a person who enters receives, the dialog that removes a person names what they
  lose, and a 403 on "Add" says the team gives more than who adds holds.
- **Access**: the team as a security group. The roles the team gives to its members, each with
  where it applies (the whole organization, or its application and project), "What it allows" (opens
  in place, the same permissions the user manager shows) and "Remove" (asks first and says how many
  people stop having it). "Add a role" is an autocomplete of the roles of the organization where the
  ones the team already gives are marked, not hidden. The service refuses a role that allows more
  than who gives it holds (403): the tab says so and names the role. The client cannot know it
  beforehand, so the option carries no warning.
- **Data**: name, description and state (active, inactive, archived). The identifier is shown and is
  not editable. "Delete the team" asks first and, when the team gives roles, names what its people lose.

"Create a team" is a dialog with the name, the identifier, the description and its first members
(an autocomplete of the directory that takes several). The identifier is suggested from the name until the
person writes one; it must be lowercase letters, numbers and hyphens, and free among the teams the
list already has.

Removed props: `entityManagementUrl` and `isPopupContext` are no longer read (the list no longer
links to a page of the host and no longer draws the Veripass logo).

### `VeripassMyPrincipalTeamList`

Takes `organization`, `viewer` (`{ ids, isAdmin }`, when the host knows who looks better than the
session) and the five common props. It shows the first team any id of the person belongs to, its
leader and its first four people, with "See all N" to open the rest in place. A person in several teams picks which with an
autocomplete. `ui.showLogo` is no longer read.

### Events (`TEAM_EVENTS`)

| Action                               | Payload                             |
| ------------------------------------ | ----------------------------------- |
| `veripass-team::created`             | the team as the service answered it |
| `veripass-team::updated`             | `{ id, ...what changed }`           |
| `veripass-team::deleted`             | `{ id }`                            |
| `veripass-team::member-added`        | `{ team_id, user_id }`              |
| `veripass-team::member-removed`      | `{ team_id, user_id }`              |
| `veripass-team::member-role-changed` | `{ team_id, user_id, role }`        |
| `veripass-team::role-given`          | `{ team_id, role_id }`              |
| `veripass-team::role-removed`        | `{ team_id, role_id }`              |

### Hook and pure modules

- `useTeams({ services, organizationId, locale })` in `src/components/team/shared/useTeams.hook.jsx`
  answers `{ state, accessState, rows, people, reload, createTeam, saveTeam, deleteTeam, addMember, changeRole, removeMember, roleOptionsOf, giveRole, takeRole, loadPermissions }`.
  It reads seven lists once (`team-management`, `team-user-membership` and `team/role-assignment` by
  `organization-id`, `user-management` by `directory`, and the roles, applications and projects of the
  organization) and joins them in memory: opening a team asks for nothing more. A row carries
  `roles`, what the team gives. When the roles cannot be read `accessState` says so and the rest of
  the list still works.
- `team-flow.js`: roles, statuses, events, `slugOf`, `teamRowsOf`, `membersOf`, `candidatesOf`,
  `validateTeam`, `myTeamsOf`, `teamChangesOf`, `teamRolesOf`, `roleOptionsOf`, `givenTextOf`,
  `listTextOf`.
- `TeamRoleAssignmentService` (`src/services/team/relationships/team-role-assignment/`): `getByParameters`,
  `create({ team_id, role_id, organization_id })`, `delete({ id })` on `/team/role-assignment`.
- `team.copy.js`: `TEAM_COPY` and `teamCopyOf({ locale, copy })`.

## The user manager

### Props

| Prop                                  | Default                         | What it does                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| ------------------------------------- | ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `userId`                              |                                 | The account to show: its id or its identity. It is read by `id` and, when that finds nothing, by `identity`                                                                                                                                                                                                                                                                                                                                                  |
| `apiKey`, `environment`               | `''`, `'production'`            | For the real services                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `onNavigate`                          | `null`                          | Called with `(target, userId, detail)`. Targets (`NAVIGATION_TARGETS`): `users` (back to the list), `organizations`, `devices`, `contract-sign` (`detail.contractId`). Without it none of those is drawn                                                                                                                                                                                                                                                     |
| `contractSignPath`                    | `''`                            | The page of the host where a contract is signed or read. The manager goes to `{contractSignPath}/{contractId}?return_path=…` through the router. Without it `onNavigate('contract-sign')` is used; without both, "Sign" and "View" are off and say why                                                                                                                                                                                                       |
| `locale`, `ui`, `services`, `onEvent` |                                 | As above                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `renderVerification`                  | `null`                          | Draws the section "Verification" instead of what the manager shows. Called with `{ account, isOwn, level }`                                                                                                                                                                                                                                                                                                                                                  |
| `verificationContinueUrl`             | `''`                            | The page of the host that mounts `VeripassPersonVerificationPhone`, so the face step of the own verification can be continued on a phone                                                                                                                                                                                                                                                                                                                     |
| `ui.card`                             |                                 | The look of the panel. See "The look of the panel"                                                                                                                                                                                                                                                                                                                                                                                                           |
| `personalPortalUrl`                   | `'https://me.veripass.com.co'`  | The portal where a person manages their own Veripass account. The button "My Veripass" of the header opens the person's own page there (`/{username}`), in another tab, on the own account only; not when the host is that portal. With no username, or when the host gives a path, it opens the address as given. The default is the production portal, the only one there is: a host of another environment passes its own or `''`. `''` does not offer it |
| `viewer`                              | from the session                | `{ ids, isAdmin }`                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `organization`                        | from the session                | `{ id, name }`                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `canEdit`                             | owner or platform administrator | Overrides who may change the account                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `canManageAccess`                     | `true`                          | False when the host knows the person may not manage members                                                                                                                                                                                                                                                                                                                                                                                                  |
| `isFramed`                            | `true`                          | Draws the page behind                                                                                                                                                                                                                                                                                                                                                                                                                                        |

The manager needs a router above it (`useLocation`, `useNavigate`) and an `AuthProvider`.

### The look of the panel

The manager is one surface: a header, a menu at the left and the section. The ring around the picture
has three arcs, one for each step of the verification (data, document, face): green when it is done,
amber when the document waits to be checked, grey when it is missing. With less than 720 px the menu
becomes a field to pick the section from.

The menu groups its sections under four titles: General, Access, Trust and System.

The manager uses the compact look of the family (`src/constants/compact-look.js`): texts of 13 px, titles of
14 and 16, weights from 400 to 600, buttons of 32 px and fields of 36 (40 and 42 where the pointer is a
finger). It writes those measures as `--veripass-look-*` on its root and passes them to the dialogs it opens.
Every other screen of the SDK has no such variables and keeps its own measures.

`ui.card` changes how the panel looks. Everything is optional; what is left out keeps the look of the family:

| Key                       | Default      | What it changes                                                                     |
| ------------------------- | ------------ | ----------------------------------------------------------------------------------- |
| `elevation`               | `0`          | The shadow: `0` to `24`, as a MUI paper, or a CSS `box-shadow`                      |
| `borderRadius`            | `14`         | Pixels, or a CSS length                                                             |
| `backgroundColor`         | the surface  | The ground of the panel, its fields and its plain buttons                           |
| `borderColor`             | the border   | The border and the lines between header, menu and section. `transparent` draws none |
| `color`, `secondaryColor` | the text     | The text and the quiet text                                                         |
| `menuBackgroundColor`     | the muted    | The ground of the menu                                                              |
| `selectedBackgroundColor` | the selected | The ground of the section that is open                                              |

```jsx
<VeripassUserManager
  userId={userId}
  ui={{
    theme: { brandPrimary: '#101C42' },
    card: { elevation: 2, borderRadius: 20, backgroundColor: 'var(--ll-bg-surface)', borderColor: 'transparent' },
  }}
/>
```

A colour written as a value is the same in light and in dark. A host with both modes passes a variable
of its own that changes with the mode, as above. The accent is still `ui.theme.brandPrimary`. Dialogs
and menus open outside the panel and do not take this look.

The elements the panel shares with other screens (the security and verification of the account) lose
their cards inside it through the container `veripass-panel` (`IN_PANEL` in `src/constants/theme.js`);
mounted on their own they look as before.

### Sections

The hash of the address chooses the section. The twelve keys are the ones hosts already link to;
an unknown hash is the overview. Each section has a hook and a component under
`src/components/user/user-management/manager/sections/<name>/`.

| Hash                     | Section                 | Hook                  | What it reads and changes                                                                                                                                                                                                                                                                                                                                                                                               |
| ------------------------ | ----------------------- | --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `#overview`              | Overview                | `useUserOverview`     | Nothing is changed here. On the own account it starts with what is left to protect it: verify the identity and turn on two-step verification (not offered when a provider manages the sign-in). Then where the person works, security, documents and the last three events, each read on its own so one that fails does not hide the others. Teams and activity are left out when the person who looks may not see them |
| `#profile`               | Profile                 | `useUserProfile`      | Two blocks: name (names, visible name, username) and contact (email, read only, and phone). `PATCH user-management` with only what changed                                                                                                                                                                                                                                                                              |
| `#identity`              | Identity                | `useUserIdentity`     | The primary document (end only, read only) and the nine contact lists of `identity` in two groups. An entry is added or removed; the first of a list is its primary one                                                                                                                                                                                                                                                 |
| `#information`           | Information             | `useUserInformation`  | Personal data (birth date, gender, nationality) and the address. Country and nationality are autocompletes of ISO 3166-1 named by `Intl.DisplayNames`                                                                                                                                                                                                                                                                   |
| `#access-map`            | Organizations and roles | `useUserAccess`       | See below                                                                                                                                                                                                                                                                                                                                                                                                               |
| `#security`              | Security                | `useUserSecurity`     | On the own account it mounts `VeripassAccountSecurity` as it is. On another person's account only "Send a link to reset the password" works; every other row is off and says it belongs to its owner                                                                                                                                                                                                                    |
| `#biometrics`            | Verification            | `useUserVerification` | On the own account, `VeripassPersonVerificationCard`: the real level, what is missing and the way into the assistant. On another person's, the level (verified, identified, none) and three steps read from the profile, with no action: only its owner verifies an identity. `renderVerification` replaces both                                                                                                        |
| `#contracts`             | Contracts               | `useUserContracts`    | On the own account, the documents of `identity-contract` `mine`, the ones that wait for the person first. On another's it says contracts are visible only to their owner                                                                                                                                                                                                                                                |
| `#sensitive-information` | Sensitive information   | `useUserSensitive`    | The 31 data in eight groups. See below                                                                                                                                                                                                                                                                                                                                                                                  |
| `#logs`                  | Activity                | `useUserActivity`     | `event-logger` by `user-id`, the most recent first, ten at a time with "See more". A 403 is "you cannot see this"                                                                                                                                                                                                                                                                                                       |
| `#metadata`              | Metadata                | `useUserMetadata`     | Three bags as rows of name and value. See below                                                                                                                                                                                                                                                                                                                                                                         |
| `#settings`              | Preferences             | `useUserPreferences`  | Language of the account and two notices                                                                                                                                                                                                                                                                                                                                                                                 |

Shared by the sections: `useUserAccount` (reads the account once, `save(changes)` sends only what
changed and replaces the account in memory), `useCardEditor` (one card is edited at a time; "Edit"
of the others keeps its place and says why it is off), `useUserRead` (a read with its state),
`VeripassUserManagerShell` (the panel, its header and its menu, and the states of the whole account:
loading, not found, "you cannot see this account", failed) and `VeripassUserPanelElements`
(`PanelSectionHeading`, `PanelRows`, `PanelRow`, `PanelText`).

### Organizations and roles

One list: the organizations the person belongs to, each with a sentence that counts its roles.
It is drawn from two requests (`organization-membership` by `user-id-expanded` and
`application-role-assignment` by `user-id`). Opening an organization asks once for its roles,
applications, projects and teams, and from then on answers every name without another request:
there is no request per row.

- **What this role allows**: for a role every organization is born with (`organization_owner`,
  `organization_admin`, `organization_auditor`, `organization_staff`, `member`) the permissions come from the catalog of
  claims (`claim` `catalogs`); for another role, from its claims (`claim` by `role-id`). The 25
  permissions of the catalog have a text in both languages; one the copy does not know shows the
  title the service gives.
- **Add a role**: application, project and role (three autocompletes), and from when.
  It creates the entitlement to the application when there is one and then the assignment.
- **Apply an access profile**: an autocomplete of the profiles of the organization with a preview of
  the roles it gives. `user-management` `assign-access-profile`.
- **Remove a role** asks first. **Add to an organization** offers the organization of who looks,
  when the person is not in it yet.

- **Roles that come through a team**: once an organization is opened, the roles its teams give to
  the person are listed after the ones assigned directly, one row per role with where it applies and
  "Through the team X" (or "Through the teams X and Y"). They have "What it allows" and "Open the
  team" in place of "Remove": such a role is removed by taking the person out of the team or by
  removing the role from the team. "Open the team" calls
  `onNavigate('teams', userId, { organizationId, teamId })`; with several teams it opens a menu first;
  without `onNavigate` it keeps its place and says where teams are opened. The sentence of the
  organization then reads "4 roles: 2 of their own and 2 through their teams". Before the
  organization is opened only the roles assigned directly are counted, because the roles of the teams
  are read on opening.

With `canManageAccess={false}` or a 403 every action keeps its place and says why it is off.

### Sensitive information

`user-sensitive-groups.js` holds the 31 fields of `information_sensitive` in the eight groups of the
board (origin 6, documents 4, work 5, languages 2, health 4, beliefs 4, records 3, interests 3).
A test checks that each field of the model is in exactly one group.

Every group starts hidden. "Show" opens "Confirm it is you" of the security family; after a proof
the group shows its values, and "Edit" and "Hide" appear in its heading. The proof is asked once per
visit to the section: leaving the section hides everything and the next visit asks again. On another
person's account the section says only its owner sees it.

### Metadata

`user-metadata-values.js` turns each of the three bags (`public_metadata`, `private_metadata`,
`unsafe_metadata`) into rows of name and value and back:

- A value typed as a number (`2500`, `-3.5`), `true` / `false` (also `verdadero` / `falso`) or a
  list in brackets (`[a, 2, true]`) is stored with that type. Anything else is a text; `00417`,
  `1e3` and `+57 300` stay texts.
- A row nobody touched is saved exactly as it was, whatever its type.
- A value the rows cannot express (an object, a list of lists) is shown read only as compact text
  and survives a save untouched.
- A removed or renamed name is sent as `null`, because the service joins the bag and never drops a key.
- A row without a name, or a name used twice, is an error and nothing is sent.

### Events (`USER_EVENTS`)

| Action                                     | Who sends it                               | Payload                                                     |
| ------------------------------------------ | ------------------------------------------ | ----------------------------------------------------------- |
| `veripass-user-manager::updated`           | the manager, after any save of the account | `{ userId, changed }`                                       |
| `veripass-user-manager::reset-link-sent`   | the manager                                | `{ userId, email }`                                         |
| `veripass-user-quick-standard::created`    | quick create                               | the answer of the service (`payload.result` is the account) |
| `veripass-user-quick-standard::error`      | quick create                               | `error` is the answer of the service                        |
| `veripass-assign-access-profile::assigned` | assign access profile                      | the answer of the service                                   |
| `veripass-assign-access-profile::error`    | assign access profile                      | `error` is the answer of the service                        |

A change of roles inside "Organizations and roles" sends no event today.

## Quick actions and the person card

### `VeripassUserQuickStandardCreate` and its dialog

Props: `ui.showHeader`, `organization` (`{ id, name }`; with it the person is added to that
organization), `sendsSignInEmail` (default `true`), `setIsOpen` (called with `false` once created),
`onEvent`, and the common ones. The dialog is the guided one: see [guided-dialogs.md](guided-dialogs.md).

The form asks for the document first. When the document belongs to an account that already exists
the other fields are not needed: the person is found, not created again, and with an organization
they get an invitation to join it. A new account is created
without a password and gets the email to create its own (`authStandard` `emailRecoverPassword`).
When the account was created but the email or the membership failed, the form says so
(`CREATE_WARNINGS`) and the event `created` is still sent.

No longer read: `entitySelected`, `onUpdatedEntity`, `isPopupContext`, `ui.title`, `ui.subtitle`
(replace the texts with `ui.copy.create`). The form no longer asks for a temporary password, a
document type or an issuing country.

### `VeripassQuickUserPreview` and its dialog

Props: `entity` (an account `{ id, identity, profile }` or the profile laid flat with the id on it),
`onNavigate` (called with `('account', id)`), `setIsOpen` (with it "Close" is drawn), `organization`
and the common ones. It shows name, email, username, phone, verification, since when, roles and
teams. Without `onNavigate` "Open the account" sends the browser to the page of the account in
the portal (`/client/users/management/{id}`, through the Link Loom `useNavigate`, as the card
before it did). `onUpdatedEntity` and
`isPopupContext` are no longer read.

### `VeripassAssignAccessProfile`

Props kept: `entitySelected` (its `identity` is who receives the profile), `ui.showHeader`,
`ui.labels.headers.{title,subtitle}`, `ui.labels.buttons.assignProfile.{default,loading}`,
`onEvent`, `setIsOpen`. New: `organization` (lists only its profiles; without it, all), `locale`,
`services`. The profile is an autocomplete; "Assign the profile" is off with a reason until one is
picked or when there is nobody to give it to.

### `VeripassUserProfileView`

Props: `veripassIdentity` (an account or a flat profile), `onNavigate` (called with
`('profile-edit', id)`), `publicProfileOrigin` (default `https://me.veripass.com.co`), `ui`, `locale`.
It never shows the whole document, only its last four characters. No longer read: `redirectUrl`,
`veripassId`, `ui.profilePhoto`, `isPopupContext`, `environment`, `apiKey`.

## Shared modules

`src/components/user/user-management/shared/`:

- `usePeopleBase.hook.jsx`: `usePeopleServices` (the fourteen services of the family, stand-ins
  first), `usePeopleLook` (`{ copy, colors, locale }`), `usePeopleSession` (`{ organization, personIds, isAdmin }`).
- `people-flow.js`: `LOAD_STATES`, `SAVE_OUTCOMES`, `readItems`, `readSave`, names, phone, document
  end, verification level, dates, search without accents, plural and lists of names.
- `people-countries.js`: the 249 codes of ISO 3166-1, named by the browser.
- `elements/VeripassPeopleElements.component.jsx`: buttons that keep their place when off and say
  why, avatar, card, field, autocomplete, dialog of a fixed size, tabs, table, skeleton, empty state,
  facts, switch row.

## Stand-ins, stories and tests

`src/stories/user/people-service.fixture.js` is an organization in memory:
`peopleServicesOf({ teams, hasContracts, hasActivity, failing, refusing, pending, delay, security })`
answers every service of the family and of the security family. `failing`, `refusing` and `pending`
take operation names (`teams`, `account`, `saveAccount`, `access`, `permissions`, `activity`,
`contracts`, `profiles`, `createTeam`, `role`, `assignProfile`, `createAccount`, `membership`,
`resetLink`, and others listed in the file).

Stories, each with a `play` function, at 1140 px and 375 px:

| File                                                                                           | Stories |
| ---------------------------------------------------------------------------------------------- | ------- |
| `src/stories/team/team-management/list/VeripassTeamManagementList.stories.jsx`                 | 30      |
| `src/stories/team/team-management/preview/VeripassMyPrincipalTeamList.stories.jsx`             | 7       |
| `src/stories/user/manager/VeripassUserManager.stories.jsx`                                     | 59      |
| `src/stories/user/quick-actions/create/VeripassQuickStandardUserCreate.stories.jsx`            | 11      |
| `src/stories/user/quick-actions/preview/VeripassQuickUserPreview.stories.jsx`                  | 6       |
| `src/stories/user/quick-actions/assign-access-profile/VeripassAssignAccessProfile.stories.jsx` | 6       |
| `src/stories/user/profile/VeripassUserProfileView.stories.jsx`                                 | 6       |

Unit tests (`node --test tests/`): `people-flow`, `team-flow`, `user-manager-flow`,
`user-manager-copy`, `user-metadata-values`, `user-sensitive-groups`, `user-access-map`. They cover
the flows, that both languages have the same keys and name every section, group, field, permission
role and error, the value parser and its round trip, and the grouping of the 31 sensitive fields.

## What is real and what is pending

Real, against routes and fields read in the service:

- Teams: list, create, update, delete, members, role of a member, and the roles a team gives
  (`GET`, `POST`, `DELETE /team/role-assignment`; see `docs/authorization/teams-as-security-groups.md`
  of the backend).
- The account: read, and every save of profile, identity lists, information, sensitive information,
  metadata and preferences through `PATCH user-management`.
- Organizations and roles: memberships, assignments, roles, applications, projects, teams, claims,
  access profiles, add and remove a role, apply a profile, add to an organization.
- Activity by person, contracts of the person, the email to reset a password.

The team as a security group (boards 318 to 331 of the design canvas, approved on 2026-12-19) is
built: the tab "Access", the notice on the tab of members, the texts of the dialogs that remove a
person or delete a team, the column of the list and the roles that reach a person through a team in
the user manager. It was seen in Storybook against the stand-in only, not against a running service.
Three things differ from the boards, and why:

- The option of a role that allows more than who gives it holds carries no warning: only the service
  knows, so the refusal shows after "Add".
- A role given by a team has no project of its own in the service; where it applies is read from
  the role (its application and the project of that application).
- The sentence of an organization counts the roles of the teams only once it is opened.

Seen against a running service on 2026-12-18 (the laboratory of the client portal (`reversebytes.veripass.client.webapp/docs/lab.md`)):
the list of teams, the record of a team, adding a person, "My team", and the overview of the user
manager on the own account. Two things the service does that the stand-in did not:

- **A read of teams names its organization.** The service evaluates `teams.read` in one
  organization and refuses a request that names none. The overview and the access section read the
  memberships of the person first and then ask for the teams organization by organization
  (`organization_id`). When every one is refused the card says so ("You do not have permission to
  see the teams") instead of "we could not bring this".
- **A role assignment may carry only the id of its role.** The name is then read from the roles of
  the organization (`role` by `organization-id`); a role nobody could name is left out of the
  sentence instead of leaving it empty.

A person without `teams.read` cannot see their own teams. Who works in the organization holds it
through the built-in role `organization_staff` ("Staff", "Colaborador"). The role `member` holds
nothing since 2026-12-18: it is a guest of the organization, who sees their own account and nobody
else's (decision 0037 of the backend). The dialog of what a role allows says so for it: "This role
gives no permission".

Pending or decided on the screen because the service has no way yet:

- **Verification of another person**: the section reads only `is_verified` and the document from
  the profile, with no date and no detail, because the service gives the case of a verification
  only to its owner. The own account shows the card of the person-verification family.
- **Security of another person**: there is no route to read another person's factors or passkeys,
  so those rows say "Only its owner sees and changes it" instead of a state. The reset link uses the
  public recover-password route: there is no route for an administrator.
- **Sensitive information**: the service does not ask for a proof to read it. The screen asks once
  per visit; it is not a security boundary.
- **Metadata**: a removed name is stored as `null`, not dropped.
- **Identity**: the model has one primary document, so "Add a document" is off with a reason.
- **Preferences**: `language_preference`, `marketing_preferences.product_news` and
  `notification_preferences.activity` are a convention of this screen inside `settings`. The
  language is `es`, `en` or `zh`, and the backend writes the emails to the person in it; an
  account that chose none gets them in the language of the screen that caused them.
- **Who may change an account**: the service lets only its owner and a platform administrator
  change it. An administrator of an organization sees "Edit" off with that reason.
- **Create a person**: adding to the organization, giving the role, adding to each team and
  sending the email are more requests made by the screen after the account exists; each can fail
  on its own.
- **Activity**: the service has no pages for `user-id`; the screen shows ten at a time from one answer.
- **Teams**: the service does not refuse an identifier that is taken; the dialog checks it against
  the list it has.
- **Public profile address**: the default is `https://me.veripass.com.co`; the board draws
  `veripass.me`. A host sets `publicProfileOrigin`.
- Role changes send no event.
- The 111 stories ran in Storybook on 2026-12-18 and pass. Fourteen were looked at by eye, at 1140
  and 375 px (the list of teams, the record of a team, and the manager on overview, access,
  security, verification, sensitive and metadata). That look found and fixed three layout faults a
  runner without layout cannot see: the side list of sections stayed on a phone, the names in the
  record of a team broke letter by letter on a phone, and four rows stayed centred on a phone. All
  three came from a `veripass-d-*` or `veripass-align-items-*` class, which is `!important`, on an
  element whose narrow rule changes that same property: such a property goes in `sx`, not in a class.
- A story that leaves a field says so with `fireEvent.focusOut`, and one that types into a list
  does not click it twice: a preview that runs in the background sends no blur by itself.

The files of the earlier user manager that nothing imported any more were removed on 2026-12-20 by
decision of the founder: `manager/User*Manager.component.jsx` (10), `user-management/edit/*`,
`user-management/preview/*`, `user-management/quick-actions/*` and
`user-organization/quick-actions/create/*`. The client portal keeps its own copies with those names
in its own repository; they are not these.
