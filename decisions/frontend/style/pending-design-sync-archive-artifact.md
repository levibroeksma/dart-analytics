---
id: pending
status: accepted
date: 2026-12-11
origin: contemporaneous
original-date:
tags: [frontend, design-sync, tooling]
scope: repository
decision-makers: [owner]
consulted: []
informed: []
supersedes:
superseded-by:
---

# The design sync runs against the Design System archive artifact

## Context and Problem Statement
D0523 pointed the D499 sync at the Claude Design artifact `A7QFuSqRwpqyoXUEm7XHsW` through the `Artifact` tool, with files under `project/`. Access to that artifact ends 2026-12-14, and since 2026-12-09 all design work (stats redesign, Heatmap, screens) has happened in the archive artifact `de919ca6-8239-45ef-9a6f-c9102ae7e12b` (`https://claude.ai/artifact/UV4KESxRUBTSfEhxNEZQQA`), a multi-file page artifact with the same files at its root. Sessions reach it through the `claude-artifacts` MCP tools, not the `Artifact` tool. The owner asked (2026-12-11) for the design sync to be brought up to date and the skill updated to match.

## Decision Drivers
* The sync must target the artifact where the design actually changes.
* The old artifact becomes unreachable on 2026-12-14.
* The lock's hashes should survive the move.

## Considered Options
* Move the sync to the archive artifact and the `claude-artifacts` tools
* Keep syncing against `A7QFuSqRwpqyoXUEm7XHsW` until access ends

## Decision Outcome
Chosen option: "Move the sync to the archive artifact and the `claude-artifacts` tools". This revises only the artifact and the tool in D0523; its flow (ready marks, automatic code → design for tokens and assets, per-item owner decisions) stays. Artifact paths lose the `project/` prefix (the local mirror keeps `project/` because the CLI reads it there). Reads use `list_files` and `read_file` (≤32 paths a call, sha256-checked); publishes use `publish_files` with the live `base_version` in patch mode. The lock's `artifactUrl` is the archive URL; its hashes are unchanged because the files were copied byte for byte.

### Consequences
* Good, because the sync follows the artifact the owner edits.
* Good, because a conflicting save is refused by `base_version` instead of overwriting.
* Bad, because the artifact is capped at 512 files and reserves `_` names, which the skill must respect.
* Neutral, because `assets/brand/bg-dartboard.svg` is served with an added `xmlns`; recorded as accepted divergence.

### Confidence
High — the files and their hashes were verified against `list_files`.

### Revisit When
The design moves to another artifact or the `claude-artifacts` tools change their read/publish shape.

### Confirmation
`docs/design-system/design-sync.lock.json` names the archive URL; `.claude/skills/syncing-design-system/SKILL.md` § 1–2, 7 and 10 name its tools and paths.

## Pros and Cons of the Options
### Move the sync to the archive artifact and the `claude-artifacts` tools
* Good, because it is where design work happens now.
* Bad, because the skill's procedure changes (path prefix, read batch size, publish call).

### Keep syncing against `A7QFuSqRwpqyoXUEm7XHsW` until access ends
* Good, because nothing changes today.
* Bad, because it diffs against a stale copy and stops working on 2026-12-14.

## Evidence / More Information
D0523; owner message 2026-12-11 ("continue with the skill design"); archive artifact version 1796993123-20c5.
