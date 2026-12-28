---
id: pending
status: accepted
date: 2026-12-28
origin: contemporaneous
original-date:
tags: [context-system, gate, CI, maintainability]
scope: repository
decision-makers: [owner]
consulted: []
informed: []
supersedes:
superseded-by:
---

# Every production file keeps a maintainability of at least 85

## Context and Problem Statement
D0549 records one number for the worst file, `mi_lowest_file`, with a target of 80. Moving to fallow 4 set it to 76.0, and the owner called that far too low: the threshold has to be 85 to 90. On 2026-12-28 the average file scored 90.8, while 80 of 952 production files scored below 85 and 388 below 90. One number for the worst file says nothing about the other 79, and lets a new file land at 77.

## Decision Drivers
* The owner asked for a threshold between 85 and 90.
* New code must meet it from the first day; existing files cannot all be refactored in one change.
* The gate must not be reachable by loosening a recorded number.

## Considered Options
* Raise the `mi_lowest_file` target only.
* A threshold of 85 for every file, with a list of the files below it that can only shrink (chosen).
* A threshold of 90 for every file.

## Decision Outcome
Chosen option: "a threshold of 85 for every file, with a list of the files below it that can only shrink", because it binds new files at once and shows what is left to refactor. `mi_floor` in `scripts/quality-benchmarks.json` holds the threshold, the listed files with the value each was recorded at, and a margin of 0.5 that a listed file may dip by. `scripts/check-quality-benchmarks.sh` fails on an unlisted file below 85, on a listed file below its value minus the margin, and on a listed file that reached 85 and was not taken off. `--update` raises or removes entries and never adds or lowers one. The target of `mi_lowest_file` moves from 80 to 85.

### Consequences
* Good, because a new or split file below 85 fails CI.
* Good, because the length of the list is the work left.
* Bad, because a file with 36 imports or more cannot reach 85 however simple it is, so registries have to be split.
* Bad, because moving a listed file to another path makes it a new file, so it has to reach 85 in that change.

### Confidence
High for 85: two of the lowest files reached it by splitting and by replacing repeated optional reads with tables. Low for 90, which 388 files miss.

### Revisit When
The list is empty: raise the threshold towards 90, or keep 85.

### Confirmation
`scripts/check-quality-benchmarks.sh`, in the `quality / app` job and `.husky/pre-push`; `scripts/test-check-quality-benchmarks.sh` proves each rule on fixtures.

## Pros and Cons of the Options
### Raise the `mi_lowest_file` target only
* Good, because nothing new is needed.
* Bad, because a target does not fail anything, and new files may still land as low as the worst one.

### A threshold of 85 for every file, with a shrinking list
* Good, because it holds from the first day without a refactor of 80 files at once.
* Bad, because the list has to be worked off.

### A threshold of 90 for every file
* Good, because it is the top of the range the owner named.
* Bad, because 388 of 952 files miss it, and a file with six imports needs almost no branches to reach it.

## Evidence / More Information
Decided: 2026-12-28

* Owner, 2026-12-28: "I want to set a threshold of 85~90% for maintainability. The current 76% is way too low".
* Extends D0549; its eight rows stay.
* `.claude/skills/validate-app/references/fallow-scoring.md` has the formula and what raises a file's score.
