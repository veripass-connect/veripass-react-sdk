# Security log of the organization

`VeripassOrganizationAudit` is the panel where an administrator reads the security log of an
organization: what happened, who did it and from where, with the proof that nobody changed it. The
log is written by Veripass alone; this panel reads it, verifies its chain, shows its daily seals and
exports it. It follows the boards 235 to 253 and "Teléfono: bitácora de seguridad" of the canvas
"Veripass: pantallas de acceso", approved on 2026-12-19.

## What a host mounts

```jsx
import { VeripassOrganizationAudit } from '@veripass/react-sdk';

<VeripassOrganizationAudit apiKey={apiKey} environment={environment} isFramed={false} />;
```

| Prop | Default | Meaning |
|---|---|---|
| `organizationId` | The active one of the session | The organization |
| `organizationName` | The one the session knows | Its name, for the sentences |
| `isSealsOpen` | `false` | Opens the list of seals from the start |
| `ui` | | `{ theme, copy }`. The texts of this panel are overridden under `ui.copy.audit` |
| `locale` | `en` | `en` or `es` |
| `isFramed` | `true` | Draws the page behind the panel |
| `hasHeading` | `true` | Draws the title and its sentence |
| `services` | | Stand-ins of the services (tests, stories) |
| `apiKey`, `environment` | | For the services, when the product asks for them |
| `saveFile` | Saves to the downloads of the browser | `({ name, text })`, for a host that keeps the files of an export somewhere else |

The person needs the permission `audit.read`. The panel asks the service beforehand
(`POST /security/access-rule/evaluate`) and shows the "no permission" card when the answer is no;
the service refuses the routes anyway.

## The parts

| Part | What it shows | What it calls |
|---|---|---|
| Integrity | Until which day the log is sealed, "Verify now" and the list of seals. A verification says how many entries and seals were checked and how many entries have no seal yet. A chain that does not hold names the entry where it breaks, opens it and offers the export | `GET /security/audit/seals`, `GET /security/audit/verify` (in parts, by `next_from`) |
| Export | A dialog that counts the entries, says in how many files they go (5,000 entries each) and saves them one by one. Closing it while it runs stops it | `GET /security/audit/organization-id` (one entry, for the count), `GET /security/audit/export` |
| Activity | The entries, the newest first, 50 at a time ("See older ones"), filtered by what happened, how it ended, who and when (today, 7 days, 30 days, since the beginning, between two dates) | `GET /security/audit/organization-id`, `GET /security/audit/catalogs` |
| An entry | A record dialog (760 px): who, for whom, from where, how it ended, the facts of its kind, and its proof (number in the chain, its hash, the hash before, its seal) | `GET /security/audit/id`, or `organization-id` with `sequence` when it is opened by its number |
| A seal | A record dialog: the day, the entries it covers, its hash, the hash of the seal before and the two signatures | Read from the list of seals |

Verifying and exporting are written in the log itself (`log_read`), so the activity is read again
after either of them.

### How an entry is told

The panel never shows an identifier where a name is expected. A person is told by their name
(`usePeopleNames`); an application, a service or an agent by the name of its client, when the reader
may see applications, and by general words when not ("an application", "an agent"); the directory as
"The directory of the organization"; Veripass itself as "Veripass". What cannot be told is said so
("Not identified", "Not known").

`shared/organization-audit-flow.js` (`factsOf`) decides which facts each kind of entry shows: the
method of a sign-in, the rules that refused or asked, the route and permission of a change, the
person an agent acts for with the API and permissions, the sessions closed, what was read of the
log. A fact without a value is left out.

### States that are not the list

Every one of them is the empty-state card of the people family (`PeopleEmpty`), as in the other
panels: the log could not be loaded (cloud icon, "Retry"), the person may not read it (lock), the
activity could not be loaded (inside the activity card, "Retry"), no entry matches the filters
("Clear the filters"). An entry that cannot be opened is said inside the same record dialog.

## The hooks, for a host that draws its own screen

| Hook | Gives |
|---|---|
| `useOrganizationAudit({ organizationId, services, apiKey, environment, saveFile })` | `access`, `activity`, `integrity`, `exporting`, `actors`, `names`, `catalog`, `titles`, `clientNames`, `resourceNames`, `reload` |
| `useOrganizationAuditAccess({ services, organizationId })` | `state`, `canRead`, `reload`, asked to the service beforehand |

`activity` is `{ state, entries, total, filters, isBackwards, hasMore, isLoadingMore, setFilter,
clear, reload, loadMore, dialog, open, openBy({ id | sequence }), close }`; `integrity` is `{ state,
seals, shownSeals, hasMoreSeals, showMore, verification, isVerifying, broken, verify, seal, openSeal,
closeSeal, reload }`; `exporting` is `{ dialog: { state, total, files, file, saved }, open, start,
close }`.

`organizationAuditCopyOf({ locale, copy })` gives the texts (`en`, `es`, `zh`) with the overrides of the
host applied.

## Files

`src/components/security/audit/`: the panel and `useOrganizationAudit.hook.jsx`; `activity/`,
`entry/`, `integrity/`, `export/` (a view and its hook each); `shared/organization-audit-flow.js`
(pure: reading the answers, filters, facts per kind, moments, seals, export files),
`shared/organization-audit-telling.js` (pure: the sentences), `shared/organization-audit.copy.js`
(`en`, `es`, `zh`), `shared/elements/` (the table, the facts, the proof block, the skeleton) and
`shared/useOrganizationAuditServices.hook.jsx`. The service is
`src/services/security/audit/audit.service.js` (`SecurityAuditService`).

## Stories and tests

| What | Where | State |
|---|---|---|
| 16 unit tests of the flow | `tests/organization-audit-flow.test.js` | Pass (`node --test tests/`: 404) |
| 28 stories with interaction tests: the page in `es` and `en`, older entries, a new organization, forbidden, loading, failed, the activity failed, the filters, the kinds of entry, the seals, verifying, verified, broken, a seal, the export in each state, phone | `src/stories/security/audit/VeripassOrganizationAudit.stories.jsx` | Pass in Storybook on 2026-12-19 |
| Stand-ins of the services | `src/stories/security/audit/organization-audit.fixture.js` | Every value is made up |
| Against a real backend | The client portal, `/client/security/audit` and `/client/lab/organization-audit` | Seen on 2026-12-19 against the laboratory backend at 1140 and 375 px, in `en` and `es`: the list and "See older ones" down to the first entry, the four filters and clearing them, entries of a sign-in, a change, an action without permission and a review of the log, the list of seals and a seal, an entry inside a seal and its link to it, verifying the chain with and without seals, the export of one file, and the card of a person without the permission. See "Not verified" for what was not |

## Where it differs from the boards

- **Who.** The filter offers the people who appear in the entries already loaded, not every member:
  there is no call that lists the people of a log. Picking a person filters in the service.
- **When.** Two periods more than the boards: "Last 30 days" and "Since the beginning".
- **The count under the list.** "N entries. There are no older ones" is said only when the first
  entry of the chain is loaded; in a period it says "N entries in this period".
- **The directory as actor.** Told as "The directory of the organization"; the board names the
  connector.
- **Without seals.** A verification of a log that has no seal yet says "None has a seal yet" where
  the board says how many entries of today have none, and an entry of a day that is over and still
  has no seal says "the seal of its day has not been put". The sentences of the boards are true only
  once the first day was sealed.
- **Phone.** The rows of the chain are the rows of the family (the actions wrap under the text).
- **Verifying.** The button stays in its place, disabled, with a clock and "Verifying".

## Not verified

- The download of several files in a real browser: the export was exercised against the laboratory
  backend with one file, and the file was read in the page instead of being left in the downloads.
- A chain that does not hold, against a real backend (the stories cover it with stand-ins), and with
  it opening an entry by its number (`sequence`), which only that state does; the filter is tested
  in the backend.
- The second signature (ML-DSA-65) of a seal: the laboratory runs on a Node without it, so its
  seals carry ES256 alone and the panel says so.
- An entry inside a seal older than the 200 the panel reads: it says "Inside an older seal", without
  a link to it.

## Not built

- The list of every member in the filter "Who".
- Reading more than 200 seals.
- Exporting only a period: the export is always the whole log, which is what the verification tool
  of the service needs.
