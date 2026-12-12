---
id: pending
status: accepted
date: 2026-12-12
origin: contemporaneous
original-date:
tags: [game-engine, engine, kernel, elimination]
scope: repository
decision-makers: [agent]
consulted: []
informed: [owner]
supersedes:
superseded-by:
---

# Castle runs on the Elimination kernel with fixed lives and bricks in seat ext

## Context and Problem Statement
Castle (`docs/game-rules/rulesets/castle.md`) gives every seat a number and a castle of 0 to 15 bricks. A dart in your own number builds your castle; a dart in another seat's number removes bricks from that seat's castle; the first castle to 15 wins on that dart. The rules doc named the Visit points kernel, which folds each seat on its own and books points from a visit's total; Castle's darts change another seat's state one dart at a time.

## Decision Drivers
* One dart can change another seat (attack), as in Killer.
* The game ends on the dart that makes 15, mid-visit.
* No seat is ever out: a castle at 0 keeps playing.

## Considered Options
* Visit points kernel, per seat, with the cross-seat attack in the game's own fold (as Gotcha's kill).
* Elimination kernel with lives that never move, bricks in seat `ext`, `onDart` for build and attack, and `decidedWinner` for 15 bricks.

## Decision Outcome
Chosen option: "Elimination kernel with fixed lives", because the kernel already owns per-dart cross-seat changes, the shared stage, the rota and a ruleset-decided winner (Prisoner's `decidedWinner`), so Castle needs no kernel change and no fold of its own. `startingLives` is 1 and no change touches it; `onDart` returns the thrower's or the owner's new `ext` (single 1, double 2, treble 3; cap 15, floor 0; bulls, misses and unowned numbers change nothing); `onVisitClose` counts visits; `decidedWinner` names the seat on 15. `castle.md`'s Kernel header now reads ELIMINATION, and its stage is the shell's one `EXERCISE_BLOCK` (as Killer) rather than a `LEG`. V1 seats two, as Killer: the setup screens seat one guest.

### Consequences
* Good, because the kernel and its callers are untouched, and Castle reuses Killer's setup, validator and subtitle through shared helpers.
* Bad, because the kernel's lives and `out` flags are carried but meaningless for Castle.
* Neutral, because the stage is an `EXERCISE_BLOCK`, as every game-shell engine opens, not the `LEG` the rules doc first named.

### Confidence
High — engine tests cover build, attack, cap, floor, no-ops, the mid-visit win and the fold from facts.

### Revisit When
A second game wants a score race without lives on a shared board, or the kernel splits lives from cross-seat effects.

### Confirmation
`app/tests/modules/game/castle.engine.module.test.ts`.

## Pros and Cons of the Options
### Elimination kernel, fixed lives
* Good, because per-dart cross-seat changes and a decided winner are already kernel hooks.
* Bad, because lives are unused state.

### Visit points kernel with an own-fold attack
* Good, because the doc named it.
* Bad, because the kernel books per visit, so the attack and the mid-visit win would both live outside it, as a second hand-written fold.

## Evidence / More Information
Decided: 2026-12-12

* Rules: `docs/game-rules/rulesets/castle.md` (How to play, Capture).
* Kernel: `app/src/modules/game/elimination-kernel.module.ts`; Prisoner's `decidedWinner` (D516).
