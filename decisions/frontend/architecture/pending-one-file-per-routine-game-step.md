---
id: pending
status: accepted
date: 2026-12-24
origin: contemporaneous
original-date:
tags: [routines, games, step-adapter, merge-conflicts]
scope: repository
decision-makers: [owner]
consulted: []
informed: []
supersedes:
superseded-by:
---

# A routine game step is one file per game, collected by folder

## Context and Problem Statement
Several threads add routine games at the same time. Each game added itself at the end of the same lists: the step adapter registry, the server eligibility table, the play page, the summary module, their tests and three docs. On 2026-12-24, after PR #1601 merged, #1602 and #1604 conflicted with `main` in 22 and 23 files, most of them these lists. Timestamped migration names had already removed the same problem from `database/`.

## Decision Drivers
* Two PRs that each add a game touch no common line.
* A game present on one side only (client, server, page) still fails a test.
* Client code never imports `services/**`, and only `lib/` may wrap a play factory (D0341).

## Considered Options
* A. One file per game in a client, a server and a panel folder, collected with `import.meta.glob`.
* B. Keep the lists, sorted, so new entries often land apart.
* C. Keep the lists and stack the PRs instead of running them in parallel.

## Decision Outcome
Chosen option: "A", because a new file can never conflict with another PR's new file.

### Consequences
* Good, because adding a game edits no shared source file, test or doc list in the routine code.
* Good, because the three folders are compared by one test instead of three hand-kept lists.
* Bad, because `import.meta.glob` hides the import from a plain search and from tools run with `tsx`; a script outside Vite cannot load the registries.
* Neutral, because the exercise step kinds keep their lists, and per-game lists outside the routine code (ruleset types, capabilities, replay presenters) stay as they are.

### Confidence
High — two sample branches that each add a game merge without a conflict.

### Revisit When
A script outside Vite needs the registries, or exercise steps are again built in parallel.

### Confirmation
`app/tests/lib/training/routines/adapters/game-step.registry.test.ts` compares the client, server and panel folders.

## Pros and Cons of the Options
### A. One file per game
* Good, because conflicts are impossible rather than rare.
* Bad, because one game is spread over three small files.
### B. Sorted lists
* Good, because it is a small change.
* Bad, because neighbouring entries still conflict, and imports and unions multiply the chance.
### C. Stacked PRs
* Good, because nothing changes in the code.
* Bad, because games wait for each other.

## Evidence / More Information
Decided: 2026-12-24, by the owner on a decision card in the project thread. Builds on D0341. Closes #1594.
