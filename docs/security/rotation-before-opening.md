# Secrets and dependencies before opening the repository

**Written: 2026-12-20** (Phase 10, local part). It records what was checked in this repository
before it is opened, what was found and what is left. It names files and kinds of finding, never
values.

## How it was checked

- Every tracked file at `HEAD` (708 files, `package-lock.json`, `dist/` and binaries excluded) was
  read with a local pattern scan: private key blocks, cloud and registry tokens (AWS, GitHub, npm,
  Google, Slack, Stripe, Azure), URLs with embedded credentials, JWTs, prefixed secret keys,
  `key/secret/token/password = "<12+ characters>"` and `*_KEY/SECRET/TOKEN/PASSWORD=` lines.
- The added lines of the whole history (408 commits, all refs) were scanned with the same kinds of
  pattern, and the list of every file ever added was searched for `.env`, key and certificate files.
- gitleaks was not run locally (no binary was downloaded); it runs in CI (`.github/workflows/secrets.yml`).

## Findings in tracked files

No credential was found. Every candidate is a fixture or a path:

| Path | Kind of candidate | What it is |
|---|---|---|
| `src/services/base/api.service.js` | URL with credentials | A comment naming the format the code rejects |
| `src/services/oauth/client/oauth-client.service.js` | `secret:` assignment | The path of a route |
| `src/services/security/account-security/account-security.service.js` | `password:` assignment | The path of a route |
| `src/stories/auth/access/*.stories.jsx`, `access-service.fixture.js` | api key and token literals | Story placeholders (`story-…`), not keys of any environment |
| `src/stories/organization/**` | token literals | Story placeholders for invitations and sessions |
| `src/stories/vault/VeripassVault.stories.jsx` | password literals | Invented vault items shown in the stories |
| `tests/organization-applications-flow.test.js` | client secret literal, URL with credentials | A fake secret of a test client; a hostile address the test expects to be refused |
| `tests/person-verification-flow.test.js` | 43-character token | A fixture of the phone hand-off token format |
| `tests/vault-crypto.test.js`, `tests/vault-flow.test.js`, `tests/vault-tools.test.js` | password and TOTP secret literals | Test inputs; the TOTP secret is the common Base32 example used in TOTP test vectors |

In the history, the only candidates are the same story placeholders (first added in `69475ea`). No
`.env`, key or certificate file was ever committed.

## Environment files

- `.env` exists in the working copy and is **not tracked** (it was not opened).
- `.gitignore` covered `.env` and `.env.*.local` only; it now ignores every `.env.*` except
  `.env.sample` and `.env.example`.
- `rollup.config.cjs` loads `.env` and writes three service addresses into `dist/`
  (`VERIPASS_*_SERVICE_URL`). They are addresses, not secrets. Every published version of the
  package carries the addresses that were in `.env` when it was built.

## To rotate before opening

Nothing from this repository needs rotation: no secret is tracked, now or in the history.

Before the repository is opened, the maintainers should still decide:

- whether the public history keeps the current 408 commits or starts new (the commit metadata
  carries personal author emails);
- whether `package.json` `repository`, `bugs` and `homepage` should name the repository that will be
  public (they say `github.com/veripass/veripass-react-sdk`; the current remote is another
  organization). npm provenance fails when `repository` does not match the publishing repository.

## Dependencies

`npm audit`, 2026-12-20:

| | Critical | High | Moderate | Low | Total |
|---|---|---|---|---|---|
| Before, all dependencies | 2 | 26 | 33 | 1 | 62 |
| After, all dependencies | 0 | 5 | 27 | 0 | 32 |
| Before, runtime only (`--omit=dev`) | 0 | 12 | 11 | 0 | 23 |
| After, runtime only (`--omit=dev`) | 0 | 2 | 6 | 0 | 8 |

What was done: the fixes `npm audit fix` offers within the declared ranges, applied package by
package with `npm update` so that two of its changes stayed out: it moved `@link-loom/react-sdk`
from 1.1.70 to 1.1.81 (that version is chosen by the maintainers) and `react-router-dom` from 6 to 7
(a major). No `--force`, no major version, `package.json` unchanged; only `package-lock.json`
changed. Direct dependencies that moved: `axios` 1.14.0 to 1.22.0, `postcss` 8.5.6 to 8.5.35,
`rollup` 4.57.1 to 4.71.1, `@babel/core` 7.29.0 to 7.29.21, and `storybook`,
`@storybook/react-webpack5`, `@storybook/addon-controls`, `@storybook/addon-links` and
`@storybook/addon-onboarding` 8.6.15 to 8.6.20. After it: build, Storybook build and the unit tests
on Node 20 and 26 pass.

What remains, and why:

| Package | Severity | Path | Why it stays |
|---|---|---|---|
| `dompurify` (through `monaco-editor`) | high | `@link-loom/react-sdk` → `@monaco-editor/react` → `monaco-editor` 0.58.0, which pins `dompurify` 3.4.17 | Needs a release of `@link-loom/react-sdk` (or of `monaco-editor`) |
| `react-router`, `react-router-dom`, `@remix-run/router` | high, moderate | The 6.x line resolved in this lockfile. The bundle leaves `react-router-dom` external, so the host's own version is the one that runs | Fixed only in 7.x: a major version |
| `@cyntler/react-doc-viewer`, `ajv` | moderate | Direct dependency; `ajv` 7 through it | No fixed version published |
| `@storybook/react-webpack5`, `@storybook/addon-essentials` and their webpack, `uuid`, `css-what` chain | high, moderate | Storybook 8 (development only) | Fixed only in Storybook 9 or later: a major version |
| `rollup-plugin-postcss`, `rollup-plugin-copy`, `@rollup/plugin-commonjs` and their `svgo`, `cssnano`, `glob` chain | moderate | Build tooling (development only) | Fixed only in a major version of each plugin |

The CI gates (`npm audit --omit=dev` and OSV-Scanner) fail until the runtime findings are gone.
