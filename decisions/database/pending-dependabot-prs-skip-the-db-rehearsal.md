---
id: pending
status: accepted
date: 2026-12-08
origin: contemporaneous
original-date:
tags: [database, CI, Neon, dependencies]
scope: repository
decision-makers: [owner]
consulted: []
informed: []
supersedes:
superseded-by:
---

# Dependabot PRs skip the DB rehearsal; the lockfile counts as package.json

## Context and Problem Statement
`db-rehearsal.yml` failed on every Dependabot PR. GitHub gives a Dependabot-triggered run no Actions secrets, so `NEON_API_KEY` is empty and the job exits 1. The D471 gate also counted `app/package-lock.json` as "another change", so every npm bump rehearsed even when dbmate and the `db:*` scripts did not move.

## Decision Drivers
* A red check on every Dependabot PR hides real failures.
* `NEON_API_KEY` reaches production's Neon project; Dependabot runs execute third-party package code.
* `deploy.yml` rehearses before every apply, whatever the PR did.

## Considered Options
* A. Skip the rehearsal for Dependabot-triggered runs, and let the gate ignore the lockfile.
* B. Add `NEON_API_KEY` as a Dependabot secret.
* C. Leave the check red.

## Decision Outcome
Chosen option: "A", because it ends the false failures without giving Dependabot runs the production Neon key, and `deploy.yml` still rehearses a dbmate bump before it applies anything.

### Consequences
* Good, because Dependabot PRs show only real failures.
* Good, because a plain dependency bump no longer cuts a Neon branch.
* Bad, because a Dependabot bump of dbmate is first rehearsed at deploy time, not at review time.

### Confidence
High: the failure and its cause are in the run logs of the 2026-12-08 Dependabot PRs.

### Revisit When
Dependabot runs gain access to Actions secrets, or a dbmate bump fails at deploy.

### Confirmation
The `gate` job in `db-rehearsal.yml` writes the skip reason to the step summary.

## Pros and Cons of the Options
### B. Dependabot secret
* Good, because a dbmate bump is rehearsed at review time.
* Bad, because the production Neon key reaches runs that execute freshly bumped package code.

## Evidence / More Information
Decided: 2026-12-08. Extends D471 (the package.json-only gate). Failing runs: the `rehearse` job on PRs #1399–#1416.
