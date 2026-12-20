# Security policy

`@veripass/react-sdk`, the React component library of Veripass, is part of Veripass, an identity service. We take reports about its security seriously
and we thank everyone who reports a problem privately and gives us time to fix it.

> **Draft.** The channel, the times and the bounty below are placeholders until the maintainers
> confirm them. They follow the policy of the Veripass backend service. Until then, use the private
> channel of the repository host.

## How to report a vulnerability

Report privately. Never in a public issue, pull request, discussion or social network.

1. **GitHub private vulnerability reporting** (preferred, once enabled for this repository): the
   **Security** tab, then **Report a vulnerability**.
2. **Email:** `security@<domain to be confirmed>`: a placeholder, not monitored yet. An encryption
   key will be published here with the address.

Please include, as far as you can:

- the affected component, version or commit, and the browser or runtime;
- what an attacker can do and what they need first (a session, a role, a position in the network);
- the steps to reproduce it, or a proof of concept that touches only accounts and data you own;
- whether you have told anyone else.

Redact real personal data and real secrets: test identities and values are enough. Write in English
or Spanish.

## What happens next

These are targets, not guarantees, while the project has few maintainers:

| Step | Target |
|---|---|
| Acknowledge the report | 3 business days |
| First assessment and severity (CVSS v4) | 10 business days |
| Fix for a critical or high severity flaw | 30 days |
| Fix for a medium or low severity flaw | 90 days |
| Status updates while it is open | At least every 14 days |

## Disclosure

We follow coordinated disclosure. We agree a date with you, by default when the fix is released or
90 days after the report, whichever comes first, and earlier if the flaw is exploited in the wild.
We publish a GitHub security advisory, request a CVE where it applies, and credit you by the name
you choose, or not at all if you prefer.

## Bounty

There is no bug bounty program at this time. If one is started, its scope and rewards will be
published here.

## Supported versions

Fixes are released on the latest published `1.1.x` version of `@veripass/react-sdk` on npm. Earlier
versions do not receive fixes: update to the latest one.

## Scope

In scope:

- The source in this repository: the components and hooks in `src/`, the services that call the
  Veripass API (`src/services/`), the session and transport kept in the browser (`src/config/`,
  `src/hooks/`), passkeys (`src/utils/webauthn.js`) and the vault cryptography
  (`src/utils/vault-crypto/`).
- The published npm package `@veripass/react-sdk`, including what the build writes into `dist/`.
- A flaw in a dependency bundled into the package, when it can be exploited through the package.

Out of scope:

- Problems in the Veripass backend service: report them to that repository through its own
  `SECURITY.md`. If you are unsure where a problem lives, report it here and we will route it.
- Problems in third-party dependencies that are already public: tell us if they affect this code
  in a way that is not yet fixed, and report them upstream as well.
- Denial of service by volume, spam, social engineering of people, and physical attacks.
- Findings that need a compromised device or browser, a malicious browser extension, or physical
  access to an unlocked device of the victim.
- Self-XSS, clickjacking of pages with no sensitive action, missing security headers or best
  practices without a demonstrated impact.
- Reports produced by automated scanners without a reproducible impact.
- A check that exists only in a screen of the SDK. The SDK is not a security boundary: the service
  decides what a person may do, by route. If the service accepts the bypass too, report it to the
  backend.
- Storybook stories and their stand-in services (`src/stories/`): they run only in a developer's
  browser, against fixtures.
## Safe harbor

We will not take legal action against, or ask a provider to act against, anyone who researches in
good faith within this policy. Good faith means that you:

- test only against accounts, organizations and data you own or have explicit permission to use,
  and preferably against your own local copy of the software;
- stop as soon as you reach data that is not yours, do not keep it, and tell us in the report;
- do not degrade the service for others, do not use the problem beyond what is needed to show it,
  and do not plant persistence;
- give us a reasonable time to fix it before you share details with anyone else.

If a third party takes legal action against you for research that followed this policy, we will
make it known that your research was authorized. If something in this policy is unclear, ask at
the email above before you act.
