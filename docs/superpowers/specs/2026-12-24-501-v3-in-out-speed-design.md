# 501 V3 In Rules, Out Rules and Speed 501 — Architecture Design

> **Date:** 2026-12-24
> **Status:** Design choices delegated by the owner; screens not yet seen by the owner
> **Branch:** `worktree-501-v3-in-out-speed-b5bbca`
> **Rules input:** `docs/game-rules/rulesets/501.md`
> **Scope:** ruleset `501_V3` — double in, master in, master out, straight / open out, Speed 501
> **Out of scope:** any change to `501_V1` or `501_V2`; Speed 501 with 2 or more seats; new statistics sections for the new rules; the clock starting at the first throw

This spec is for the builder of `501_V3` and for the owner who reviews the pull
request. It names what the version stores, which rules it applies, and which
choices were made without the owner in the room.

## Why

`501.md` listed 5 wanted rows that `501_V2` cannot play. The rows add in rules,
out rules and a race against a clock. One version ships all 5, because they
share one config, one setup form and one engine.

**Success:** a player can pick any in rule with any out rule, and a solo player
can race the clock. A player who changes nothing gets the 501 of today.

**Failure, even if it works:** a 501 average, checkout percentage or best leg
that mixes rules and so changes meaning; a stored visit that claims darts
nobody reported; an old session that no longer replays or resumes.

## Constraints

- Live versions are frozen. `501_V1` and `501_V2` keep their schema and behaviour.
- QUICK_SCORE stores a visit total and no dart rows. The server rejects dart rows.
- VISUAL_BOARD stores every dart with its real board score.
- No migration. Config lives in a JSON snapshot, so new keys need none.
- No new screen. Setup reuses `Toggle`, `Switch` and `Stepper`; play reuses the countdown components.

## Approaches

**A. One V3 config with rule fields and a duration (picked).** `501_V3` is the V2
config with wider `check_in` / `check_out` enums and a `duration_type` /
`duration_value` pair. The engine stays one class and asks a small rules module
what opens and what finishes a leg. Trade-off: the engine class serves 3
versions, so V1 and V2 behaviour rests on their snapshots carrying the
standard rules.

**B. A separate Speed 501 game or version.** The clock would live apart from the
in and out rules. Trade-off: two versions, two presets and two setup forms for
one game, and Speed 501 could not use double in without a third.

**C. A new engine class for V3.** V1 and V2 code would stay untouched.
Trade-off: about 800 lines copied, and every later fix lands twice.

A is picked. The rules file says Speed 501 is "501 as written", and V2 already
runs on the V1 engine class with its own snapshot.

## Config

`FiveOhOneV3Config`, strict:

| Key | Value | Default in the preset |
| --- | --- | --- |
| `starting_score` | 2–999 | 501 |
| `check_in` | `STRAIGHT_IN`, `DOUBLE_IN`, `MASTER_IN` | `STRAIGHT_IN` |
| `check_out` | `DOUBLE_OUT`, `MASTER_OUT`, `STRAIGHT_OUT` | `DOUBLE_OUT` |
| `max_darts_per_turn`, `max_visit_score` | as V2 | 3, 180 |
| `duration_type` | `MATCH`, `MINUTES` | `MATCH` |
| `duration_value` | null for `MATCH`; 3–30 for `MINUTES` | null |
| `legs` | race; null for `MINUTES` | as the V2 preset |
| `sets`, `win_by_two` | as V2; null for `MINUTES` | null |

`duration_type` uses the word `MINUTES` because the countdown components already
read `configSnapshot.durationType === 'MINUTES'`. Speed 501 therefore gets the
clock, the pause button and the resume prompt without a change to them.

## Rules decided

1. **What opens and finishes.** A double is any double or the inner bull (50). A master adds the triples. The outer bull (25) is neither. *Reason:* the engine already counts the inner bull as a double, and 25 is a single.
2. **Opening.** Each seat opens each leg for itself. Darts before the opening dart count 0. The opening dart counts.
3. **A bust voids the opening.** If the opening visit busts, the seat is closed again. *Reason:* a bust restores the state before the visit, and QUICK_SCORE stores only a 0, so any other rule would make the two capture modes disagree.
4. **Rest of 1.** A bust under double out and master out. Playable under straight out, on a single 1.
5. **Reaching 0 on a dart the out rule refuses** is a bust, as today.
6. **Speed 501 is solo.** Setup locks the switch off when a second seat is present, and the server refuses it. *Reason:* seats share one `LEG` stage, so separate runs have no shape in the fact log.
7. **Expiry.** The app's clock calls it. The next visit to close ends the session: the open visit, or one more visit if none was open. Its checkout counts. *Reason:* `121_V2` ends the same way, so the timed X01 games share one expiry rule.
8. **The cut leg** stays a `LEG` stage with its visits. Nobody won it, so it adds no completed leg.
9. **Clock range** is 3–30 whole minutes, default 10. *Reason:* this is the range of the other timed games, and it contains the 5 and 10 the source names.
10. **Start score 3.** Double in with double or master out, and master in with double out, cannot be won from 3: the opening dart leaves 1. The setup and the config schema refuse it.
11. **Reload after expiry.** The store keeps the number of closed visits at expiry. A reload therefore knows whether the last visit was played. A finished run whose upload failed uploads again.
12. **Clock start** is the opening of the play screen, not the first throw. *Reason:* the shared countdown works that way. The source says first throw; the pause button covers the gap.

## Facts

| Fact | Value |
| --- | --- |
| Dart row (`VISUAL_BOARD`) | the dart's own board score, also before the opening dart |
| `totalScore` | what counted: from the opening dart on, or 0 for a bust or an unopened visit |
| Dart rows (`QUICK_SCORE`) | none, as today |

A seat is **open in a leg** when the rule is `STRAIGHT_IN`, or when an earlier
visit of that seat in that leg has `totalScore > 0`. In the visit being thrown,
a qualifying dart opens it. A qualifying dart scores at least 2, so an opening
that stood always leaves a positive total. The state is derived and never stored.

**QUICK_SCORE before the opening.** The player types the total from the opening
dart on, and 0 when the visit did not open the leg. The app does not ask which
dart opened, so it stores no claim about it. A closed seat may only enter a
total that 3 darts can make with a qualifying dart first: 170 at most for
double in, 180 for master in. The app refuses any other total with a message.
The screen says so while the seat is closed.

**Known limit.** Under QUICK_SCORE a stored 0 may be a bust, three misses or an
unopened visit. `501.md` records this.

## Finishing in QUICK_SCORE

| Out rule | When the total reaches 0 |
| --- | --- |
| Double out | the dialog of today: double confirmed, darts at a double, darts to finish |
| Master out | the same dialog asks for a double, a triple or the bull; it asks no dart counts |
| Straight out | no dialog; the total is the checkout |

Master out skips the counts because "darts at a double" describes double out
only. A finish the out rule cannot make in 3 darts is refused. If the seat was
closed, the dialog offers only dart counts that can also open the leg: 101 under
double in takes 3 darts, not 2.

**Known limit.** The server checks a quick-score total against the start score
and the 180 maximum. It does not refuse a total that a closed seat cannot open
with; only the app does that.

## Checkout suggestions

- Double out keeps the existing chart, unchanged.
- Master out and straight out get a computed route: the fewest darts, then the highest-scoring darts first.
- No route is shown while the seat is closed. The screen shows what opens the leg instead.
- A route appears only when it fits in the darts left in the visit, as today.

## Statistics

Every existing 501 figure means "open in, double out, no clock". The existing
aggregates (game page, home, career) therefore count a 501 session only when its
snapshot says that. A snapshot without the keys counts as standard, so `501_V1`
and `501_V2` rows are untouched, and a default V3 session counts like a V2 one.

Sessions under other rules still appear in the session list, the result screen
and the replay. The filter sits in the statistics repository next to the
start-score filter, so it needs no view change and no migration.

Checkout percentage exists for double out only. The V3 result screen hides it
for the other out rules. Under double in, darts thrown before the opening dart
are not darts at a finishing double.

The replay marks a visit "Bust" when darts scored but the total is 0. For V3
that is also true of an unopened visit, so the replay labels it "Not open".

*Rejected:* a statistics page per rule. It is a feature of its own, and no row
in the rules file asks for it.

## DartBot

DartBot plays every in and out rule in both capture modes. While its seat is
closed it aims at the highest double (double in), or the highest double or triple
(master in), that finishes or leaves a playable rest. From 501 that is D20 or
T20; from 32 under double in it is D16. When a finish is on, it follows the
route of the out rule. Speed 501 is solo, so it never meets a bot.

No combination of in and out rule is switched off. The only blocked
combination is Speed 501 with 2 or more seats.

## Screens

| Screen | Change |
| --- | --- |
| Setup | an In toggle, an Out toggle, a Speed 501 switch and a minutes stepper; the match-format controls hide while the switch is on |
| Play | clock and pause button for Speed 501; a "not open" hint; the finish dialog's wording follows the out rule |
| Result | Speed 501 shows legs completed and average darts per completed leg |

D0599 asks for owner-approved frames before this work. The Design System
artifact is not reachable from this account, so no frame was made. The pull
request says so and lists these controls for the owner's visual check.

## Compatibility

- Sessions under `501_V1` and `501_V2` keep their engine factory, schema, validator and labels.
- The game card starts `501_V3`. Older sessions resume and replay under their own version.

## Left to the builder

File layout, names of helpers, message wording and test structure, within the
patterns the repo already uses.
