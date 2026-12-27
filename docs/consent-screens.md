# Consent screen

**Written: 2026-12-18** (Phase 7). State: published in 1.1.55 and mounted in the portal and in veripass.me; on
2026-12-26 a person gave an access on it in production. The design was approved by the founder on 2026-12-18
(canvas "Veripass: pantallas de acceso", boards 60 to 64 and the phone board).

The page where a person allows an application (an OAuth client, for example the MCP connector of an
assistant) to use their account in one organization. It shares the look of the access family
(`VeripassAccessShell`, its buttons, notices and chip) and the picker of every list field
(`AccessPicker`). Source in `src/components/auth/consent/`.

## The components

| Component | What it is |
|---|---|
| `VeripassAccessConsent` | The five views in one component, drawn from the model the service answers. It calls no service |
| `useConsent` | The same without the screen: the model read, the organization chosen, what the application gets there, the view, and the two decisions |

Texts: `src/components/auth/consent/shared/consent.copy.js` (`CONSENT_COPY`, `consentCopyOf`, `en`
and `es`). Pure rules: `shared/consent-flow.js`. Elements of this family only:
`shared/elements/VeripassConsentElements.component.jsx` (the head with the letters of the
application, and the list).

## The model it reads

The one `describeConsent` answers in the backend
(`src/services/oauth/interaction/oauth-interaction.service.js`), in snake case as it comes:

| Field | What it is | How the screen uses it |
|---|---|---|
| `application` | Name of the client, or its id | Title, letters of the avatar. Required |
| `host` | Host of the `redirect_uri`, or `''` | "When you finish you go back to ...". Without it the sentence is left out |
| `is_self_registered` | The client registered itself, or nobody registered it | The warning is hidden only when this is exactly `false` |
| `published_by` | The site that publishes the application, when its `client_id` is the address of its own document (decision 0046 of the service); empty otherwise | The warning names that site |
| `returns_to_device` | The code goes back to a program on the computer of the person | With `published_by`, the warning says Veripass cannot check that the program is the one that site publishes |
| `account` | Email of the person, or their name | The chip. Without it there is no chip |
| `organizations` | `[{ id, name }]`, sorted by name: the organizations of the person where the application and every resource may work | The picker. Required, at least one |
| `scopes` | The identity scopes asked: `openid`, `profile`, `email`, `offline_access` | Lines of the list |
| `resources` | `[{ name, permissions: [{ name, title }] }]`: on each resource, what was asked of what it declares | Lines of the list |

**An organization entry carries `id` and `name`, and nothing about what the person holds there.**
The service works that out only when the form arrives (`consent()`), and answers the problem
`nothing_to_give` when nothing is left. So the screen has two ways to know:

- **The entry says it** (`permissions`: a list of permission names, or of `{ name }`). The service
  does not send this today; the reader is ready for it. The list then follows the organization
  while the person chooses, and an organization where nothing is left is the "no permissions" view
  before anything is posted.
- **The entry does not say it** (today). Everything asked is listed, with the small print that only
  what the person holds is given, and "no permissions" is drawn when the service answers
  `nothing_to_give` for the organization that was posted (`problem` and `organizationId`).

A model that is not this shape cannot be read: no application, no organizations, an organization
without an id, a resource without its permissions, a request that asks for nothing at all. The
screen then shows the failure view. It never shows a consent with a part missing.

## Props of `VeripassAccessConsent`

| Prop | What it does |
|---|---|
| `consent` | The model above |
| `actions` | `{ consent, leave }`: where the browser posts each decision. Paths of the same site (one leading `/`); anything else is not posted to |
| `problem` | The name of a problem the service answered (`nothing_to_give`, `second_step_owed`, `no_organization`, `unavailable`, `expired`...). A name the SDK does not know is said as `unavailable`; the name itself is never drawn |
| `organizationId` | The organization chosen at first: the one that was posted, when the page comes back with a problem. The first of the list when it is none of them |
| `locale` | `en` (default) or `es`. A regional tag falls to its base, then to `en` |
| `ui.theme`, `ui.logo`, `ui.heroImage`, `ui.copy` | As in the access screens. `ui.copy` has the shape of `CONSENT_COPY.en` |
| `onDecision({ decision, organizationId })` | Called instead of posting. `decision` is `allow` or `deny`. The screen goes on to "returning" or "cancelled" |
| `onChangeAccount(event)` | Draws "Change" beside the account and is called when it is pressed. Without it the chip has no link: the service has no step to change the account inside the flow |

`useConsent({ consent, actions, problem, organizationId, onDecision })` answers
`{ view, consent, organization, organizationId, grant, problem, isUnverified, choose(id), allow(), cancel() }`.
`view` is one of `ask`, `nothing`, `returning`, `cancelled`, `failed`. `grant` is
`{ organization, scopes, resources, isHeldKnown, canAllow }`; `consentLinesOf({ grant, copy })`
turns it into the lines of the list.

## The views

| View | When | What it shows |
|---|---|---|
| Ask | The model reads and something can be given in the organization chosen | The letters of the application, "<App> wants to use your account", where the browser goes back to, the account, the picker "Organization", the list "What it will be able to do", "Allow" and "Cancel", the small print |
| Unverified application | The same, when the client registered itself | The same with the warning that Veripass has not verified who publishes it |
| No permissions | Nothing is left in the organization chosen (see "The model it reads") | "<App> cannot use your account in <organization>", the picker with the hint to choose another one or ask for the permission, "Allow" disabled, "Cancel" |
| Returning | The person allowed | A spinner, "Going back to <App>", and that the window can be closed |
| Cancelled | The person cancelled | "You did not allow the access" |
| Failure | The model cannot be read, or there is no way to send a decision (no `onDecision` and no address in `actions.consent`). Also when `consent` is missing and `problem` is given: the sentence of that problem | "This could not go on" and one sentence. No button |

A problem answered by the service is an error notice in the "ask" view until the person chooses
another organization. `nothing_to_give` is not a notice: it is the "no permissions" view for that
organization.

## The decision

Without `onDecision` the browser posts a real form, because the provider answers with redirects
that take the browser back to the application and a request made by script cannot follow them:

| Button | Posts to | Fields |
|---|---|---|
| Allow | `actions.consent` | `decision=allow`, `organization_id=<the one chosen>` |
| Cancel | `actions.leave` | none |
| Cancel, when there is no `actions.leave` | `actions.consent` | `decision=deny`, which the service reads as a refusal |

The form is built in the document and submitted (`useConsent.hook.jsx`), and the screen shows
"returning" or "cancelled" while the browser leaves. A second press does nothing.

## Rules this screen keeps

- **What the application may do** is, of what it asked, the part the person holds in the
  organization chosen (`grantOf`). As in the service, a resource that keeps none of what was asked
  on it means the application cannot be allowed there, even when another resource keeps something.
- **The service decides again.** The list is what the person reads; what is given is worked out by
  the service when the form arrives. The screen sends the organization and nothing else.
- **Names are text.** The application, the host, the organization, the resource and the title of a
  permission are drawn as text. Nothing is read from the address bar. The name of a problem picks a
  sentence of the SDK and is never shown.
- **The lines.** `profile` and `email` together are one line ("See your name and your email", the
  one of the board); `openid` has its own line only when neither is asked; `offline_access` has
  its own. A scope the SDK has no sentence for is said by its name, so nothing given is left out.
  The title of a permission is the one the service sends. With several resources each permission
  says where ("<permission> in <resource>").
- **The letters of the application** sit on a neutral colour, not on the brand of the host: the
  application is somebody else.
- **Focus.** A new step puts the focus on its title. Choosing an organization leaves the focus in
  the picker; the title sits in a polite live region and is said again when it changes.
- **An address to post to** is a path of the same site. `javascript:`, `//host` and absolute
  addresses are refused, and the screen is then the failure view.

## On the page of a product: `VeripassConsentRequest`

Since 2026-12-20 (backend decision 0040) the provider can send the consent to veripass.me (what is
the person's alone) or to the portal (a permission in an organization), with a ticket of one use
after `#`. `VeripassConsentRequest` is that page: it reads the ticket, takes it out of the address
bar, asks the service what is asked, draws `VeripassAccessConsent` with `onDecision`, sends the
decision and follows `return_to` back to the provider. Nobody needs a session of the product.

| Prop | What it does |
|---|---|
| `apiKey` | The publishable api-key of the product: the routes ask for it |
| `settings` | Settings of the services (`baseUrl`, `environment`) |
| `locale`, `ui` | As `VeripassAccessConsent` |
| `service` | Instead of `OauthConsentRequestService`, for stories: `{ describe, decide }` |
| `ticket` | Instead of reading `#ticket=` from the address |
| `onReturn(address)` | Instead of `window.location.assign` |

While the model is read it draws "One moment". A ticket that is missing, spent or of another page
is the failure view with the sentence of `expired`. When the service refuses the organization
chosen it answers a new ticket: the screen comes back with that problem, the organization chosen
and nothing else lost. `return_to` is followed only when it is an absolute https address (http on
`localhost`). `useConsentRequest` is the same without the screen; the pure rules are in
`request/consent-request-flow.js` (`ticketOf`, `returnAddressOf`, `outcomeOfDecision`).

Stories: `Authentication/consent/VeripassConsentRequest` (reading, allow and go back, refused in one
organization then another, cancel, a spent ticket, no ticket, Spanish). Tests:
`tests/consent-request-flow.test.js`.

## How the page of the service will mount it

Today the consent page is drawn without script by the backend (`interaction-page.js`,
`consentView`). To draw this component in its place, that page has to:

1. Serve the script that mounts it, and put the model in the page as data (for example a
   `<script type="application/json">`), never as markup.
2. Pass what `showConsent` already builds: `consent` is the model of `describeConsent`, `actions`
   is `actionsOf(uid)` (`consent` and `leave` are the two used), `problem` is the name of the
   problem, `organizationId` is `organization_id`, `locale` is the one of `localeOf`.
3. Not give `onDecision`: the component posts the form to `actions.consent` or `actions.leave`, on
   the same origin, with the cookie of the flow. `isOwnForm` accepts it as it accepts the form of
   today.
4. Open its content policy for what the component needs, which is closed today
   (`default-src 'none'`, styles by nonce): the script, the styles MUI writes at run time (with the
   nonce of the page), the images of the shell, and the Karla font (`fonts.css` fetches it from
   Google Fonts) or a build without it.
5. Keep drawing the problem page for a flow that has no consent to show. `VeripassAccessConsent`
   with `problem` and no `consent` draws the same sentence, if one page is wanted for both.

For the list to follow the organization before posting, `describeConsent` has to add to each
organization the permissions the person holds there (the reader takes `permissions`). Without it
the screen works as described in "The model it reads".

## Stories and tests

| Where | What |
|---|---|
| `src/stories/auth/consent/VeripassAccessConsent.stories.jsx` | 19 stories, each with a play function: ask; the link to change the account; an unverified application; no permissions; a change of organization that updates the list, reaches "no permissions" and comes back; refused by the service (`nothing_to_give`) and then another organization; a problem answered by the service; a problem the SDK does not know; returning; cancelled; an unreadable model; a flow that expired; no address to post to; names with markup drawn as text; Spanish (ask and returning, no permissions and cancelled, unverified); 375 px and 1140 px without sideways scroll |
| `src/stories/auth/consent/consent.fixture.js` | The models and the addresses the stories pass by props |
| `tests/consent-flow.test.js` | 29 tests of the pure rules and of the texts: every text in both languages with the same marks; a sentence for every problem of the service; the model read and the 17 shapes that cannot be read; what is given per organization; the refusal of the service; the lines; the view; the form that is posted and the addresses that are refused |

Run the pure tests with `node --test tests/consent-flow.test.js`. Every story passes `onDecision`,
so no form leaves the page. Open them in Storybook under `Authentication/consent`.

## Not verified

- **The stories.** They were written and they compile, but they were not run in Storybook: no play
  function has been seen to pass. The views that need no click (ask, unverified, no permissions, a
  problem, the failures, names with markup) were rendered once on the server from the fixtures to
  read their text. Nothing was clicked in a browser, so "returning", "cancelled" and the change of
  organization were never seen.
- **The form post.** `consentPostOf` (what is posted, and where) is tested; the form that is built
  and submitted in the document was never submitted in a browser.
- **The page of the service.** The component is not mounted there. The consent of that page is
  still the script-less one, and so is its sign-in step and its second step.
- **Against a running service.** The model, the fields of the form and the names of the problems
  were read in the backend source, not seen in an answer.
- **A screen reader**, and the picker with a keyboard.

## Differences with the boards

- Boards 61 (unverified) and the phone board leave out the chip of the account and the small print.
  The component draws the "ask" view the same in every case, with both.
- The title and the spinner are the shared ones of the access family (28 px title, 40 px spinner);
  the boards draw this title at 26 px and the spinner at 28 px.
- The boards paint the letters of Claude on its own colour. The model carries no colour, so every
  application gets the neutral one of board 61.
- The boards write the permissions in Spanish, with the name of the organization. The service sends
  one title per permission, in English, and for a permission that is not in its catalog the title
  is the name (`workflows.read`). In Spanish the lines of the scopes are translated and the lines
  of the permissions are not.

## Not built

- The service sending what the person holds in each organization (see above).
- Titles of permissions per language, and titles for the permissions a resource declares itself.
- Changing the account inside the flow: the chip only calls `onChangeAccount`.
