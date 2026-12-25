---
id: pending
status: accepted
date: 2026-12-25
origin: contemporaneous
original-date:
tags: [frontend, tips, statistics]
scope: repository
decision-makers: [owner]
consulted: []
informed: []
supersedes:
superseded-by:
---

# Paused tips use the hardest target, the best target and the miss side

## Context and Problem Statement
The paused screen shows tips from a fixed list (D526). The owner wants tips picked from the player's own statistics (#1228). The issue leaves two questions open: which statistics drive a tip, and how such a tip mixes with the fixed list and its 2-in-3 key-tip rule.

## Decision Drivers
* A tip must say something the player can act on with the next dart.
* A few darts prove nothing, so a small sample must stay silent.
* Pausing must not wait for the network.

## Considered Options
* Three per-target tips from existing sections, in 1 of 3 draws.
* Statistics tips replace the fixed tips when there are any.
* A new endpoint that composes tips on the server.

## Decision Outcome
Chosen option: "Three per-target tips from existing sections, in 1 of 3 draws", because it needs no new read model and keeps the fixed tips in view.

* The tips are the hardest target, the best target, and the side that takes over half of one target's misses. They cover the last 90 days of the game being played.
* A target counts from 30 darts (`MIN_TARGET_SAMPLE`), a miss side from 10 misses (`MIN_ROW_SAMPLE`).
* Rates come from `target-accuracy`, `double-performance` or, for 501, `double-accuracy`. The side comes from `miss-direction`, or the 501 sectors. A game or exercise without these keeps the fixed tips only.
* A statistics tip shows in 1 of 3 draws. The other draws follow the 2-in-3 key-tip rule unchanged.
* The numbers load on the first pause. The first tip is a fixed one; a failed read changes nothing.

The agent chose the statistics, the shares and the wording; the owner reviews them in the pull request.

### Consequences
* Good, because every number in a tip matches the game's statistics page.
* Good, because a game that is never paused loads nothing extra.
* Bad, because Score Training and routine exercises have no per-target statistics yet, so they get no such tip.

### Confidence
Medium: the shares and wording are untested with real play.

### Revisit When
* A scoring game or a routine exercise gets a per-target or miss-side section.

### Confirmation
`app/tests/lib/training/tips/stat-tips.test.ts` covers the thresholds, wording and sources; `tip-pick.test.ts` covers the shares; `app/tests/lib/ui/paused-tips.data.test.ts` covers loading.

## Pros and Cons of the Options
### Three per-target tips from existing sections, in 1 of 3 draws
* Good, because the sections are cached in the browser already.
* Bad, because the 1-in-3 share is a guess.

### Statistics tips replace the fixed tips when there are any
* Good, because every tip is personal.
* Bad, because three tips repeat quickly.

### A new endpoint that composes tips on the server
* Good, because one request returns finished tips.
* Bad, because it adds a contract and service for text the client can derive.

## Evidence / More Information
* Decided: 2026-12-25
* Issue #1228
* `docs/superpowers/specs/2026-11-05-paused-resume-tips-design.md`
