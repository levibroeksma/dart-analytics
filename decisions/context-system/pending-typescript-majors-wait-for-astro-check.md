---
id: pending
status: accepted
date: 2026-12-16
origin: contemporaneous
original-date:
tags: [context-system, CI, dependencies, typescript]
scope: repository
decision-makers: [owner]
consulted: []
informed: []
supersedes:
superseded-by:
---

# TypeScript majors wait until astro check supports them; Dependabot ignores them

## Context and Problem Statement
Dependabot opened #1489, TypeScript 6.0.3 to 7.0.2. TypeScript 7 is the native Go port and ships no compiler API until 7.1. `@astrojs/check` 0.9.12, which runs the type gate (`scripts/check-types.sh`), peers `typescript@^5 || ^6` and refuses 7.0, so `npm ci` fails with ERESOLVE and the type gate cannot run. A new major PR would arrive every week and fail the same way.

## Decision Drivers
* The type gate (`astro check`) stays; it is the only check of `.astro` types.
* No weekly red PR that nobody can merge.
* The ignore must not be dropped by accident.

## Considered Options
* A. Close #1489 and ignore TypeScript semver-major updates in `.github/dependabot.yml`
* B. Close #1489 only
* C. Leave #1489 open until Astro supports TypeScript 7
* D. Install TypeScript 7 and run `astro check` against `@typescript/typescript6`

## Decision Outcome
Chosen option: "A. Close #1489 and ignore TypeScript semver-major updates", because the type gate cannot run on 7.0 and an ignore stops a weekly failing PR, while minor and patch updates of TypeScript 6 still arrive in the grouped PR.

### Consequences
* Good, because Dependabot stops opening TypeScript major PRs that cannot pass.
* Bad, because a TypeScript major no longer arrives by itself; someone has to lift the ignore when Astro's tooling supports it.
* Neutral, because the ignore also holds back a TypeScript security fix that only ships in a new major; minor and patch fixes still arrive.

### Confidence
High — the TypeScript 7.0 announcement states it ships no API and that Astro tooling should stay on 6.0.

### Revisit When
`@astrojs/check` (or its successor) supports a TypeScript 7 release, expected after TypeScript 7.1 ships its new API.

### Confirmation
`scripts/check-dependabot-config.sh` fails unless the npm entry ignores `typescript` for `version-update:semver-major` only; `scripts/test-check-dependabot-config.sh` covers removing it and widening it.

## Pros and Cons of the Options
### B. Close #1489 only
* Bad, because Dependabot reopens a TypeScript 7 PR on the next weekly run.
### C. Leave #1489 open
* Bad, because the PR stays red and holds one of the 5 open-PR slots.
### D. Run astro check against @typescript/typescript6
* Bad, because two TypeScript versions would type-check the same code differently, and the gate would no longer test the installed compiler.

## Evidence / More Information
* https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/
* #1489 CI: `npm error peer typescript@"^5.0.0 || ^6.0.0" from @astrojs/check@0.9.12`
* Owner chose option A on 2026-12-16. Decided: 2026-12-16.
