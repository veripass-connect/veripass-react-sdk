# The assistant that verifies a company

`VeripassKybWizard` guides a person through telling Veripass about their company: seven short
steps, each change saved by itself, and at the end Veripass decides the level (`unverified`,
`basic`: registered and not verified, or `verified`). It stands as a dialog or as a block of a page.
The panel of the organization ([organization-verification.md](organization-verification.md)) opens
it as a dialog; a host can also mount it alone.

It is drawn on `GuidedDialog`, the dialog with the brand banner on the left and the steps with their
progress. That banner is reserved for the few flows that make something for the first time (verify
the company, create an organization, create a person): the other dialogs of the SDK do not carry it.

## What a host mounts

```jsx
import { VeripassKybWizard } from '@veripass/react-sdk';

<VeripassKybWizard
  mode="dialog"
  open={isOpen}
  onClose={() => setIsOpen(false)}
  organizationId={organization.id}
  user={user}
  locale="es"
  defaultCountryCode="CO"
  onEvent={handleEvent}
  ui={{ theme }}
/>;
```

| Prop | Default | What it is |
|---|---|---|
| `organizationId` | | The organization being verified. Required |
| `organization`, `user` | `null` | They fill an empty case: the name of the company, the representative from the profile of who is signed in |
| `mode` | `'page'` | `'page'` (a block of a page) or `'dialog'` |
| `open`, `onClose` | `true` | For the dialog. In a page, `onClose` adds the close button and the Escape key |
| `locale` | `'en'` | `en` or `es`: the texts, the names of the countries, the dates and the numbers |
| `defaultCountryCode` | `''` | The country of an empty case, when the host knows it |
| `initialStep` | `''` | `company`, `location`, `activity`, `representative`, `owners`, `documents` or `review`. Without it, the first step with something missing that was not left for later |
| `autosaveDelay` | `900` | Milliseconds between the last change and its saving |
| `services.verification` | | A stand-in of `IdentityVerificationService` (`getCountryPacks`, `getCurrent`, `saveStep`, `submit`, `uploadDocument`) |
| `apiKey`, `environment` | | For the real service, when no stand-in is given |
| `onEvent` | | `({ action, namespace, payload })`, see below |
| `ui.theme` | | The theme of the host: its `brandPrimary` colours the main buttons. The banner keeps the colour of Veripass |
| `ui.copy` | | Replaces any text, key by key (`checks` too) |
| `ui.title` | | Replaces the title of the banner |
| `ui.compact` | `false` | No banner: the steps stay as a thin track above the title |
| `ui.showShell` | `true` | In a page, `false` removes the border around the block |
| `ui.verifiedAction` | | `{ label, onClick }`: the main action of the "verified" result (the "Done" button stays beside it) |

The props, the events and the data sent to the backend are the ones the assistant had before it was
redrawn: a host that mounted it changes nothing.

### Events

`onEvent` receives `namespace: KYB_WIZARD_NAMESPACE` and one of `KYB_WIZARD_ACTIONS`: `LOADED`,
`STEP_CHANGED`, `STEP_SAVED`, `STEP_SKIPPED`, `DOCUMENT_UPLOADED`, `SUBMITTED`, `DECIDED`, `CLOSED`.
The window also receives `VERIFICATION_EVENTS.submitted` and `VERIFICATION_EVENTS.decided`, with
`{ organization_id, status, level, checks }`.

### Texts

`KYB_WIZARD_DEFAULT_COPY` (English) and `KYB_WIZARD_COPY_ES` (Spanish) hold every text; the
assistant takes the ones of its `locale` and `ui.copy` replaces any of them. Before this version the
assistant only had English and a host passed the Spanish through `ui.copy`: that still works and now
is not needed. No text separates with a middle dot.

## The steps

| Step | What it asks | What stops "Continue" |
|---|---|---|
| Your company | Country of registration, tax number, legal name | The name, or a tax number that is wrong. An empty tax number does not stop it where the country has informal businesses; a country Veripass does not verify yet does not stop it either (it says so and the data is saved) |
| Where it is | Country, city, address, suite, region, phone, website | The address and the city; a phone or a website (one is enough); a website that is not complete |
| What it does | Main activity (ISIC, searched by a word), type of entity, date of incorporation, team size | The activity, the type of entity, the date unless the business is informal |
| Representative | Names, document, role, where the money comes from and how much moves a month | All of it |
| Owners | Each person with the threshold of the country or more: names, document, share | Can be left for later. Otherwise: at least one owner, each one complete. While the shares pass 100 % "Continue" is disabled and says why |
| Documents | The documents of the country pack: a PDF or a photo of up to 10 MB | Can be left for later. Otherwise every document; "Review" marks the ones without a file |
| Review | What will happen (verified, registered or data missing, with what is missing), and each step with its "Edit" | Nothing: it sends |

"I'll do it later" exists only on the owners and the documents: without them the company is
registered, not verified. After sending, the result says where the company stands: verified (with
its facts), registered (with the way to finish what is missing) or what to fix (each line with the
step that fixes it).

The fields are the ones of the family (`PeopleField`, `PeopleAutocomplete`): every list is an
autocomplete, the label is always above, an error replaces the hint and is read as an alert.

## The guided dialog

`src/components/shared/guided/VeripassGuidedDialog.component.jsx` exports `GuidedDialog`,
`GuidedBanner`, `GUIDED_STEP_STATES` (`done`, `later`, `todo`) and the two measures `GUIDED_NARROW`
(under 720 px of its own width the banner leaves and the steps become a track above the title) and
`GUIDED_PHONE` (under 560 px the fields stand one under another). The measures are container
queries: they follow the width the dialog really has, not the window.

| Prop of `GuidedDialog` | What it is |
|---|---|
| `mode`, `isOpen`, `label` | A dialog or a block of a page; its name for a reader |
| `banner` | `{ title, lead, steps, current, onStep, label }`. `steps` are `{ key, name, state, stateText }`; a step without `stateText` shows no state. With `onStep` each step is a button |
| `hasBanner` | `false` keeps only the track |
| `over`, `title`, `lead` | The line above the title ("Step 2 of 7"), the title and its sentence |
| `titleRef`, `bodyRef` | To move the focus and the scroll |
| `footLead`, `actions` | The left and the right of the foot |
| `onClose`, `canClose`, `closeLabel` | The close button; `canClose={false}` while something cannot be interrupted |
| `keepsTyped` | True once the person typed something: Escape and a click outside no longer close the dialog. The close button and the actions still do |
| `colors` | The colours of the family (`accessThemeOf`) |
| `height` | `640`: the dialog has the same size on every step; the body scrolls inside |

The dialog is 920 px wide and full screen on a phone. Without a `title` the header keeps only the
close button and the step draws its own title in the body. It is not exported from the package:
the guided "create an organization" and "create a person" dialogs are built on it
([guided-dialogs.md](guided-dialogs.md)).

## Files

`src/components/organization/verification/kyb-wizard/`: `VeripassKybWizard.component.jsx` (loading,
saving, moving between steps, sending, the results), `kyb-wizard.helpers.js` (pure: the draft, what
each step misses, what stops "Continue", the payload of each step, the level it would get),
`kyb-wizard.copy.js` (`en`, `es`, `zh`), `isic-catalog.js`, `steps/` (one file per step) and `shared/`
(`KybSelect`, `KybCountrySelect`, `KybElements`: the grid of fields, the "why" line, a soft block,
an error line).

## Stories and tests

| What | Where |
|---|---|
| Unit tests of the texts and of the pure rules | `tests/kyb-wizard.test.js` |
| Stories with interaction tests: a new company in `en`, a country not known yet, Colombia in `es` going on without a NIT, an informal business sent as it is, one document away and sent to verified, shares over the whole, something to fix, the dialog, the compact page, a phone, a load that fails | `src/stories/organization/verification/VeripassKybWizard.stories.jsx` |
| Stand-ins of the service | `src/stories/organization/verification/_mocks/mock-kyb-services.js`: every value is made up |

The state of each run is in "Stories and tests" of
[organization-verification.md](organization-verification.md).

## Where it differs from the boards

Boards 270 to 293 (approved on 2026-12-19) draw it. What the code does differently, and why:

- **An owner.** The board draws one row: full name, "Cédula de ciudadanía" and the share. The case
  keeps the first names, the last names, the type of document and its number apart, and Veripass
  checks them apart: the code asks them in two rows (names; type, number and share). The share is a
  field with "%", not a slider.
- **Where it is.** No postal code and no email, as the board. What a case already had is kept and
  sent back untouched. A stored email that is not complete brings its field back, so it can be fixed.
- **The phone.** One field, as the family asks a phone ("+57 300 123 4567").
- **A photo.** "Take a photo" appears only on a touch screen: on a computer it would open the same
  file picker as "Upload file".
- **Examples of documents.** The "see an example" drawings are gone: the boards do not draw them.
- **The country.** A list of names, without flags (they were loaded from a site outside Veripass).
- **The result.** The celebration that took the whole dialog is replaced by the result of the
  boards, with the banner. A host's `ui.verifiedAction` is its main button.
- **"Your company" without a tax number.** The banner says "Pending" for that step until the type
  of entity says the business is informal: only then an empty tax number is complete.
- **Registered, with something left.** The main button goes to the documents ("Upload the documents
  now") or, when only the owners are left, to the owners ("Write the owners now"). An informal
  business has neither: it cannot be verified without a registered entity.

## Not verified

- Against a real backend after being redrawn: the stories use stand-ins. The routes and the data
  sent did not change.
- A real phone: the phone story is the assistant in a block 375 px wide.
