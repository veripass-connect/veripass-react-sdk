# Roles and permissions of the organization

**Written: 2026-12-20** (Phase 8, KI-94). The screen where an administrator sees and changes what
each person can do in an organization, in the two layers of decision 0041 of the service (`0041-two-layers-of-roles.md`).
Drawn on the design canvas (boards 460 to 471) and approved by the founder before it was written.

- **Roles of Veripass.** The six built-in roles (`organization_owner`, `organization_admin`,
  `organization_security_admin`, `organization_auditor`, `organization_staff`, `member`). They
  administer the organization in Veripass, come with Veripass and are never created, changed nor
  removed. A role is of Veripass when the service marks it `built_in`; the slug alone never decides,
  because a product may have its own role called `organization_admin`.
- **Roles of each application.** The organization creates them. Each one groups permissions of
  that application only (`resource.action`, never a name of the Veripass catalog), and only that
  application receives them, in the session and in the token. They give nothing in Veripass.

## What a host mounts

```jsx
import { VeripassOrganizationRoles, VeripassApplicationPermissions } from '@veripass/react-sdk';

// The whole screen (board 460).
<VeripassOrganizationRoles locale="es" isFramed={false} onGiveRole={({ role }) => openMembers(role)} />

// The Roles tab of one application: only its roles, without the column of Veripass.
<VeripassOrganizationRoles locale="es" isFramed={false} hasHeading={false} applicationId={app.id} applicationName={app.name} />

// The Permissions tab of one application (boards 464 to 467).
<VeripassApplicationPermissions locale="es" applicationId={app.id} applicationName={app.name} />
```

Both show **one organization: the one the session is in**, like
[organization-applications.md](organization-applications.md). The props are the same, plus:

| Prop | Default | Meaning |
|---|---|---|
| `applicationId` | None | Only the roles of this application (its Roles tab). Required in `VeripassApplicationPermissions` |
| `applicationName` | None | Name of that application, used when the organization does not list it. When the application is the one of Veripass (the portal), its Roles tab shows the roles of Veripass with their lock and its Permissions tab explains that its permissions are those of Veripass, with nothing to create |
| `onGiveRole` | None | Called with `{ role }` from a role of Veripass. Without it the button is not drawn |
| `ui.copy.roles` | | Replaces any text of the screen |
| `onChanged` | | Called with `{ change, name }` after every change: `permissionCreated`, `permissionChanged`, `roleCreated`, `roleSaved`, `roleDeleted`, `given`, `kept` |

## What it reads and what it may change

| What | Read with | Needs |
|---|---|---|
| What the person may do | `accessRule.evaluate` of `roles.read` and `roles.manage` | |
| Roles, assignments, applications | Selector `organization-id` of each | `roles.read` |
| Permissions and the roles that hold them | Selector `app-id` of claims and capabilities, per application | `roles.read` |
| The titles of the permissions of Veripass | Claim selector `catalogs` | |
| Who administers only through a product | Organization selector `administrators-through-application` | `roles.read` |

Without `roles.read` the screen says the role of the person does not let them see the roles.
With `roles.read` and without `roles.manage` it is read only (board 463): everything is visible,
the buttons to create and change are not drawn and every card says **Ver**.

Every change goes through the guard of the family: when the service asks the person to confirm it
is them (`stepUp`), the dialog of [account-security.md](account-security.md) opens first.

| Action | Board | What it asks the service |
|---|---|---|
| Create a permission | 466 | `claim.create` with `name`, `slug`, `description`, `app_id`, `organization_id`. The identifier is suggested from the name (`Aprobar facturas` is `facturas.aprobar`) and never changes |
| Change a permission | 464 | `claim.update` of `name` and `description` only |
| Create or save a role | 468 | `role.create` or `role.update`, then one `capability.create` or `capability.delete` per permission added or taken away |
| Delete a role | 469 | `role.delete`. The permissions keep existing |
| Give Administrator of Veripass | 462 | `application-entitlement.create` for the portal, then `application-role-assignment.create` with the `organization_admin` of the portal |
| Keep only the product | 462 | `application-role-assignment.update` with `is_confined: true` for each role of the product that made the person administrator |

Before asking the service, the dialog of a new permission refuses what the service would refuse:
an empty name, an identifier that is not `resource.action` in lower case (`invalid_name`), one of
the Veripass catalog (`reserved_name`, board 467) and one the application already has. A refusal
of the service is read from `result.problem` and told in a sentence of `copy.roles.problems`.

## The review of who administers through a product (KI-93)

Before decision 0041, Veripass counted the administrator role of any product as administrator of
the whole organization. In `security.auth.mode` **report** (the default of every environment)
the service still counts it and records each time; in **enforce** it does not. There is no fixed
date: each environment switches when its owner decides, after reading the log and this review.

The screen shows a notice when anyone is in that case, and **Revisar** opens board 462: for each
person, what happens today and what will happen when the rule applies, and the two ways out.
The tab of access of a person (board 470, in the manager of people) shows the same notice for
that person, with **Revisar** through `onNavigate('roles', userId, { organizationId })`.

## Hooks and pure rules

- `useOrganizationRoles({ organizationId, locale, services, apiKey, environment, onChanged })`
  answers `access`, `layers`, `catalog`, `review`, `isReadOnly`, `isLoading`, `hasFailed`, the
  actions above and `proofDialog`, for a host that draws its own screen.
- `src/components/security/roles/shared/organization-roles-flow.js` holds the pure rules:
  `roleLayersOf`, `permissionGroupsOf`, `permissionDraftProblemsOf`, `slugSuggestionOf`,
  `capabilityChangesOf`, `readCatalog`, `readReview`. Tested in `tests/organization-roles-flow.test.js`.
- The manager of people reads the two layers of one person with `accessLayersOf` of
  `user-access-map.js` (tested in `tests/user-access-map.test.js`).

## Stories

`Security/roles/VeripassOrganizationRoles`: one story per board, each with its interaction test
(`Panel`, `PanelInEnglish`, `VeripassRole`, `ReviewGivesVeripassAdministrator`,
`ReviewKeepsTheProduct`, `ReadOnly`, `Forbidden`, `FailedToLoad`, `ApplicationPermissions`,
`NewPermission`, `ReservedPermission`, `EmptyPermissions`, `ApplicationRole`,
`DeleteApplicationRole`, `Phone` at 375 px, `RolesOfOneApplication`, `PermissionsTab`). The
services are stood in by `src/stories/security/roles/organization-roles.fixture.js`.
