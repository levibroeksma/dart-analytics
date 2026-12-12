---
id: pending
status: accepted
date: 2026-12-12
origin: contemporaneous
original-date:
tags: [game-engine, engine, scoring, visit]
scope: repository
decision-makers: [owner]
consulted: []
informed: []
supersedes:
superseded-by:
---

# Gotcha's kill rule lives in its own fold, outside the Visit points kernel

## Context and Problem Statement
Gotcha (`docs/game-rules/rulesets/gotcha.md`) is a count-up race to exactly 301 on visit totals with a bust past 301, which the Visit points kernel already expresses (`goal`). Its kill rule is new: a clean visit that ends on an opponent's total resets that opponent to 0. The kernel folds one seat at a time and has no view of other seats.

## Decision Drivers
* The kernel's per-seat fold (`foldVisitPoints`) cannot see another seat's total.
* Fives, Ace and Bull 500 fold through the kernel unchanged; a kernel change would need a differential proof for all three.
* The owner decided the visit total decides a visit: touching 301 mid-visit does not end it (2026-12-12).

## Considered Options
* Add a cross-seat hook to the kernel.
* Step every turn through `applyVisitPointsTurn` in write order inside Gotcha's own fold and apply the kill there.

## Decision Outcome
Chosen option: "Gotcha's fold steps every turn through `applyVisitPointsTurn` with `GOTCHA_RULES` (`goal` 301, a visit scores its total) and, after a closed visit that did not bust and left the thrower above 0, resets every opponent on the thrower's new total to 0, counting kills made and suffered". The engine is a `SHARED`-stage spec on the game shell with keypad `visitInput` (RECREATIONAL + QUICK_SCORE) and coordinate capture (ANALYTICS + VISUAL_BOARD), as Score Training. V1 seats two; the engine takes four.

### Consequences
* Good, because the kernel and its three callers are untouched.
* Bad, because the kill is a second rule site next to the kernel; a later cross-seat game should move the hook into the kernel rather than copy this fold.
* Neutral, because two seats can never share a total above 0 (the visit that would put them there kills), so a multi-kill cannot arise and a zero visit never kills.

### Confidence
High — the fold is small and covered by a rehydration test at two to four seats.

### Revisit When
A second game needs a rule that changes another seat's Visit points total.

### Confirmation
`app/tests/modules/game/gotcha.engine.module.test.ts`.

## Pros and Cons of the Options
### Kill in Gotcha's own fold
* Good, because the kernel and its callers do not change.
* Bad, because the cross-seat rule sits beside the kernel, not in it.

### Cross-seat kernel hook
* Good, because a later cross-seat game could reuse it.
* Bad, because it changes the kernel for one caller and needs a differential proof for Fives, Ace and Bull 500.

## Evidence / More Information
Decided: 2026-12-12

* Rules: `docs/game-rules/rulesets/gotcha.md` (Kill, Ends when).
* Owner decision on the mid-visit 301 question: project thread, 2026-12-12.
