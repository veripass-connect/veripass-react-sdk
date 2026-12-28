# Styles: what the SDK owns and what it takes from the host

**Written: 2026-12-18** (Phase 7, base). State: the leaks are closed and the structural classes
are namespaced. The classes that carry a theme are not migrated yet: they wait for the theme that
comes with the approved designs.

## The rule

A component of the SDK must look the same in a host with Bootstrap, in a host with another
version or theme of Bootstrap, and in a host without it. And the SDK must change nothing of the
host outside its own markup.

Order of preference for a style, as the `loom-react` skill says: a namespaced Bootstrap class
(`veripass-*`), then a standard MUI component, then styled-components. Icons only from
`@mui/icons-material`.

## The three stylesheets

| File | What it is | How it reaches the host |
|---|---|---|
| `src/styles/bootstrap-namespaced.css` | A build of Bootstrap 5.3 where every class is `veripass-*` and every variable `--veripass-*`. Generated: never edit it | Injected into `<head>` when the SDK is imported |
| `src/styles/styles.css` | The SDK's own rules | Same |
| `src/styles/fonts.css` | Imports the Karla font from Google Fonts | Same. See "Open" |

`npm run build:css` rebuilds the first one from `src/styles/_bootstrap-namespaced.scss`
(Sass, then `postcss-prefixer`). The build is reproducible: running it without changes leaves the
file as it is.

Parts of Bootstrap in the namespaced build: root, utilities, type, images, containers, grid,
helpers, form labels, buttons, card, alert, spinners. **No reboot.** Card, alert, spinners and form
labels were added on 2026-12-18: components already used `veripass-alert`, `veripass-alert-danger`
and `veripass-card`, which had no rule.

## The territory of the SDK

Rules that reach elements by tag (`h1`, `span`, `a`, `button`) apply only inside the territory:

- anything inside an element with the class `veripass`, and
- any element that carries a class of the SDK (`veripass-*`), with everything inside it.

In CSS: `:where(.veripass, [class*='veripass-'])`. `:where()` keeps those rules as weak as a bare
tag selector, so nothing gained priority.

Only 3 of the 115 components wrap their markup in `.veripass`. **A new component puts
`className="veripass"` on its root.** The second half of the rule exists so the other 112 keep
their look.

## What was leaking, and is closed

| Leak | Effect on the host | Now |
|---|---|---|
| `h1..h6, span, strong, button, .btn, a { font-family: system-ui ... !important }` in `styles.css`: only the first selector of the list had `.veripass` | Every heading, span, link and button of the host product was forced to the system font | Scoped to the territory |
| `h1..h6, small, mark { margin: 0 }` at the top of the namespaced Bootstrap | Headings of the host lost their margins | Scoped to the territory |
| `:root { --bs-*: ... }` in `styles.css`, with the stock values of Bootstrap | Replaced the theme variables of the host (colors, fonts, radius) whenever the SDK was injected after the host's stylesheet, which is the usual order | Removed. Nothing in the SDK read them |
| `.rounded-circle`, `.text-truncate`, `.img-thumbnail`, `.avatar-xl`, `.logout-checkmark` | Redefined classes the host may own | Removed or renamed to `veripass-*` |
| `@keyframes spin`, `dash`, `text` | Replaced an animation of the host with the same name. `spin` only had the `-webkit-` form | `veripass-logout-dash`; the other two were unused |

**The new families inside a host** (found in the client portal on 2026-12-18; Storybook never
showed it because it does not load this sheet the way a host does). Two rules of `styles.css`
reached the components written with MUI `Box`:

- The font rule forced the system font on every heading, span, link and button of the territory.
  It now reads `var(--veripass-font, <system fonts>)`: a family with a font of its own sets
  `--veripass-font` on its root, and on what it draws in a portal (a dialog, a menu). The access,
  organization, verification, security and people families do.
- The heading sizes (`.veripass h1`…) made a `<Box component="h2">` 31 px. They now apply to plain
  headings only: `.veripass hN:where(:not(.MuiBox-root))`. A heading drawn as a MUI `Box` brings
  its own size, weight and margin.

**A host will look different after taking this version, where it was the SDK that set its font or
its variables.** That is the host getting its own theme back. Check each host when the version is
raised.

What changes inside the SDK's own markup: a heading or a span of a component that carries no
`veripass-*` class and sits in no element that does (a dialog title drawn by MUI in a portal, for
example) is no longer forced to the system font and takes the host's.

## Classes migrated to the namespace (2026-12-18)

1,194 uses in 60 files, done by script: display, flex, grid (`row`, `col-*`, `g-*`,
`container`), spacing (`m*-N`, `p*-N`), sizing, position, overflow, text alignment and wrapping,
font weight, visibility, `rounded-circle`, `img-fluid`. They carry no theme: the namespaced rule
is the stock rule.

A namespaced row also sets the plain gutter variables (`--bs-gutter-x`, `--bs-gutter-y`), because
the selectors of `@link-loom/react-sdk` render plain `col-*` inside it.

Not touched: the stories. `VeripassOrganizationBranding.component.jsx` moved later, with its texts going to
`organization-branding.copy.js` (en, es).

## Classes that still come from the host

| Kind | Classes | Uses | Why they wait |
|---|---|---|---|
| Bootstrap with a theme | `btn`, `btn-*`, `text-<color>`, `bg-*`, `border*`, `rounded`, `shadow*`, `card*`, `badge*`, `h1..h6`, `fs-*`, `form-label`, ... (66 classes) | 291 | The namespaced build has the stock colors of Bootstrap. Moving a `btn-primary` to it today would paint it stock blue in every host. They move with the theme of each family |
| From the theme of the first host (an admin template) | `btn-action`, `btn-white`, `btn-soft-success`, `header-title`, `sub-header`, `font-11`, `font-13`, `waves-effect`, `btn-purple`, `text-purple`, `avatar-lg`, `widget-user`, ... (39 classes) | 110 | They have a rule only in the Veripass client. In any other host they do nothing. Each family replaces them with its own design |

In a host without Bootstrap these are the parts that render unstyled. Two names that had no rule anywhere (`veripass-border-radius-1`, `veripass-text-left`, 6 uses in the tenancy onboarding) were removed on 2026-12-20; nothing they drew changes.

## Light, dark and system

**Written: 2026-12-22.** The same approach as the Sommatic SDK (its commit ebefa37).

- A neutral colour is written `var(--veripass-ui-<role>, <its classic light value>)`. The
  `--veripass-ui-*` names are defined only under `[data-bs-theme="dark"]` at the end of
  `styles.css`, where they take the host's Link Loom tokens with Veripass's dark scale as fallback.
  In light the fallback is the colour the component always had, so nothing changes there.
- Roles: `text-primary`, `text-secondary`, `text-tertiary`, `text-disabled`, `bg-page`,
  `bg-surface`, `bg-muted`, `bg-hover`, `bg-selected`, `border`, `border-strong`, `link`, `danger`,
  `danger-line`, `accent` with `accent-fg` (what goes on top of it), and the tone pairs `error`,
  `warn`, `info`, `done` (`-bg`, `-fg`).
- `accessThemeOf()` and `ACCESS_TONES` return these variables; so do the `text*`, `surface*` and
  `border*` entries of `THEME_COLORS`. Classes for markup: `veripass-bg-surface`,
  `veripass-bg-muted`, `veripass-text-ink` (in place of `veripass-bg-white`, `veripass-bg-light`,
  `veripass-text-dark`, which never change).
- **The accent changes with the mode** (2026-12-27). The Veripass navy, or the `brandPrimary` of the host, cannot be seen on a dark
  ground. `accessThemeOf().accent` is `var(--veripass-ui-accent, <brand>)`: in dark it is the link tone of the host (`--ll-link`),
  and `accentForeground` is the page colour. It works as a fill and as ink.
- **The MUI theme of the host does not reach the SDK**: a paper, a chip, a switch, a disabled field or an icon left with the MUI
  default arrives in its light version. A paper takes `floatingPaperOf(colors)` (dialog, menu, popover, list of an autocomplete).
  A component drawn with plain MUI fields puts `veripass-fields` on its root, and `styles.css` gives them the dark scale.
- Not converted, on purpose: a cover image and the logo over it, status accents (teal, amber,
  rose), white text on a coloured fill, and any colour used as data: shown as text, saved, sent,
  compared, tinted with a hex suffix or given to an SVG attribute, a canvas or the QR helper. Never
  run colour maths on a `var()`.
- Light by design: a contract's paper, a QR code square, an ID document frame.

## Icons

`<i className="bi bi-check">` (18 places) and `mdi mdi-plus` are now MUI icons: the icon fonts were
never shipped, so in most hosts nothing was drawn. One `mdi mdi-crop-free` is left in
`VeripassQuickUserBiometricsSelfie.jsx`, which is rewritten with the face capture.

## Storybook

`npm run storybook` did not start: the story of `VeripassUserManager` imported its component one
folder too high. Fixed. Storybook loads no Bootstrap, so it is the test of "a host without it".

**See every screen in both modes** (2026-12-27): the toolbar has "Mode" (light, dark), or `&globals=mode:dark` in the address of a
story. It sets `data-bs-theme` as a host does, and there is no MUI theme, so it shows what a host shows. A new screen is not done
until it was looked at in dark. The 842 stories were measured in dark (text under 3:1, icons under 2.5:1, light papers):
what is left is on purpose, QR codes and one decorative dot.

Checked there on 2026-12-18, at 1140 px: sign-in, sign-up, quick user preview, quick user create,
team list. A probe heading, span and button added to the page outside the SDK kept the browser's
own font and margins, and `:root` had no `--bs-primary`.

## Open

- **The theme.** Light, dark and system follow the host (see above). The namespaced Bootstrap
  keeps its stock colours; the host's brand keeps coming through `ui.theme`.
- **The Karla font** is fetched from Google Fonts by every host that imports the SDK (three
  components use it). A request to a third party from every page, and a host with a strict
  content policy blocks it. To be served from the SDK or dropped.
- **Texts.** Every component in use takes its texts from a `*.copy.js` in `en`, `es` and `zh`,
  with `locale` and `ui.copy`. The retired ones (`VeripassTenancy*`, the quick standard create, the
  old profile edit and preview, the quick KYC, the legacy standard sign-in) keep English.
- **Navigation.** 16 components call `useNavigate` and 11 places write `window.location`; one
  component offers `onNavigate`.
- **Verified in one host:** the client portal, in its laboratory, on 2026-12-18. No other host was
  opened with this build.
