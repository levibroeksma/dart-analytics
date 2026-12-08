---
name: finishing-a-dart-branch
description: Use together with superpowers:finishing-a-development-branch on this repo — replaces that skill's Step 4 menu with Dart Analytics' fixed choice (Option 2, push and open a PR, every time) and names the gates that stand in for "run the test suite".
---

# Finishing a Dart Analytics Branch

The delta only. Everything `superpowers:finishing-a-development-branch` says still applies except where contradicted below.

## Step 1 is wider than "the test suite"

`npm test` alone does not prove this repo green. Invoke the `run-all-gates` skill — it dispatches the `check-*.sh` scripts and `validate:app` by changed area, and each result is reported explicitly. A gate failure stops the finish exactly as a test failure does.

## Before Step 4: ask about the design sync

When the branch executed a superpowers plan, ask the owner whether to run the design sync before the push: `syncing-design-system` skill § 12 (D524). A yes runs the sync on this branch, so its changes land in the same PR.

## Step 4: skip the menu — Option 2, every time

Do not present the three options. Do not ask which one. Go straight to **Push and Create PR**.

The Hard Invariant in root `CLAUDE.md` already requires every completed task's branch to reach `main` via PR promptly, so there is no choice left to offer. Option 1 (merge locally) is forbidden outright — `main` is never merged into directly.

- **Open the PR, don't just push.** After `git push -u origin <branch>`, create the PR immediately; check for a PR template first.
- **Leave a pending decision to the bot.** A `decisions/**/pending-*.md` record needs no label or other action. `quality / decision-ledger` (required) stays red while anything is pending; once every other check is green, `decision-ids.yml` numbers the record, commits, and CI re-runs on that commit (`DECISIONS.md` steps 7–9). Do not treat that red ledger check as a failure to fix while other checks are still running or red. On an id race, update the branch from `main`; the bot renumbers. The `ready-to-merge` label is a manual fallback only (`DECISIONS.md` step 9).
- **Watch it from creation.** Call `subscribe_pr_activity` on the new PR in the same step that opens it, never later and never only when asked (D540). While subscribed, fix every gate or test failure and push until CI is fully green on the current head (reproduce, fix, run the check locally first); then call `unsubscribe_pr_activity`. Never unsubscribe on a red or pending run. Where the harness has no such tool, say so in the completion report.
- **Drive it to green.** The posture is "PRs you created — yours to drive": for every CI failure or review comment, push a fix or reply explaining why not. Never leave a wake silent.
- **Judge a failure by its head.** A `check_run` event names its `head_sha`. When that is not the branch's current HEAD, the run is superseded by a later push: wait for the run on the current head instead of investigating the old one.
- **Stack on a live base only.** Target `main` once the base branch has landed (`branch-stack-cap` fails a PR whose base already merged). In a chain of more than two PRs, PR 3 onward targets `main` and its body names the PRs whose commits it carries.
- **Never `--no-verify`.** A pre-commit or pre-push hook failure is fixed at its cause and re-staged, never bypassed.

## Step 6: cleanup

Unchanged — Option 2 preserves the worktree for PR iteration. It is removed once the branch lands; a worktree still present after its PR merges is a defect (D293, D312).

## Everything else is upstream

Step 2 (detect environment), Step 3 (confirm the base branch), the discard path and its typed `discard` confirmation are unchanged. Read them there.
