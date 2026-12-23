---
id: pending
status: accepted
date: 2026-12-24
origin: contemporaneous
original-date:
tags: [context-system, branch, worktree]
scope: repository
decision-makers: [owner]
consulted: []
informed: []
supersedes:
superseded-by:
---

# The main-commit hook checks the branch of the session's folder

## Context and Problem Statement
`.claude/hooks/block-main-commit.py` read the branch of the folder its own process started in. A session in a linked worktree can run the hook from the main checkout. With `main` checked out there, the hook refused every commit and push on the task branch.

## Decision Drivers
* Work in a linked worktree on a task branch must be able to commit and push.
* A commit, merge or push on `main` stays blocked.

## Considered Options
* Read the branch in the payload's `cwd`, and in every folder the command moves to
* Read the branch in the payload's `cwd` only
* Keep the process folder, and keep the main checkout off `main` while worktrees are active

## Decision Outcome
Chosen option: "Read the branch in the payload's `cwd`, and in every folder the command moves to", because it follows the session and still catches a command that leaves the worktree for a folder on `main`.

The folders are the `cwd`, each `cd` target and each `git -C` target. One of them on `main` or `master` blocks the command. A missing or unknown `cwd` falls back to the process folder.

### Consequences
* Good, because parallel worktree sessions can commit while the main checkout is on `main`.
* Bad, because a session whose `cwd` is on `main` is refused even when the command first moves to a worktree.
* Bad, because a folder named by a shell variable is not resolved, so the hook does not see that branch.

### Confidence
Medium — the fixture test covers the payload forms; the hook has not yet run from `main` in a live worktree session.

### Revisit When
The hook payload stops carrying `cwd`, or a commit reaches `main` through a folder the hook did not resolve.

### Confirmation
`scripts/test-block-main-commit.sh` runs 23 cases in the `quality / structure` job, 12 of them with a linked worktree.

## Pros and Cons of the Options
### Read the branch in the payload's `cwd`, and in every folder the command moves to
* Good, because `git -C <main checkout> commit` from a worktree is refused.
* Bad, because the hook parses `cd` and `git -C` with regular expressions, not a shell parser.

### Read the branch in the payload's `cwd` only
* Good, because it is the smallest change.
* Bad, because a `cd` or `git -C` to a folder on `main` passes.

### Keep the process folder, and keep the main checkout off `main` while worktrees are active
* Good, because no code changes.
* Bad, because it depends on everyone remembering it.

## Evidence / More Information
Decided: 2026-12-24

* Extends D0550, which set the command forms the hook reads.
