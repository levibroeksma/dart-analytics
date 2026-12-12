---
id: pending
status: accepted
date: 2026-12-12
origin: contemporaneous
original-date:
tags: [game-engine, engine, visit-points, validator]
scope: repository
decision-makers: [agent]
consulted: []
informed: [owner]
supersedes:
superseded-by:
---

# Bowling Darts folds frames through the Visit points kernel, with ties played off by a shared playoff standing

## Context and Problem Statement
Bowling Darts (`docs/game-rules/rulesets/bowling-darts.md`) is ten-pin bowling in one alley number. A frame is one to three darts, closed by its racks (a strike after one dart, two darts otherwise, up to three in the tenth). A strike or spare scores darts thrown in later frames. The highest total after ten frames wins, and tied seats throw tie-break frames scored by pins. Golf Darts already played ties off a visit at a time, with the opposite direction. A pin value depends on the inner or outer single band, which only a board coordinate gives.

## Decision Drivers
* The doc names the VISIT_POINTS kernel and `PER_SEAT` stages.
* A frame's score is not final when the frame closes, but the fold must still read one running total.
* Rule of three: Golf Darts' playoff loop would be copied a second time.
* The keypad's unbanded `SINGLE` cannot carry a pin value; Prisoner already validates the same constraint.

## Considered Options
* Hand-write the fold, scoring frames with bonuses outside the kernel.
* Fold each frame as a kernel visit whose `visitPoints` is what that frame adds to the running total (its own pins and the bonus it pays earlier strikes and spares), closing frames through the spec's `isVisitOpen`.

## Decision Outcome
Chosen option: "fold each frame as a kernel visit", because the kernel then owns visit counting and the open frame, and the running total equals the sum of visit points at every dart.

- A turn is a frame. `walkBowlingFrame` counts each dart's pins (cap at the pins standing, the same-single-band ban, fresh racks in the tenth frame) and says when the frame is done; `isVisitOpen` uses it, so the shell stamps `completedAt` at a strike or the last dart.
- `scoreBowlingFrames` scores frames 1 to 10 from counted pins; a strike or spare's score is `null` until its bonus darts are thrown, while the running total counts each bonus dart as it lands.
- Tie-break frames (turn 11 on) add no points; their pins decide the tie-break.
- `playoffStanding` (visit-points kernel) is the shared standing for a fixed-visits game with a tie playoff, `LOWEST` for Golf Darts and `HIGHEST` for Bowling Darts.
- Capture is ANALYTICS + VISUAL_BOARD only (`coordinateCapture`, `liveTotal`). `createBandedBoardValidator` (three-dart validator) gates the mode pair and rejects an unbanded `SINGLE` for Prisoner and Bowling Darts.
- V1 seats two (setup seats one guest), and the alley number is picked at setup with no default.

### Consequences
* Good, because the engine, Golf Darts and Prisoner reuse shared pieces instead of a third copy.
* Good, because every pin, mark and score is derived from the dart facts; nothing scoring-related is stored.
* Bad, because the fold re-scores the frames before each closed frame, which is quadratic in frames (at most a dozen per seat).

### Confidence
High. Engine tests cover:
* pin values, the cap, the same-single-band ban (and none for doubles), a gutter-then-treble spare
* tenth-frame racks after a strike and after a spare, and no bonus dart after an open rack
* the rules' worked example (36), held strike scores, capped bonuses and the perfect 300
* the ten-frame win, tie-break frames over two rounds, `wouldComplete`, undo and rehydration

### Revisit When
Setup can seat more than two players, the keypad learns the single bands, or a multi-game series is scheduled.

### Confirmation
`app/tests/modules/game/bowling-darts.engine.module.test.ts`, `app/tests/modules/game/visit-points-kernel.module.test.ts`, `app/tests/services/rulesets/three-dart.validator.test.ts`.

## Pros and Cons of the Options
### Hand-written fold
* Good, because bonus scoring needs no mapping onto visit points.
* Bad, because it leaves the doc's kernel unused and repeats its visit bookkeeping.

### Each frame a kernel visit
* Good, because the kernel's running points equal the bowling total at every dart, so the play screen and replay read one number.
* Bad, because a frame's visit points include bonus it pays to earlier frames, which a reader must know to interpret them.

## Evidence / More Information
Decided: 2026-12-12

* Rules: `docs/game-rules/rulesets/bowling-darts.md` (How to play, Tie-break frame, Capture).
* Built under the owner's standing request to build every described but unbuilt ruleset.
* Code: `app/src/modules/game/bowling-darts.engine.module.ts`, `app/src/modules/game/visit-points-kernel.module.ts` (`playoffStanding`, `foldPlayoffGame`), `app/src/services/rulesets/three-dart.validator.ts` (`createBandedBoardValidator`).
