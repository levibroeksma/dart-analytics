# Singles Training V4 — design

This spec is for the builder of ruleset version `SINGLES_V4`. It adds a Professional difficulty, a target set without the bull (PAW) and the 180 Around the Clock scoring to Singles Training. Rules source: `docs/game-rules/rulesets/singles-training.md`.

## Intent

Players get a harder level and two known drills. An unchanged setup must play as V3 does: 21 targets, easy, standard scoring.

The owner delegated every rules and design choice to the recommended option. Each choice below states its reason.

## Goals and non-goals

- Goal: the 3 open `V2+` rows named above, for solo and 1v1.
- Goal: sessions stored under `SINGLES_V1`, `SINGLES_V2` and `SINGLES_V3` replay and resume unchanged.
- Non-goal: online multiplayer.
- Non-goal: the 180 Around the Clock tiebreak round. Equal totals are a tie.
- Anti-goal: an edit of a live schema or a stored fact.

## Approaches

| Approach | Trade-off |
| --- | --- |
| **A. One `SINGLES_V4` with a target set and one more scoring value, on the existing engine class (chosen)** | Every combination comes from independent settings. One schema rule ties 180 Around the Clock to the numbers. |
| B. A `variant` setting (`CLASSIC`, `PAW`, `ONE_EIGHTY`) | One control picks a named drill. It has no place for PAW with Accuracy, and it says the same thing as `scoring_mode` twice. |
| C. A ruleset version or game type per variant | Isolates each drill, but copies every registry row for the same visit rules. |

A fits because the engine already reads its path length from `target_order` and its points from a table. The Track kernel needs no new setting.

## Rules decided

| Question | Choice | Reason |
| --- | --- | --- |
| What does Professional do? | All 3 darts of a visit must hit the current target. A miss ends the run as Hard and Extreme do. | It is the next step of the same rule. The check stays at the third dart, so every visit still holds 3 darts. |
| Which darts count as a hit? | Any ring of the current target, under every scoring value | Accuracy already works this way with Hard and Extreme. |
| Does PAW combine with difficulty? | Yes, with all 4 levels | The hit check does not depend on which targets are played. |
| Does PAW combine with Accuracy? | Yes. A perfect run is 60 points. | Accuracy scores each number on its own. |
| Does PAW combine with order? | Yes, with all 3. High → low is 20 to 1, the source's Reverse PAW. | The order only arranges the targets in the set. |
| Is 180 Around the Clock a Scoring value or a separate toggle? | A Scoring value | Accuracy and 180 both redefine the points, so they exclude each other. One control makes that plain. |
| Does 180 Around the Clock play the bull? | No. The schema refuses it with the bull set, and setup sends the numbers. | "A perfect run totals 180" holds only for 20 targets. |
| Does Order stay editable under 180? | Yes, Low → high by default | The total does not depend on the order. The default is the source's 1 → 20. |
| Does 180 combine with difficulty? | Yes, with all 4 levels | Easy is the source's rule. The other levels use the same hit check. |
| Which capture modes? | 180 and PAW: both. Accuracy: board capture only, as in V3. | The keypad knows single, double and treble. It does not know the outer single. |
| Equal totals in 1v1 | A tie | The tiebreak round is deferred. |
| Seats | 1 or 2, DartBot allowed | Same as V3. |

No combination is refused except 180 with the bull, and Accuracy with the keypad.

## Config

`SinglesV4Config`, strict, is V3's config with these changes:

| Key | Values |
| --- | --- |
| `target_set` | `NUMBERS_AND_BULL`, `NUMBERS_ONLY` |
| `target_order` | each target of the set exactly once: 21 targets, or 20 without 25 |
| `difficulty` | `EASY`, `HARD`, `EXTREME`, `PROFESSIONAL` |
| `scoring_mode` | `STANDARD`, `ACCURACY`, `ONE_EIGHTY` |

`target_set` is stored next to `target_order` so that Play again can build a new order and statistics can group runs without reading the array.

## Engine

- `requiredHitsFor("PROFESSIONAL")` is 3 darts.
- `ONE_EIGHTY` reads a fixed points table: single 1, double 1, treble 3. Like `ACCURACY`, it does not read `points_single`, `points_double` and `points_treble`.
- The path, the last target and the completion check already follow `target_order`.
- Stage, turns and darts do not change: one stage per seat, 3 darts a turn, `score` is the board score, no stored intent. Points stay derived.

## Registration

Key union, schema map, snapshot type, capability rows (modes, stats tags, game type, DartBot), `SEAT_CAPS` 2, validator registry, session progress, play data. Seed `0107_singles_training_v4_ruleset.sql` adds the `ruleset_versions` row. Seed `0007` adds the 2 mode rows. There is no migration and no new preset: setup lays the V4 keys over the existing preset, as V3 does.

## Setup and play

- Setup starts every new session on `SINGLES_V4`. Play again keeps the finished session's own version.
- New toggle TARGETS: `1-20 + Bull` (default) or `1-20`. It is hidden while 180 is picked, because 180 fixes the set. The earlier choice comes back when 180 is dropped.
- DIFFICULTY gains a fourth option, Professional. Its pill reads "Pro", because the full word is clipped on a 390 px phone.
- SCORING shows under both capture modes. Board capture offers Standard, Accuracy and 180. The keypad offers Standard and 180.
- The Design System artifact could not be reached (`not found`), so no frame was approved. The form reuses `ToggleSetting` and adds no style. The owner checks the form in the PR.

## Statistics

`training-result` groups runs by version, difficulty and scoring. It gains `target_set` for `SINGLES_V4`, so a 20-target run never shares an average or a best with a 21-target run. Group keys of older versions do not change, so the section version stays 1, as `mode` does for `DOUBLES_TRAINING_V2`.

## Testing

Each option, each allowed combination across targets, scoring and difficulty, both refusals, undo and rebuild on a 20-target path, ties, and one log folded under V3 and a default V4.

## Risks

- A V4 default run and a V3 run play the same but land in separate statistics groups. V1 to V3 already do so, by design of the `ruleset_version_key` group.
