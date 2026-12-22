# Security of the organization

**Written: 2026-12-18** (Phase 8). The panel where an administrator, or the security profile of an
organization, governs how its people sign in and what is asked of them. Drawn on the design canvas
(boards 141 to 186) and approved by the founder before it was written.

## What a host mounts

```jsx
import { VeripassOrganizationSecurity } from '@veripass/react-sdk';

<VeripassOrganizationSecurity locale="es" isFramed={false} />
```

The panel shows **one organization: the one the session is in**. The place to change of
organization is the switcher, never this panel. A platform console that administers another
organization on purpose names it with `organizationId`; the service refuses one the person does
not administer.

| Prop | Default | Meaning |
|---|---|---|
| `organizationId` | The active one of the session | The organization |
| `organizationName` | The one the session knows | Its name, for the sentences |
| `sections` | All | Which sections it shows, of `ORGANIZATION_SECTIONS` (`providers`, `domains`, `directory`, `two_step`, `rules`) |
| `defaultOpen` | None | A section opened from the start |
| `ui` | | `{ theme: { brandPrimary, brandPrimaryForeground, linkColor }, copy }` |
| `locale` | `en` | `en` or `es` |
| `isFramed` | `true` | Draws the page behind the panel. `false` when the host already has one |
| `hasHeading` | `true` | Draws the title and its sentence |
| `services` | | Stand-ins of the services (tests, stories) |
| `apiKey`, `environment` | | For the services, when the product asks for them |
| `onChanged` | | Called with `{ section, change }` after every change |

## The sections

Each row opens in its place (no drawer, no second page) and the view at rest is one line per row.

| Section | What it reads and changes | Permission to change |
|---|---|---|
| Identity providers | The connectors of the organization: OpenID Connect (with the Entra and Google presets), OAuth 2.0, SAML 2.0, LDAP. A dialog of fixed size with the tabs Connection, Data of the person, Who signs in, For the provider | `identity_providers.manage` |
| Domains | The domains the organization proved it owns: add, the DNS record to publish, check now, remove | `identity_providers.manage` |
| Directory (SCIM) | The keys a directory uses to add and remove people. A key is shown once | `identity_providers.manage` |
| Two-step verification | Optional or required for the people of the organization | `identity_providers.manage` |
| Access rules | Rules that only restrict: refuse or ask to verify, by role, device, country, network and schedule. A switch per rule | `identity_providers.manage` |
| Open sessions (group "Who is inside") | Who has the organization open now: people with their count and last use, search by name or email, six at a time. "See" opens the sessions of one person in a record dialog: device, country, when it was last used, when and how it was opened; close one or all | Read `users.read`, close `users.manage` |

A person who holds only the read permission sees everything and every action stays in its place,
disabled, with the reason. A person who may not read sees one sentence. Every change asks the
person to confirm it is them (the "Confirm it is you" of [account-security.md](account-security.md)).

### The sessions of the members

- The list shows the device and the country of a session, never its address.
- The session the administrator is using is marked "Your session" and its button stays disabled:
  it is closed from the own account. On the own row the danger button says "Close the others".
- Closing asks to confirm it is you (`stepUp`) and is written in the security log by the service.
  The person gets no e-mail.
- The dialog names the method ("an external provider"), not the provider: the service answers
  only `methods`.
- `VeripassPersonOpenSessions` gives the same dialog to any screen of one person. The user
  manager mounts it on the security section of somebody else's account as the card "Where they
  are signed in" (`session.organization` must be known).

```jsx
<VeripassPersonOpenSessions organizationId={org.id} organizationName={org.name} person={{ id, name, email }} locale="es">
  {({ title, summary, open, reason, see }) => <Row title={title} summary={summary} onSee={open} reason={reason} see={see} />}
</VeripassPersonOpenSessions>
```

### An existing connector keeps every field the panel does not draw

A connector stored before this panel (the Entra ID of production) holds fields the dialog has no
input for: `authority`, `response_type`, `redirect_uri`, the claim mapping of a preset. The update
of the service replaces `oidc_config` and `claim_mapping` whole, so the panel sends back what it
read plus what the person changed (`connectorPayloadOf` in `shared/organization-security-flow.js`),
and a secret that was not typed is not sent: the stored one stays. The story
`ProductionConnectorKeepsItsFields` and the test "keeps what the panel does not draw" hold this.

### A connector waits as a draft until it is complete

Not everything a provider needs is known on the first day. With a service that keeps the `draft`
status (its `catalogs` answer it), the dialog of a new connector and of a draft offers "Save as
draft": empty fields are allowed, and a written one must still be right (an `https` address, an
LDAP address). The main action of a draft is "Switch on", which asks for everything, as "Connect"
does. The list marks a draft and the summary counts drafts apart ("None connected yet. 1 draft").
Nobody signs in with a draft; the service refuses to switch one on while a setting is missing
(backend decision 0039). `readConnector` answers `isDraft` and `missingSettings`; `save(draft,
{ asDraft })` of `useOrganizationProviders` saves one. A service without that status keeps the
earlier dialog. Story: `NewConnectorSavedAsDraft`.

### A rule that would lock out its author

The service answers 409 to a refusing rule that would leave out the person who writes it. The
dialog says so on the tab where the condition is and saves nothing.

## The hooks, for a host that draws its own screen

| Hook | Gives |
|---|---|
| `useOrganizationSecurity({ organizationId, services, apiKey, environment, onChanged })` | The services, the guard that asks to confirm, and `access` |
| `useOrganizationSecurityAccess(...)` | What the person may read and change, asked to the service beforehand |
| `useOrganizationProviders` | `state`, `connectors`, `catalogs`, `addresses`, `dialog`, `openNew`, `open`, `openRemove`, `save`, `remove`, `close`, `reload` |
| `useOrganizationDomains` | `state`, `domains`, `proved`, `dialog`, `openAdd`, `openRecord`, `openRemove`, `add`, `check`, `remove`, `close`, `reload` |
| `useOrganizationDirectory` | The keys, `isFull`, `dialog`, `openCreate`, `openRevoke`, `create`, `revoke`, `close`, `reload` |
| `useOrganizationTwoStep` | The policy, `isRequired`, `save`, `reload` |
| `useOrganizationMemberSessions` | `state`, `people`, `peopleCount`, `sessions`, `oldestAt`, `isComplete`, `canClose`, `typed`, `setTyped`, `clear`, `hasMore`, `more`, `lastClosed`, `reload`, `dialog` |
| `useMemberSessionDialog` | The sessions of one person: `open(person)`, `sessions`, `isMe`, `canClose`, `closeOne`, `askCloseAll`, `closeAll`, `notice`, `close` |
| `useOrganizationRules` | `state`, `rules`, `catalogs`, `choices`, `isFull`, `dialog`, `switching`, `open`, `openRemove`, `save`, `switchRule`, `remove`, `close`, `reload` |

## Files

`src/components/security/organization/`: the panel, one folder per section (component and hook),
`shared/organization-security-flow.js` (pure: payloads, problems, summaries),
`shared/organization-security.copy.js` (`en`, `es`, `zh`), `shared/elements/` (the rows and dialogs),
`rules/rule-texts.js`. The pure modules import with relative paths and the `.js` extension so
`node --test` can load them.

## Stories and tests

| What | Where | State |
|---|---|---|
| 18 unit tests of the flow, the summaries and the copy | `tests/organization-security-flow.test.js` | Pass (`node --test tests/`: 354; the glob of `npm test` needs Node 21 or later) |
| 17 stories with interaction tests: the panel in `es` and `en`, initial, read-only, forbidden, loading, failed, no organization, phone, the production connector, a new connector, a domain not found yet, two steps, rules, the rule that would lock out, the confirmation | `src/stories/security/organization/` | **Written, never run in Storybook**: some assertions rely on labels that were not checked |
| Stand-ins of the seven services | `src/stories/security/organization/organization-security.fixture.js` | |
| Against a real backend | The laboratory of the client portal, `/client/lab/organization-security` and `/client/security/organization` | Seen on 2026-12-18: read, create and change a connector, add a domain, create and switch a rule, the 409 of a rule, with an administrator of two organizations |

## Not verified

- The sessions of the members (boards 301 to 317, approved on 2026-12-19) were seen only in
  Storybook with stand-ins (15 stories in the panel, 2 in the user manager, run on 2026-12-19).
  `GET /security/member-session/:queryselector` and `DELETE /security/member-session` were not
  exercised from the screen against a backend.
- Saving the two-step policy, creating a directory key, removing a connector, and the SAML, LDAP
  and OAuth 2.0 forms were not exercised against the backend.
- The read-only state and the English texts were seen only in stories that were not run.

## Not built

- The provider's name on a federated session (the board shows "Microsoft Entra ID"): the service
  would have to answer it.
- The sealed audit log and the verification of the company and of members have their own documents. Applications are built:
  [organization-applications.md](organization-applications.md).
