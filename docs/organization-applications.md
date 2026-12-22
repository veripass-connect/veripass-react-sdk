# Applications of the organization

**Written: 2026-12-18** (Phase 8). The panel where an administrator registers what uses Veripass on
behalf of the organization: applications people sign in to, services and agents that sign in by
themselves, the APIs they reach, the keys of its products, and the access its people gave. Drawn
on the design canvas (boards 201 to 234) and approved by the founder before it was written.

## What a host mounts

```jsx
import { VeripassOrganizationApplications } from '@veripass/react-sdk';

<VeripassOrganizationApplications locale="es" isFramed={false} />
```

The panel shows **one organization: the one the session is in**, like
[organization-security.md](organization-security.md). The props are the same:

| Prop | Default | Meaning |
|---|---|---|
| `organizationId` | The active one of the session | The organization |
| `organizationName` | The one the session knows | Its name, for the sentences |
| `sections` | All | Which rows it shows, of `APPLICATION_SECTIONS` (`apps`, `services`, `resources`, `keys`, `grants`) |
| `defaultOpen` | None | A row opened from the start |
| `ui` | | `{ theme, copy }`. The texts of this panel are overridden under `ui.copy.applications` |
| `locale` | `en` | `en` or `es` |
| `isFramed` | `true` | Draws the page behind the panel |
| `hasHeading` | `true` | Draws the title and its sentence |
| `services` | | Stand-ins of the services (tests, stories) |
| `apiKey`, `environment` | | For the services, when the product asks for them |
| `onChanged` | | Called with `{ section, change }` after every change (`registered`, `saved`, `rotated`, `retired`, `removed`, `created`, `revoked`) |

## The rows

Three groups, five rows. Each row opens in its place and the view at rest is one line per row.

| Group | Row | What it reads and changes | To see | To change |
|---|---|---|---|---|
| Who asks for access | Applications | OAuth clients a person signs in to (`public`, `confidential`): name, return addresses, what it may ask, credentials | `applications.read` | `applications.manage` |
| Who asks for access | Services and agents | Clients that sign in by themselves (`machine`, `agent`): name, the APIs and permissions they hold, credentials | `applications.read` | `applications.manage` |
| What is reached | Protected APIs | The resources of the organization: identifier, name, the permissions it offers, how long its tokens live and how they are signed | `applications.read` | `applications.manage` |
| Keys and access given | Product keys | The service and publishable keys of the organization's products. Personal and provisioning keys are not listed here | `api_keys.read` | `api_keys.manage` |
| Keys and access given | Access given | What each person allowed an application to do for them, and taking it away | `applications.read` | `applications.manage` |

- A group whose permission the person does not hold is not drawn. With neither permission the panel
  is one sentence.
- A person who may only read sees everything; every action stays in its place, disabled, with the
  reason.
- Registering, changing or retiring a client, rotating a secret, and creating or revoking a key ask
  the person to confirm it is them when the service says the proof is old (the "Confirm it is you"
  of [account-security.md](account-security.md)). The APIs and taking an access away do not.

### What is shown once

The secret of a client (at registration and at every rotation) and the value of a key (at creation)
are answered once by the service. The panel shows them in a dialog that only closes with "Done",
keeps them in the state of that dialog and nowhere else, and never writes them to a log or to
storage. Afterwards only the last characters are shown.

A rotation asks how long the previous secret keeps working (now, 1 hour, 24 hours, 7 days), and
the record says until when. A key is not rotated: the row says to create the new one, change it in
the product and revoke the previous one.

### What the dialog checks before the service does

- A return address: `https`, or `http` only on the loopback and never for a confidential
  application; a private scheme of a native application is accepted; no fragment; 20 at most. The
  dialog names the address at fault on its tab. The service checks again and its refusal is shown.
- The identifier of an API: `https`, no query, no fragment. It cannot be changed afterwards. A
  duplicate (409) is said on the field.
- The permissions an application, a service or an API may hold come from the permission catalog of
  Veripass (`claim` service, selector `catalogs`), by title.

### The name of a person

The service answers a consent with the id of the person. The panel asks the user service for each
name once (100 at most) and says "A person of the organization" when it gets none.

## The hooks, for a host that draws its own screen

| Hook | Gives |
|---|---|
| `useOrganizationApplications({ organizationId, services, apiKey, environment, onChanged })` | `access`, `clients`, `resources`, `keys`, `grants`, `permissions`, the guard that asks to confirm, `reload` |
| `useOrganizationApplicationsAccess(...)` | `canRead`, `canManage`, `canReadKeys`, `canManageKeys`, asked to the service beforehand |
| `useOrganizationClients` | `apps`, `services`, `catalogs`, `address`, `dialog`, `openNew(family)`, `open`, `openRotate`, `openRetire`, `save`, `rotate({ keepSeconds })`, `retire`, `close`, `closeSecret`, `reload` |
| `useOrganizationResources` | `resources`, `choices` (own and of the platform), `catalogs`, `dialog`, `openNew`, `open`, `openRemove`, `save`, `remove`, `close`, `reload` |
| `useOrganizationKeys` | `keys`, `choices` (projects and products), `dialog`, `openCreate`, `openRevoke`, `create`, `revoke`, `close`, `reload` |
| `useOrganizationGrants` | `grants`, `names`, `people`, `dialog`, `open`, `openRevoke`, `revoke`, `close`, `reload` |

Services added for this panel: `OauthClientService`, `OauthResourceService`, `OauthConsentService`,
and `list`, `issue` and `revoke` on `ApiKeyService`.

## Files

`src/components/security/applications/`: the panel and its hook, one folder per row (`clients/`,
`resources/`, `keys/`, `grants/`), `shared/organization-applications-flow.js` (pure: reading the
answers, payloads, problems, summaries), `shared/organization-applications.copy.js` (`en`, `es`, `zh`)
and `shared/elements/`. It reuses the rows, dialogs and guard of the organization-security panel.

## Stories and tests

| What | Where | State |
|---|---|---|
| 28 unit tests of the flow | `tests/organization-applications-flow.test.js` | Pass (`node --test tests/`: 388) |
| 29 stories with interaction tests: the panel in `es` and `en`, initial, read-only, only keys, forbidden, loading, failed, phone, and every dialog of the five rows, with the address the server refuses, the API already registered, the key without a project and the confirmation | `src/stories/security/applications/` | **Run in Storybook on 2026-12-18: 29 pass**. Storybook must be the tab in front: in a background tab the dialogs never finish opening and those stories fail |
| Stand-ins of the services | `src/stories/security/applications/organization-applications.fixture.js` | Secrets and keys are obviously fake values |
| Against a real backend | The client portal, `/client/security/applications` and `/client/lab/organization-applications` | Seen on 2026-12-18 at 1140 px, and the panel at 375 px in `es`: register an API with a permission of the catalog, register a service and see its secret once, rotate it with 24 hours of overlap, retire it, create and revoke a key, register an application with a return address, see and take away an access |

## Where it differs from the boards

- The record says "Rotated {when}" and not who rotated: the service does not answer who.
- The row of accesses counts people, not accesses.
- The button of the failed panel says "Try again", the text of the whole family.
- The sentence about how long the previous secret keeps working names the service in the record of
  a service; the board drew only the application.

## Not verified

- The confirmation ("Confirm it is you") against the backend: the session of the test was fresh, so
  the service never asked. It is covered by a story.
- Changing a client or an API that already exists, removing an API, the kinds `public` and `agent`,
  and a publishable key were exercised in stories only.
- The access taken away was a record written by hand in the laboratory database, not one that came
  out of a real authorization.

## Not built

- Permissions of a product of the organization, separate from those of Veripass (KI-94): the APIs
  offer only names of the Veripass catalog.
- A key shows no creation date: the service does not answer it.
