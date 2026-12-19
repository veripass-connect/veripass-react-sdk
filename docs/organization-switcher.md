# Organization switcher

**Written: 2026-12-18** (Phase 7). State: programmed, uncommitted, unpublished. The pure rules pass
their tests. The stories were written and their interactions were run without a browser; nobody has
looked at them in Storybook or in a host yet (see "Not verified"). The design was approved by the
founder on 2026-12-18 (boards `Sel-*`).

`VeripassOrganizationSwitcher` is the button a product puts in its sidebar: it shows the organization
the person is in and opens the list of the ones they can change to. It shares the look of the access
family (tokens of `accessThemeOf`, Karla, the Veripass navy as the default accent). Same export and
same file as before: `src/components/organization/OrganizationSwitcher/`.

## The files

| File                                                 | What it is                                                                                                                                     |
| ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `veripass-organization-switcher.component.jsx`       | The component: state, the session, the services, the keyboard                                                                                  |
| `VeripassOrganizationSwitcherElements.component.jsx` | What it draws: the trigger, the search, the list, a row, the footer                                                                            |
| `switcher-flow.js`                                   | The rules, with no React: which organizations are listed and in which order, the search, what is remembered, the keys, where the popover opens |
| `switcher.copy.js`                                   | The texts, `en` and `es`, and `switcherCopyOf({ locale, copy })`                                                                               |
| `switcher-recents.js`                                | The only place that touches `localStorage`                                                                                                     |

## Props

| Prop                                           | What it does                                                                                                                                                                                                                     |
| ---------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `isCondensed`                                  | The avatar alone, 44 px, for a narrow sidebar. The list opens to the side. `false` by default                                                                                                                                    |
| `isLoading`                                    | **New.** The host is still loading the session: the list draws three empty rows and says it loads. `false` by default                                                                                                            |
| `locale`                                       | **New.** `en` (default) or `es`                                                                                                                                                                                                  |
| `ui.theme`                                     | The tokens of the access family (`brandPrimary`, `brandPrimaryForeground`, `linkColor`). Still read: `avatarBackground` and `avatarForeground` (one colour for every letter avatar), `pendingBackground` and `pendingForeground` |
| `ui.copy`                                      | Replaces a text by its key. The keys of before keep their names (`pendingIn`, `createOrganization`, `searchOrganizations`...)                                                                                                    |
| `ui.style`                                     | The inline style of the root, as before                                                                                                                                                                                          |
| `ui.organizationsUrl`                          | **New.** Where "See all my organizations" goes when `onNavigate` is not given                                                                                                                                                    |
| `ui.createOrganization`                        | The `ui` of the dialog that creates an organization, as before                                                                                                                                                                   |
| `badges`                                       | `{ [organizationId]: count }`: what is pending in each organization, as before                                                                                                                                                   |
| `onCreateOrganizationClick()`                  | Called instead of opening the dialog, as before                                                                                                                                                                                  |
| `onManageClick({ id, displayName, roleName })` | Draws "Manage" on the active row. Same payload as before                                                                                                                                                                         |
| `onNavigate(target, event)`                    | **New.** Called with `organizations` by "See all my organizations"                                                                                                                                                               |
| `services`                                     | **New.** Stand-ins: `authService` (`switchContext`), `organizationApplicationService` (`getByParameters`), and the ones of the dialog. Each falls back to the real one                                                           |
| `apiKey`, `environment`                        | As in every component                                                                                                                                                                                                            |

`useOrganizationSwitch` takes one more option, `authService`, for the same purpose. Without it
nothing changes.

## The states

| State              | What is drawn                                                                                                                                                                                 |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Trigger            | A button of 48 px: avatar, name, chevron. Its name is the name of the organization. `aria-haspopup="dialog"`, `aria-expanded`                                                                 |
| Trigger, condensed | 44 px square, the avatar alone. Named "Organization: <name>. Change". A tooltip with the name                                                                                                 |
| Open               | A popover of 320 px, `role="dialog"`. The search always; a `role="listbox"` that never grows past 360 px and scrolls inside; the footer                                                       |
| Sections           | "Current" (the active one, with a check and, when the host handles it, "Manage"), "Recent" (three at most), "All". From 9 organizations on, "All (N)" with the total                          |
| One organization   | "Current" alone                                                                                                                                                                               |
| Search             | By name, without minding case or accents. One list in the same order, with no section titles                                                                                                  |
| No results         | "No organization has that name." The footer stays                                                                                                                                             |
| Loading            | Three empty rows and a `role="status"` that says it loads. No footer                                                                                                                          |
| Changing           | The chosen row becomes a `role="status"` "Changing to <name>" with a spinner, in its place and with the focus. The other rows take no click; "Manage" is not drawn                            |
| Failure            | A `role="alert"` at the top of the list: "We could not change to <name>. You are still in <active>." The list is as before the change. The text is of the SDK, not the message of the service |
| At the bottom      | The popover opens above the trigger when it does not fit under it and there is more room above                                                                                                |

The footer has "Create an organization" always and "See all my organizations" when the host gave
`onNavigate` or `ui.organizationsUrl`.

## Rules

- **Which organizations are listed.** The links of the session (`user.memberships.items`) except
  those whose link or organization is `deleted`, `inactive` or `archived` (`isWorkable`). The
  organization the session is in is always kept. A repeated organization is listed once.
- **Order.** The active one, then the recent ones in the order the person used them, then the rest
  by name with `Intl.Collator` of the locale (accents, capitals and numbers as the language reads
  them).
- **Recent.** The last three organizations the person changed to, in this browser. They are
  remembered when `veripass::organization-switched` carries a session, so a change a host starts
  with `useOrganizationSwitch` counts too. The active organization is never drawn as recent, so
  right after a change two are shown.
- **What is kept in the browser.** One `localStorage` entry,
  `veripass::organization-switcher::recents`: `{ version: 1, people: { [personId]: [organizationId] } }`.
  Ids only: no token, no name. Five people at most; an entry of another version or shape is ignored.
  A browser that refuses storage only loses the section.
- **The role** is drawn under the name only when it says more than being a member.
- **The avatar** is the logo of the organization or, without one, its letters (first letters of its
  first and last words, as in the rest of the family) on a colour picked from its id, always the
  same.
- **The keyboard.** Opening puts the focus in the search. Arrow down goes to the first option and
  on; arrow up goes back, and from the first option to the search; Home and End go to the ends;
  Enter or Space chooses the option with the focus; Escape closes and the focus returns to the
  trigger. Tab goes through the search, the list, "Manage" and the footer.
- **Where it opens.** `placementOf` decides from the rectangle of the trigger and the size of the
  window: under, above, or to the side when condensed (to the left when there is no room to the
  right). It never leaves the window: it moves in and, in a window narrower than 336 px, narrows.
  It is placed again when the window is resized or scrolled.
- **A failure after closing.** If the person closes while the session moves and the change fails,
  the notice is shown the next time they open.

## What the service answers about deleted organizations

Read in the backend source, not from a running service.

- `user.memberships.items` is built at sign-in and at each change of organization. It leaves out
  deleted memberships, deleted links to the application and deleted organizations. It does **not**
  leave out the other statuses (`inactive`, `archived`, `pending`, `review`): the switcher hides
  `inactive` and `archived` itself and keeps the two that wait.
- It is a picture of that moment. An organization deleted afterwards stays in the session until the
  next sign-in or change; choosing it is answered 403 and the switcher shows the failure. There is
  no route that lists the organizations of the person afresh.
- The name and the logo in each item are the ones copied when the membership was created: they can
  be old.
- The list of a host administrator (`GET organization/application?queryselector=app-id`) returns
  every link of the application, deleted ones included, each with its status; the switcher drops
  those. The organization comes as a summary with no status, so **a deleted organization whose link
  is not deleted is still listed to an administrator**, and the front cannot tell. A link whose
  organization no longer exists comes with `organization: null` and is dropped.

## What the component of before did

| Before                                                                                                                  | Now                                                                                                                                                                                                                                                                                                                                             |
| ----------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The context of a host administrator: "Global" or "Fixed context", and the list of every organization of the application | Kept, inside the popover, with the two choices of the family above the list. The boards do not draw it. Same calls and same events (`setAdminContext`, `clearAdminContext`, `veripass::organization-switched` with `session: null`). The list has "Current" and "All", the identifier under each name, and the search also reads the identifier |
| A count of what is pending on each row and a dot on the trigger (`badges`)                                              | Kept. The boards do not draw it: the count sits before "Manage" and the check                                                                                                                                                                                                                                                                   |
| "Manage" appeared on hover                                                                                              | Always visible on the active row, when `onManageClick` is given                                                                                                                                                                                                                                                                                 |
| A tooltip "Switch Organization" and that same accessible name on every trigger                                          | The full trigger is named by the organization it shows. The tooltip stays only when condensed                                                                                                                                                                                                                                                   |
| The role under the name in the trigger ("Global administrator", "Fixed context", the role)                              | Not drawn: the trigger of the boards has the name alone                                                                                                                                                                                                                                                                                         |
| "Powered by Veripass" at the foot                                                                                       | Not drawn: the boards have no place for it and no prop controlled it                                                                                                                                                                                                                                                                            |
| The trigger was disabled while the session moved                                                                        | The popover stays open and says "Changing to <name>"                                                                                                                                                                                                                                                                                            |
| A failure showed the message of the service in a snackbar                                                               | A text of the SDK in the list                                                                                                                                                                                                                                                                                                                   |
| The search existed only in the list of a host administrator                                                             | Always, for everyone                                                                                                                                                                                                                                                                                                                            |

Kept as they were: the events `veripass::organization-switched` and `veripass::organization-created`,
`useOrganizationSwitch` (the page reloads unless the host cancels the event), and the dialog that
creates an organization.

## What a host must do

Nothing to keep working: every prop of before is read. To get the whole board:

1. Give `onManageClick` to draw "Manage".
2. Give `onNavigate` or `ui.organizationsUrl` to draw "See all my organizations".
3. Give `locale`.
4. Look at it once after raising the version. Every host mounts it at the bottom of a sidebar, most
   of them condensed.

## Stories and tests

| Where                                                               | What                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| ------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/stories/organization/VeripassOrganizationSwitcher.stories.jsx` | 25 stories, each with an interaction test. The boards: 5 organizations, 50, search, no results, one, loading, changing, failure, trigger at the bottom, condensed; at 375 px and at 1140 px. Then: changed (the service call, the event, what is remembered), the keyboard, pending counts, "Manage" and "See all", no handlers, "See all" as a link, the dialog and the host's own handler, a logo, Spanish, the brand of the host, a host administrator, and their list when it did not load |
| `src/stories/organization/organization-switcher.fixture.js`         | The session and the services of the stories, by props. It holds a deleted and a switched-off link that must not be listed. No story goes to the network                                                                                                                                                                                                                                                                                                                                        |
| `tests/organization-switcher.test.js`                               | 40 tests: the texts in both languages with the same marks and the board's wording; which links are listed; the active organization; the order, the recent ones, the count, the locale; the search; the colour of the avatar; pending counts; what is remembered (ids only, version, limits); the keys; where the popover opens on each board                                                                                                                                                   |

## Not verified

- **In Storybook.** The stories were not opened. Their interactions were run in Node with a DOM
  that has no layout: 21 pass whole; `FiveOrganizations`, `FiftyOrganizations`, `TriggerAtTheBottom`
  and `Condensed` pass up to their measurements (48 and 44 px, 320 px, the 8 px gap, the scroll of
  the list) and stop there. `At375` and `At1140` pass, but their measurements mean nothing without
  layout. **Nobody has seen the component drawn**, so nothing was compared with the boards by eye.
- **A host.** None of the products that mount it was opened with this version. Sommatic and VCA
  have a sidebar test that mentions the switcher; they were not run.
- **Against a running service**, on 2026-12-18 in the laboratory of the client portal: the full
  and the condensed trigger and the open list with one organization, at 1140 and 375 px. The
  change of organization and the list of the administrator were not run.
- **A screen reader.** Roles, names and focus are asserted in the stories; nobody listened to them.
- **The font.** The root asks for Karla as the access shell does. `styles.css` forces the system
  font on `span`, `button` and `a` inside the territory of the SDK, here as in the access family.

## Not built

- A page for "See all my organizations": the action only calls the host.
- A fresh list of the organizations of the person: the service has no route for it.
- `SWITCHER_COPY` and `switcherCopyOf` are not exported from the package.

## The trigger has no border (2026-12-18)

The button that opens the switcher is drawn without a border; on hover its background takes the
tint of the theme, and the focus ring stays. A request of the founder while looking at the client
portal: the border made noise in a sidebar footer. More corrections of the switcher are owed.

