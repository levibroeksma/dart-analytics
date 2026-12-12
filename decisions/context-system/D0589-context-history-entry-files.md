---
id: D0589
status: accepted
date: 2026-12-12
origin: contemporaneous
original-date:
tags: [context-map, ci, merge-conflicts]
scope: repository
decision-makers: [owner]
consulted: []
informed: []
supersedes:
superseded-by:
---

# Context history entries are one file per change, the shared history file is frozen

## Context and Problem Statement
Every PR prepended its version entry to the top of `docs/architecture/00-Context-Map-History.md` and bumped its `updated:` date. Two open PRs therefore always edited the same lines. The `merge=union` attribute in `.gitattributes` only applies to a local merge; GitHub ignores it, so every second PR showed a merge conflict (PR #1466 against #1465 on 2026-12-12), and both PRs also claimed the same version number (1.273.0). The freeze sits at 1.274.0, the last entry written into the file (PR #1466).

## Decision Drivers
* Parallel PRs must never conflict on the context history, with no manual rebase.
* No new CI step that writes to a PR or to `main` (`main` takes signed commits through PRs only).
* Existing entries stay as they are.

## Considered Options
* One dated file per change in `docs/context-history/`, no version number
* A pending entry file per PR that the decision bot renames to its 1.x version once checks are green
* Keep the single file and the union attribute (status quo)

## Decision Outcome
Chosen option: "One dated file per change", because a new file never touches a line another PR touches, and with no number there is nothing to clash or renumber. The 1.x counter was a label nothing reads, and PR #1466 proposes release versions from tags.

### Consequences
* Good, because the history can no longer cause a merge conflict or a duplicate version.
* Good, because no bot or workflow change is needed.
* Bad, because history now lives in two places: the frozen file up to 1.274.0 and the folder after it, and entries of one day order by slug, not by merge time.
* Neutral, because `check-history-versions.sh` keeps guarding the frozen file and now checks entry names.

### Confidence
High — the conflict was reproduced locally by merging PR #1466 into main without the union attribute; one file per PR is the same mechanism that keeps decision records conflict-free.

### Revisit When
Something starts to need an ordinal version for context-map changes, or the folder grows large enough that a single listing becomes unwieldy.

### Confirmation
`scripts/check-history-versions.sh` (quality workflow) fails an entry above 1.274.0 in the frozen file and any file in `docs/context-history/` not named `YYYY-MM-DD-<slug>.md`; `scripts/test-check-history-versions.sh` proves each case.

## Pros and Cons of the Options
### One dated file per change
* Good, because it needs no CI and cannot conflict or clash.
* Bad, because the 1.x sequence ends.

### Pending entry numbered by the bot
* Good, because it keeps the 1.x sequence.
* Bad, because the bot and its gate grow a second job, and two PRs numbered before either merges still clash, as decision ids do.

### Status quo
* Bad, because every concurrent PR pair conflicts on GitHub.

## Evidence / More Information
* Owner request in the project thread, 2026-12-12: design it like the pending decisions so these conflicts cannot happen.
* PR #1466 (`mergeable_state: dirty`): the only conflicting file was `00-Context-Map-History.md`.
