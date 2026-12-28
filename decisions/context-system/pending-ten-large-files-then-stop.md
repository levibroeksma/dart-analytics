---
id: pending
status: accepted
date: 2026-12-28
origin: contemporaneous
original-date:
tags: [context-system, maintainability]
scope: repository
decision-makers: [owner]
consulted: []
informed: []
supersedes:
superseded-by:
---

# Ten large files are split, the other files below 85 wait for a feature

## Context and Problem Statement
D0694 lists the files below a maintainability of 85, and the list can only shrink. After two batches 68 files were left. Most of them score 82 to 85 and are read easily as they are, so splitting them all costs review time for little gain. Ten of them were large or central.

## Decision Drivers
* The owner prefers small files.
* The owner asked for no over-engineering, code that scales, and YAGNI.
* A split adds imports, which lowers the score of the files around it.

## Considered Options
* Work through all 68 files.
* Split the ten large files, then stop (chosen).
* Stop at once.

## Decision Outcome
Chosen option: "split the ten large files, then stop", because those hold most of the gain. The other files stay on the `mi_floor` list and improve when a feature touches them. No helper is shared across games only to lower a duplication number.

### Consequences
* Good, because the files that change most often are now small and split by concern.
* Good, because the gate still holds every new file to 85 and keeps the listed files from getting worse.
* Bad, because 60 files stay on the list, `play-lifecycle.ts` (84.6) and the Around the Clock engine (84.9) among them.
* The services are split into files, where D0552 split only their functions, inside the file.

### Confidence
High: the split changes no behaviour and the gate of D0694 stays as it is.

### Revisit When
A listed file changes often enough to be in the way, or the list stops shrinking.

### Confirmation
`mi_floor.below` in `scripts/quality-benchmarks.json`, checked by `scripts/check-quality-benchmarks.sh`.

## Pros and Cons of the Options
### Work through all 68 files
* Good, because the list would be empty.
* Bad, because most of the files gain a point or two for a full review each.

### Split the ten large files, then stop
* Good, because each split makes a file that was hard to read easy to read.
* Bad, because 60 files keep a score below 85 for now.

### Stop at once
* Good, because it costs nothing.
* Bad, because the largest services and stores stay hard to read.

## Evidence / More Information
Decided: 2026-12-28

* Owner, 2026-12-28: "Without overengineering and keeping everything scalable, while also applying YAGNI, what can we still win?", then the choice "Ten large files, then stop".
* Builds on D0694.
