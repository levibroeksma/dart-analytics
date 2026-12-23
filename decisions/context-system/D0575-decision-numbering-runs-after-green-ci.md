---
id: D0575
status: superseded
date: 2026-12-23
origin: contemporaneous
original-date:
tags: [ci, decisions, github-actions]
scope: repository
decision-makers: [owner]
consulted: []
informed: []
supersedes:
superseded-by: D0638
---

# Decision numbering starts once the rest of CI is green, and commits as a GitHub App

## Context and Problem Statement
D0564 numbers pending records in `.github/workflows/decision-ids.yml` when someone adds the `ready-to-merge` label. In practice nothing added it: the owner labelled each decision PR by hand, then clicked **Approve workflows to run**, because GitHub holds CI on a commit that `GITHUB_TOKEN` creates. Both steps were meant to be automatic. A label added by a workflow with `GITHUB_TOKEN` cannot start another workflow, so the label could not simply be automated.

## Decision Drivers
* A decision PR reaches a green `quality / decision-ledger` with no owner action.
* Ids are taken as late as possible, after the PR's other checks pass, so fewer races with `main`.
* The bot's commit stays signed, because `main` requires verified signatures (D289).

## Considered Options
* A. `workflow_run` on every PR workflow; number once every other Actions check on the head is green and only the ledger check is red; commit with a GitHub App installation token.
* B. Keep the label; have a workflow add it with a personal access token.
* C. Status quo: the owner labels and approves by hand.

## Decision Outcome
Chosen option: "A", because no one has to add the label (it stays as a manual fallback that numbers at once) and the App token both starts CI on the new commit and keeps `createCommitOnBranch` signing it.

### Consequences
* Good, because a decision PR needs nothing from the owner but the merge.
* Bad, because the owner must create and install a GitHub App and keep its private key as a secret; until then the workflow falls back to `GITHUB_TOKEN` and CI on its commit is held for approval as before.
* Bad, because `workflow_run` always runs the file on `main`, so changes to the workflow cannot be tested on their own PR.
* Neutral, because each finished PR workflow starts a short gate job that usually exits early.

### Confidence
Medium — the trigger and gate follow GitHub's documented behaviour; the end-to-end run is first seen on the next decision PR after merge.

### Revisit When
A PR workflow is added or renamed (the `workflows:` list must name it), or GitHub changes how runs from `GITHUB_TOKEN` or App tokens are approved.

### Confirmation
`decision-ids.yml` lists every workflow with a `pull_request` trigger; the next decision PR is numbered and turns green with no label and no approval click.

## Pros and Cons of the Options
### A
* Good, because no label and no PAT tied to one person.
* Bad, because the trigger list must track the PR workflows by name.

### B
* Good, because the existing label flow stays.
* Bad, because a PAT expires and acts as the owner, and something still has to decide when to add the label.

### C
* Bad, because it is the two manual steps this record removes.

## Evidence / More Information
Decided: 2026-12-08, by the owner in the project thread after PR #1395 needed both manual steps. GitHub changelog, 2026: bot-created pull requests can run workflows if approved. Builds on D0564 and D289.
