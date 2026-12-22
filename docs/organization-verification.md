# Verification of the organization

`VeripassOrganizationVerification` is the panel where an administrator sees what Veripass checked of
the company and the level of each of its people. The level is decided by Veripass alone: the panel
reads it, opens the detail of the decision and opens the assistant (`VeripassKybWizard`) to start,
continue or correct the verification of the company. It follows the boards 254 to 269 of the canvas
"Veripass: pantallas de acceso", approved on 2026-12-19.

## What a host mounts

```jsx
import { VeripassOrganizationVerification } from '@veripass/react-sdk';

<VeripassOrganizationVerification
  apiKey={apiKey}
  environment={environment}
  onOpenPerson={(userId) => navigate(`/users/${userId}`)}
  isFramed={false}
/>;
```

| Prop | Default | Meaning |
|---|---|---|
| `organizationId` | The active one of the session | The organization |
| `organizationName` | The one the session knows | Its name, for the sentences |
| `onOpenPerson` | | `(userId)`: where the host opens a person. Without it "Open" stays in its place, disabled, with the reason |
| `onEvent` | | The events of the assistant, as `VeripassKybWizard` emits them, and `veripass-organization-verification::asked` (`VERIFICATION_PANEL_EVENTS.asked`) with `{ organization_id, audience, user_ids }` once people were asked to verify. `audience` is `person` or `missing` |
| `ui` | | `{ theme, copy }`. The texts of this panel are overridden under `ui.copy.organizationVerification` |
| `locale` | `en` | `en` or `es` |
| `isFramed` | `true` | Draws the page behind the panel |
| `hasHeading` | `true` | Draws the title and its sentence |
| `services` | | `{ verificationService, requestService }`, stand-ins for tests and stories |
| `apiKey`, `environment` | | For the services, when the product asks for them |

Reading the company needs to be an administrator of the organization or to hold
`verification.read`; the list of people needs `verification.read` and `members.read`. The panel does
not ask beforehand: the service answers 403 and the panel shows the "no permission" card, for the
whole page when the company is refused and inside the people section when only the people are.
Asking a person to verify needs `verification.manage`: the service says so in `can_ask`, and without
it "Ask", "Remind" and "Ask everyone who is missing" keep their place, disabled, with the reason.

## The parts

| Part | What it shows | What it calls |
|---|---|---|
| The company | Its state (title, sentence, action), its six steps in two columns with what each one says and its mark, and the small print | `GET /identity/verification/organization/current`, `GET /identity/verification/country-packs` |
| The detail | A record dialog (760 px): level, when it was decided, the country of its rules, the engine, and what was checked in three groups with "Passed", "Did not pass" or what is missing | Read from the case |
| The assistant | `VeripassKybWizard` as a dialog, opened on the first step that is open. Closing it reads the company again | The routes of the assistant |
| The people | How many there are in each level, the search, the "Level" filter, the list 25 at a time ("See more") with the level of each person, what they are missing and when they were asked | `GET /identity/verification/people/organization-id` |
| Asking | "Ask" on a person nobody asked, "Remind" once the days of the reminder passed (7), disabled with the reason for who is verified or was asked recently; "Ask everyone who is missing" for the whole organization. Each opens a dialog (760 px) that says what happens before asking: who gets the e-mail, that the person decides, that only the level is seen and that it is written in the security log. A request that failed keeps the dialog open with "Try again" | `POST /identity/verification/request/` with `{ organization_id, user_id }` or `{ organization_id, audience: 'missing' }` |

### What asking does on the screen

- **One person.** The row carries "Asked today" at once, its button becomes disabled with "You
  already asked today. You can remind them in 7 days", and a notice on top of the list says it was
  asked.
- **Everyone who is missing.** The dialog says how many are not verified, how many of them are
  identified, and how many are left out because they were asked in the last days. Those numbers come
  from the service (`asking`), which counts the whole organization, not the page on screen. After
  asking, the list is read again.
- **What the organization never sees.** The documents, the face and the case of a person. The list
  shows the level and the day of the request, nothing else.

### Where the company stands

`shared/organization-verification-flow.js` (`companyOf`) decides it from the case:

| State | When | Action |
|---|---|---|
| `verified` | The level is `verified` | See the detail |
| `country` | The company has a country and no pack has its rules | Change the data |
| `informal` | The level is `basic` and its legal form is the informal one | Change the data |
| `more` | A decision was made and something of an open step did not pass | Correct, see the detail |
| `registered` | The level is `basic` | Continue the verification |
| `started` | No level yet, and a step is complete or was left for later | Continue the verification |
| `empty` | No level yet and nothing told | Verify the company |

A person who can see and not change it (`can_manage` false) keeps the action in its place, disabled,
with the reason, and the small print says which permission is missing.

### When a step is complete

- A decision counts only while the case was not changed after it (`case_status` other than `draft`).
  With a decision, a step whose checks all passed is complete; one with a check that did not pass
  says what did not pass ("has to be corrected") or what is missing.
- Without a decision about a step, the panel asks the assistant: `missingByStep` over
  `draftFromCase` (`kyb-wizard.helpers.js`). A step is complete when the assistant would find nothing
  missing in it, so the panel and the assistant always agree; the `steps` of the case only say which
  steps were left for later. Without the country packs the panel keeps to the `steps` of the case.
- A step that is not complete says what it asks for, never the data the organization already holds.
- Owners and documents say "does not apply" for an informal business and for a country without
  rules, and "for later" while the company is registered and they were not sent.

### States that are not the panel

Every one of them is the empty-state card of the people family (`PeopleEmpty`): the verification
could not be loaded (cloud icon, "Retry"), the person may not see it (lock), the people could not be
loaded or may not be seen (inside the people section), nobody matches the filters ("Clear the
filters"). While it loads, the company and the people show their skeletons.

## The hooks, for a host that draws its own screen

| Hook | Gives |
|---|---|
| `useOrganizationVerification({ organizationId, services, apiKey, environment })` | `company` (`state`, `verificationCase`, `packs`, `reload`, `refresh`), `people`, `services` |

`people` is `{ state, people, total, counts, page, canAsk, asking, reminderDays, filters, typed,
hasMore, isMoreBusy, hasMoreFailed, setTyped, setLevel, clear, reload, loadMore, ask, askAll }`. It
is read only once the company was read. Each person is `{ id, name, email, avatarUrl, level,
request }`, with `request` `{ id, askedAt, asks, nextAskAt }` or null. `asking` is `{ missing, basic,
unverified, recent, askable }`, all zero for who may not ask. `ask(person)` and `askAll()` answer
`{ outcome, asked, skipped, remaining }`, with `outcome` one of `ASK_OUTCOMES` (`done`, `refused`,
`failed`).

The flow module also exports what a host needs to draw its own list: `askStateOf` (`ASK_STATES`:
`ask`, `remind`, `recent`, `verified`, `readOnly`), `askReasonOf`, `askedNoteOf`, `askAllReasonOf`,
`askAllTextsOf` and `askedTextOf`.

`organizationVerificationCopyOf({ locale, copy })` gives the texts (`en`, `es`, `zh`) with the overrides of
the host applied.

## Files

`src/components/organization/verification/panel/`: the panel and
`useOrganizationVerification.hook.jsx`; `company/` (the card and the detail dialog); `people/` (the
list, its hook and `VeripassVerificationAsk.component.jsx`, the dialog that asks); `shared/organization-verification-flow.js` (pure: reading the answers, the state
of the company and of each step, the lines of the detail, the sentences that count people),
`shared/organization-verification.copy.js` (`en`, `es`, `zh`), `shared/elements/` (the marks, a step, the
skeleton, a group of checks) and `shared/useOrganizationVerificationServices.hook.jsx`. The services
are `IdentityVerificationService` and `IdentityVerificationRequestService`
(`src/services/identity/`).

## Stories and tests

| What | Where | State |
|---|---|---|
| 26 unit tests of the flow | `tests/organization-verification-flow.test.js` | Pass (`node --test tests/`: 447) |
| 28 stories with interaction tests: the page in `es` and `en`, each state of the company, read only, forbidden, loading, failed, the people of a level, see more, nobody matches, the people failed and forbidden, one person, a host without a place to open, the detail with and without something missing, the phone, and asking (the list with who was asked, one person, everyone who is missing, a request that failed, one that was refused, read only, the phone) | `src/stories/organization/verification-panel/VeripassOrganizationVerification.stories.jsx` | Pass, run in the Storybook of this repository on 2026-12-19 listening to the events of each run, with the page in front (the 11 stories of the assistant too). Looking only at the phase of the render does not see an interaction test that fails: three of these had been counted as passing and were corrected that day |
| Stand-ins of the services | `src/stories/organization/verification-panel/organization-verification.fixture.js` | Every value is made up |
| Against a real backend | The client portal, `/client/security/verification` and `/client/lab/organization-verification` | Seen on 2026-12-19 against the laboratory backend at 1140 and 375 px, in `en` and `es`: an organization nobody verified, opening and closing the assistant, saving a step and reading the company again, searching a person, a level nobody has and clearing the filters, opening a person in the user manager, and a person who can see and not change it |

## Where it differs from the boards

- **A draft nobody sent.** The boards do not draw it. It says "Not verified", "You started telling us
  about the company. It is still to be finished and sent." and "Continue the verification".
- **Opening a person.** The panel does not know the routes of the host: it calls `onOpenPerson`.
- **The documents in the detail.** One line with the documents of the country pack; a missing one is
  named ("Missing: the ID of the representative"), several are counted.
- **How many things did not pass.** Spelled up to nine, in figures after that.
- **The people without permission.** A person who sees the company and may not read the members gets
  the "no permission" card inside the people section; the boards draw it for the whole page only.
- **Phone.** The search is hidden, as in the phone board; the "Level" filter stays.

## Not verified

- The states `verified`, `registered`, `more`, `informal` and `country` against a real backend: the
  laboratory organization was never sent to a decision. The stories and the unit tests cover them
  with stand-ins; the engine that decides them is tested in the backend.
- The "no permission" card of the whole page against a real backend (the route is tested in the
  backend, the card in a story).
- More than 25 people against a real backend: the laboratory organization has 7.

- Asking a person to verify (boards 294 to 300, approved on 2026-12-19): the seven stories pass with
  stand-ins. It was not run against a backend: the laboratory backend does not carry `asking` yet.
  What the person sees is in [person-verification.md](person-verification.md).
- **Asking, where it differs from the boards.** The note "Asked on …" is drawn under "What is
  missing", as the board, and under the level on a phone. The reason an action is disabled is its
  tooltip. After asking everyone the notice counts who was really asked, which can be fewer than
  the button said if somebody verified in between. More than 200 people are asked in several
  rounds: the notice says how many are left.
- The assistant in the look of the family (boards 270 to 293, approved on 2026-12-19) is programmed:
  the panel opens it in its own language. Its props, steps, texts and what differs from the boards
  are in [organization-verification-assistant.md](organization-verification-assistant.md).
