---
id: pending
status: accepted
date: 2026-12-12
origin: contemporaneous
original-date:
tags: [game-engine, engine, seats, elimination]
scope: repository
decision-makers: [agent]
consulted: []
informed: [owner]
supersedes:
superseded-by:
---

# Hare and Hounds takes its roles from seat order and fixes each visit's aim at visit close

## Context and Problem Statement
Hare and Hounds (`docs/game-rules/rulesets/hare-and-hounds.md`) is an asymmetric 1v1 chase: one seat is the Hare (on 20, throws first), the other the Hound (on 5). Its rules doc lets the players pick the Hare at setup, and counts a dart as a hit only when it lands in the number the seat stood on at the start of its visit, even after earlier darts in that visit have moved it on. The Elimination kernel's `onDart` sees the seats, not the turn, so it has no notion of where a visit started.

## Decision Drivers
* The setup and Play Again already ask who throws first, and seat that starter first.
* The Hare always throws first, so "who is the Hare" and "who throws first" are one question.
* Nothing about a role or an aim may be stored; both must be derivable from the facts.

## Considered Options
* A role field in the config snapshot, chosen on the setup form.
* Roles from seat order (seat 0 is the Hare) and the visit's aim held in the seat's kernel `ext`, reset by `onVisitClose`.

## Decision Outcome
Chosen option: "roles from seat order, aim in `ext`", because the existing starter step already chooses the first seat, so the Hare is whoever throws first and no new config field or setup control is needed. Each seat's `ext` holds its role, steps, closed visits and `aim`. `aim` is the ring number at the start of the visit: `onDart` moves the seat one step for each dart in any ring of `aim`, and `onVisitClose` sets `aim` to the seat's new number. `decidedWinner` names the Hare on its 20th step and the Hound once its ring position (steps − 1) reaches the Hare's steps, so a catch is checked after every dart and the shell closes the visit on the winning dart through `wouldComplete`.

### Consequences
* Good, because the game rides the Elimination kernel and the dart engine shell unchanged, like Castle.
* Good, because the setup form needs no role picker beyond the shared starter step.
* Neutral, because the preset carries the two starting numbers only as locked literals (`{"hare_start": 20, "hound_start": 5}`); a Handicap Start variant would make `hound_start` editable.

### Confidence
High: engine tests cover the ring, the fixed aim inside a visit, the catch on the Hound's first hit, the Hare's 20th-step win and the fold from facts.

### Revisit When
Multi-Player Hounds (more than one Hound) or a Head-Start Hare variant is built.

### Confirmation
`app/tests/modules/game/hare-and-hounds.engine.module.test.ts`.

## Pros and Cons of the Options
### Role field in the config
* Good, because the role would be explicit in the snapshot.
* Bad, because it repeats what seat order already says and needs a new setup control.

### Roles from seat order, aim in `ext`
* Good, because no new control, field or kernel hook.
* Bad, because the role is implicit in seat order.

## Evidence / More Information
Decided: 2026-12-12

* Rules: `docs/game-rules/rulesets/hare-and-hounds.md` (Config & presets, Advancing, Winning).
