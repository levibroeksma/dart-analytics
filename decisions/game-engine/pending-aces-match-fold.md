---
id: pending
status: accepted
date: 2026-12-19
origin: contemporaneous
original-date:
tags: [game-engine, engine, play-page]
scope: repository
decision-makers: [agent]
consulted: []
informed: [owner]
supersedes:
superseded-by:
---

# Aces plays the Tennis Darts match on a shared tennis-match module, with its own point rules, and reuses the Tennis Darts screens

## Context and Problem Statement
Aces (`docs/game-rules/rulesets/aces.md`) is a tennis game on the board, like Tennis Darts (D0623). Its match is the same: Love to Game with deuce, four games to a set with a 3–3 tiebreak, 1, 3 or 5 sets, the serve passing per game. Only a point differs: an Ace is any double or either bull; the server must land one of its first two darts in the half or lose the point; every dart counts at board value with any bull 2; a tied point is thrown again. Cloning the Tennis Darts engine and screens would duplicate the whole match and every readout. The ruleset left five rule readings open, each with a proposed reading.

## Decision Drivers
* Every point, game, set and Ace must be derived from stored darts, with no new column.
* One match implementation for both games; the duplication ratchet must not rise.
* The visual board keeps its full size (Levi, 2026-12-19).

## Considered Options
* Extract the match into `tennis-match.module.ts`; each game supplies only its dart rule. Reuse the Tennis Darts play, results and setup screens with Aces' rules text.
* A separate Aces engine and screens cloned from Tennis Darts.
* One engine with an Aces flag in the Tennis Darts config.

## Decision Outcome
Chosen option: "Extract the match into `tennis-match.module.ts`", with Aces' state the Tennis Darts state plus `serverReachedHalf`.

* `tennis-match.module.ts` owns the halves, `ringValue`, `inHalf`, the point/game/set/tiebreak progression (`winTennisPoint`), the fold loop and the shell spec (`tennisMatchSpec`). Tennis Darts and Aces each keep only `applyDart` and their own Ace and value rules.
* Aces visits close at one dart (Ace), two (half missed: the receiver wins without throwing) or three; a tied return sets the point back to the serve on the same half.
* The proposed readings are played as written: every dart counts, any double is an Ace, the third dart is not thrown after a missed half, a tie restarts the whole point, the receiver throws anywhere; the tiebreak and next-set servers as in Tennis Darts.
* Play and result screens are Tennis Darts' (`tennisMatchPlay`, `TennisDartsResults` with a title, `TennisDartsSetupForm` with Aces' rows and rules); the replay presenter is shared.
* Capture is `RECREATIONAL` + `DETAILED_DARTS` and `ANALYTICS` + `VISUAL_BOARD`, through `createThreeDartValidator`.

### Consequences
* Good, because both games share one tested match and one set of screens.
* Good, because a third tennis game needs only an `applyDart`.
* Bad, because the Tennis Darts state carries a field (`serverReachedHalf`) only Aces reads.

### Confidence
High. The engine tests cover the Ace set, bull values, the missed half, every-dart totals, the tied rethrow, set and match end and refolding; Tennis Darts' tests pass unchanged on the shared module.

### Revisit When
Doubles (2v2) or adjustable points per game are built.

### Confirmation
`app/tests/modules/game/aces.engine.module.test.ts`, `app/tests/modules/game/tennis-darts.engine.module.test.ts`, `app/tests/lib/game/aces-play.data.test.ts`, `app/tests/lib/game/tennis-darts-setup.data.test.ts`.

## Pros and Cons of the Options
### Shared tennis-match module
* Good, because the match exists once.
* Bad, because the shared state type names Tennis Darts.

### Cloned engine and screens
* Good, because each game reads on its own.
* Bad, because several hundred lines repeat and the duplication ratchet fails.

### An Aces flag in Tennis Darts
* Good, because there is one engine.
* Bad, because the stored config would carry a rule switch and Aces would not be its own game type.

## Evidence / More Information
Decided: 2026-12-19

* Rules: `docs/game-rules/rulesets/aces.md` (Open questions, proposed readings).
* Code: `app/src/modules/game/tennis-match.module.ts`, `app/src/modules/game/aces.engine.module.ts`, `app/src/lib/game/aces-play.data.ts`.
