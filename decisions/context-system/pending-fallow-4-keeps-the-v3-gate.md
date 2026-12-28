---
id: pending
status: accepted
date: 2026-12-28
origin: contemporaneous
original-date:
tags: [context-system, gate, CI, dependency]
scope: repository
decision-makers: [owner]
consulted: []
informed: []
supersedes:
superseded-by:
---

# fallow 4 is adopted with the gate as strict as under fallow 3

## Context and Problem Statement
fallow 4 (#1710) renames commands and config keys, moves every JSON finding into a `findings` array, and lowers 12 rules from `error` to `warn`. Following only the renames leaves CI green while complexity, unresolved imports and duplicate exports no longer fail it. fallow is a pinned dev tool (D0548); no app code ships with it.

## Decision Drivers
* A version bump must not weaken a gate silently.
* The ratchet rows (D0549) must keep measuring the same thing.

## Considered Options
* Take fallow 4 with its new defaults.
* Take fallow 4 and pin the lowered rules to `error` (chosen).
* Stay on fallow 3 and ignore the major in `dependabot.yml`.

## Decision Outcome
Chosen option: "Take fallow 4 and pin the lowered rules to `error`", because the same probe files fail under both versions and the tool stays current.

### Consequences
* Good, because both duplication rows read the same numbers as under fallow 3 (1.4760 % and 15.0174 % on the same tree).
* Bad, because `mi_lowest_file` is re-baselined from 78.1 to 76.0: v4 counts every `?.`, which costs `routine-play.data.ts` 2.1 points without a code change.
* Neutral, because the `dupes` note of D0395 is gone: v4 leaves clone groups off the `Failed:` line. `check-dupes.sh` still holds them.

### Confidence
High: both versions ran side by side on the same tree.

### Revisit When
A fallow major changes rule defaults, the report shape or `health_score.formula_version`.

### Confirmation
`app/.fallowrc.jsonc` lists the 12 rules under `rules`. `scripts/check-dupes.sh` fails on a report without `findings`; `scripts/test-check-dupes.sh` proves it.

## Pros and Cons of the Options
### Take fallow 4 with its new defaults
* Good, because the config stays shorter.
* Bad, because complexity and unresolved imports would only warn.

### Take fallow 4 and pin the lowered rules to `error`
* Good, because the gate keeps its v3 strength.
* Bad, because the config names 12 rules that a later major may rename.

### Stay on fallow 3
* Good, because nothing changes.
* Bad, because fixes and new-syntax support stop arriving.

## Evidence / More Information
Decided: 2026-12-28

* PR #1710.
* fallow's `docs/backwards-compatibility.md`, §§ "Migration to v4" and "Complexity values and function names in v4".
