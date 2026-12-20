# Contributing to @veripass/react-sdk

Thank you for helping. This guide says how to set the SDK up, what a change must bring, and which
checks it must pass. Security problems are not reported here: see [SECURITY.md](SECURITY.md).

## Before you start

- Open an issue first for anything larger than a small fix, so we can agree on the approach.
- **Contributor agreement.** Before a first contribution is merged we will ask you to accept a
  contributor agreement. Its text is being prepared with the maintainers' lawyer and is not
  published yet; the pull request will link to it when it is.
- Everyone taking part follows the [Code of Conduct](CODE_OF_CONDUCT.md).

## Set up

```bash
npm ci
node --test tests/        # unit tests, Node 20 or 26
npm run storybook         # http://localhost:6006
npm run build             # dist/
```

Node 26 runs every test; Node 20 skips 5 cross-checks that need the native ML-KEM and Argon2id of
Node 26.

## What a change brings

- **The code, its test and its documentation, together.** Logic that can be tested without a
  browser gets a test in `tests/` (Node test runner). A screen gets a story in `src/stories/`, with
  a `play` function when it has an interaction worth checking. The document of its family in
  `docs/` describes the state after the change, including what is not built or not verified.
- **Backward compatible and opt-in.** A host that changes nothing must send the same requests and
  see the same screens. New behavior is behind a prop or a `configureVeripass` key.
- **No new dependency** without discussing it first in an issue: the SDK is bundled into every host.

## Code style

- JavaScript only (`.js`, `.jsx`). Formatting follows `.prettierrc` (single quotes, double quotes in
  JSX, 2 spaces, semicolons, 130 columns).
- Flat functions: guard clauses first, the happy path last, no nesting deeper than one level.
- One component per folder, with the suffixes `.component.jsx`, `.hook.jsx` and `.service.js`.
- Styles in this order: the namespaced Bootstrap classes (`veripass-` prefix), then MUI components,
  then styled-components only when nothing else works. Icons only from `@mui/icons-material`.
- No component calls `axios`: requests go through a service class in `src/services/`, named like
  the backend module it mirrors.
- Texts live in the copy objects of each family (`en` and `es`), never inline in a component.
- Every field that picks from a list is an autocomplete.
- The SDK holds no tenant, domain or key: the host passes them.

## Commits and pull requests

- Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/)
  (`feat(vault): ...`, `fix(access): ...`).
- One topic per pull request. Describe what changed, how you tested it, and what you did not verify.
- Never commit `.env` files, keys, tokens or real personal data. Fixtures use invented people and
  values.

## Continuous integration

Every pull request runs these workflows (`.github/workflows/`). All of them must pass.

| Workflow | Job | What it checks |
|---|---|---|
| `ci.yml` | Unit tests | `npm ci` and `node --test tests/` on Node 20 and 26 |
| `ci.yml` | Build and Storybook | `npm run build`, then `npm run build-storybook` |
| `ci.yml` | npm audit | `npm audit --omit=dev`: no known vulnerability in the runtime dependencies |
| `ci.yml` | OSV-Scanner | `package-lock.json` against the OSV database |
| `codeql.yml` | CodeQL | Static analysis of the JavaScript (`security-extended` queries) |
| `secrets.yml` | gitleaks | Secrets in the whole history |
| `dependency-review.yml` | Dependency review | A pull request that adds a vulnerable dependency |
| `scorecard.yml` | Scorecard | OpenSSF Scorecard of the repository (on `main` and weekly) |

Dependabot (`.github/dependabot.yml`) proposes updates of npm packages and of the pinned actions
every week. There is no linter configured in this repository yet, so CI has no lint job.

There is no headless runner for the Storybook `play` functions in this repository yet; CI builds
Storybook, which catches broken stories, but does not execute their interactions.

### Maintainer setup before enabling CI

- Every third-party action is pinned to a full commit SHA with its version in a comment. The pins
  were written without access to GitHub: run `node .github/scripts/verify-action-pins.mjs` (or
  `--write` to fix them) once, before the first run.
- `secrets.yml` needs the secret `GITLEAKS_LICENSE` when the repository belongs to an organization.
- Enable private vulnerability reporting, Dependabot alerts and code scanning in the repository
  settings. Dependency review and Scorecard publishing need the repository to be public (or GitHub
  Advanced Security).
- The `npm audit` and OSV-Scanner gates fail today: known vulnerabilities remain in the runtime
  dependencies (see `docs/security/rotation-before-opening.md`, section "Dependencies").

## Releases

The SDK is published to npm by the maintainers. `release.yml` can publish with npm provenance, but
it is **inactive**: it runs only on a pushed tag `vX.Y.Z` that is annotated, signed and verified by
GitHub, matches `package.json`, and only when the repository variable
`VERIPASS_SDK_RELEASE_ENABLED` is `true`. It never runs on a branch push. The steps to turn it on
are at the top of the workflow file.
