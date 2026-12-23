# Doubles Training Hard and Challenge (DOUBLES_TRAINING_V2) — Design

Date: 2026-12-24. Rules: `docs/game-rules/rulesets/doubles-training.md` (rows labelled `V2`).
This spec is for the builder of the ruleset version and for its reviewer. The owner delegated the design choices; section 9 lists each choice with its reason.

## 1. Intent

Easy moves on after every visit. Players who want pressure need a mode that holds them on a double (Hard) or sends them back (Challenge).

- **Goals:** both modes, solo and 1v1, against a guest or DartBot, in all 3 orders.
- **Non-goals:** a new screen, a new statistics section, a visit limit, a mode change for stored sessions.
- **Failure:** a stored `DOUBLES_TRAINING_V1` session folds to another result, or the default setup starts anything but today's Easy.

## 2. Approaches

| Approach | Trade-off |
| --- | --- |
| **A. V2 holds Hard and Challenge; Easy stays on V1** (chosen) | The default start is byte-identical to today. One mode never exists under 2 keys, so Easy history stays in one group. The setup picks the key from the mode. |
| B. V2 holds all 3 modes and the setup always starts V2 | One key for new sessions, but Easy splits over 2 keys in every per-ruleset group. |
| C. Widen the V1 `mode` enum | Smallest diff, but it changes the schema of a live version, which is not allowed. |

A follows Bob's 27 V2 (D485).

## 3. Config and types

- `DoublesTrainingV2Config`: the V1 fields with `mode: z.enum(["HARD", "CHALLENGE"])`, `.strict()`, and its own `superRefine(targetOrderRefinement)`.
- `DoublesTrainingSnapshot.mode` widens to the modes of both versions, as Bob's 27 does; each schema still admits only its own modes.
- The seat status gains `LOST` (Challenge game over). The match status is unchanged: solo game over ends the session as `COMPLETE`, as Around the Clock V3 does.

## 4. Engine

One spec and one class serve both keys, with a second `dartGameEngineFactory`.

| Mode | Hit | 3 misses |
| --- | --- | --- |
| Easy | next target | next target |
| Hard | next target | same target |
| Challenge | next target | previous target; at index 0 the seat is `LOST` |

- A hit at index 20 finishes the seat in every mode.
- `recordOutcome` runs before the move, so each outcome names the target that was thrown at.
- Outcome: Easy keeps `scoreCompareOutcome`. Hard and Challenge use `livesOutcome`: the first finisher wins, else the survivor wins.
- `wouldComplete`: in Hard and Challenge, any dart that takes the active seat out of `IN_PROGRESS` ends the match.
- `refusal`: a finished match refuses darts, also when the seat to throw is still `IN_PROGRESS`.

## 5. Registration

Key union, `RULESET_CONFIGS`, `ConfigSnapshotFor`, capability maps, game type, DartBot flag, seat cap 2, games visibility (hidden, reached through the V1 card), validator, progress summarizer, seed `0100`, capability triples in `0007` and its verification. No migration and no new configuration template.

## 6. Setup and play

- Setup: a MODE toggle (Easy, Hard, Challenge) above TARGET ORDER. Easy is the default and sends today's exact request.
- Play: resume accepts both keys. Play again keeps the key, the mode and the order mode, and shuffles again for Random.
- Subtitle: `HARD · LOW → HIGH`. Easy keeps today's subtitle.
- Results title: "Game over!" for a solo game over. In 1v1: "X wins — first to finish!" or "X wins — Y is game over!".

## 7. Statistics

- `target-accuracy`, the heatmap and the double card count stored darts with their stored aim. A repeated target adds darts to its row, so no change is needed.
- `derived-aims` walks the engine reducer and passes the config, so V2 aims follow the mode.
- `training-result`: the headline becomes the number of **different** targets hit. In Easy each target is visited once, so the value is unchanged. In Challenge a target hit twice counts once.
- `training-result` also groups V2 sessions by `mode`, so Hard and Challenge never share a personal best. V1 group keys stay as they are: clients cache closed buckets by section version, and a new V1 key would split one group in 2.

## 8. DartBot

Both modes support DartBot. The bot reads its aim from the seat state, so it follows the mode. A run has no visit limit: a low-level bot can need many visits, but the match ends as soon as the player finishes.

## 9. Choices

| Question | Choice | Reason |
| --- | --- | --- |
| "D1" in other orders | The first target of the chosen order | The rule is about having no previous target. |
| Game over in 1v1 | The other seat wins at once | Same as Singles Hard and Nine Lives. |
| 1v1 metric | First to finish wins | Every Hard finisher has 21 hits, so counting hits always ties. |
| Turn parity | No equal-turn rule | No other race in the app has one; the starter picker covers fairness. |
| Visit limit in Hard | None | The rules define none; a player can abandon. |
| Easy in V2 | Not accepted | See approach A. |

## 10. Left to the builder

Names of private helpers, and the split of tests over the existing files.
