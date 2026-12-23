---
id: pending
status: accepted
date: 2026-12-23
origin: contemporaneous
original-date:
tags: [ci, decisions, github-actions]
scope: repository
decision-makers: [owner]
consulted: []
informed: []
supersedes: D0575
superseded-by:
---

# Decision ids are assigned on main, right after the merge

## Context and Problem Statement
D0575 numbered a PR's pending records on the PR branch once its CI was green. The id was the next one free on `main`, so two PRs open at the same time got the same id: nothing on `main` showed that the first PR already held it. Whichever merged second then needed a merge from `main` and a renumbering, and conflicted wherever both had written the id.

## Decision Drivers
* No two PRs can hold the same id, however long they stay open.
* No PR is edited, re-run or blocked because of an id.
* `main` keeps its signed-commit and pull-request rules for everyone else (D289).

## Considered Options
* A. PRs merge with pending records; a job on every push to `main` numbers them and commits to `main` as a GitHub App that may bypass the ruleset.
* B. A merge queue numbers the merge candidate.
* C. Keep numbering on the branch, but also skip ids held by other open PRs.
* D. Drop numeric ids and cite records by slug only.

## Decision Outcome
Chosen option: "A", because one job, run one at a time on `main`, is the only writer of ids, so a clash is impossible rather than repaired.

### Consequences
* Good, because a PR with a decision goes green like any other and never carries an id that can change.
* Good, because a failed run loses nothing: records stay pending and the next push to `main` numbers them all.
* Bad, because the App can push to `main` past the ruleset, so its private key must be guarded as such.
* Bad, because each merge that brings a decision is followed by a second commit on `main`, which starts the push workflows again.
* Bad, because migrations, seeds and workflow files may not hold a pending citation: the bot must not rewrite them. They name the record's slug instead.
* Neutral, because a stacked branch that cites its base PR's records updates with `scripts/merge-main.sh` instead of one plain merge.

### Confidence
Medium — the numbering and the stacked update are proved on real git histories in the tests; the App's bypass can only be proved by the first run on `main`.

### Revisit When
The repository moves to an organisation, where a merge queue is available, or GitHub stops App tokens from bypassing rulesets.

### Confirmation
`scripts/check-decision-pending.sh` dry-runs the numbering on every PR; `app/tests/scripts/decisions/pending.test.ts` lands two concurrent PRs and a stacked one.

## Pros and Cons of the Options
### A. Number on main after the merge
* Good, because ids are allocated from the tree they are committed to.
* Bad, because it needs an identity that may commit to `main`.
### B. Merge queue
* Good, because the id would be inside the merge commit.
* Bad, because GitHub offers merge queues to organisation repositories only; this one is owned by a user account.
### C. Reserve ids across open PRs
* Good, because nothing commits to `main`.
* Bad, because ids still depend on the order and state of other PRs, and two runs can still race.
### D. Slugs only
* Good, because nothing is ever numbered.
* Bad, because more than 600 records and their citations use ids.

## Evidence / More Information
Decided: 2026-12-23, by the owner in the project thread: "The ID should be awarded during merge, so this can't create any conflicts anymore". Builds on D0564.
