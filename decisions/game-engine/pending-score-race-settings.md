---
id: pending
status: accepted
date: 2026-12-27
origin: contemporaneous
original-date:
tags: [game-engine, ruleset, frontend, setup]
scope: repository
decision-makers: [owner]
consulted: []
informed: []
supersedes:
superseded-by:
---

# A fixed game value becomes a setting on a new ruleset version, or a row of the rules card

## Context and Problem Statement
35 setup pages showed read-only rows such as a target or a finish rule. The owner calls such a game unfinished: a value on a setup page is something a player can choose, or it belongs in the rules. The live configuration schemas are strict and stored sessions parse against them, so an option cannot be added to them. How does a shipped game gain settings?

## Decision Drivers
* A setup left alone must play as it did.
* Stored sessions must resume, replay and play again unchanged.
* The same work repeats for some thirty games, so each game must need little code of its own.

## Considered Options
* One new ruleset version per game that carries all its settings, with defaults that play the first version.
* Optional fields on the live schema.
* A preset per combination of settings.

## Decision Outcome
Chosen option: "One new ruleset version per game that carries all its settings, with defaults that play the first version", because it leaves stored sessions alone and one engine reads both versions.

* The settings card holds only what a player can change. Fixed values are rows of the rules card (`InfoSection` `facts`).
* Two or three named choices are a `Toggle`, on or off a `Switch`, a number in a range a `RangeSlider`. The owner asked for the slider in place of the stepper.
* The defaults live once, in `app/src/lib/game/rulesets/default-settings.ts`. Setup starts on them and an engine lays the stored config over them.
* Setup starts the new version for every new session. Play Again repeats the version that was played, with every setting.
* The game card and the statistics keep the first key, since all versions share the `game_types` row.

This record comes with Bull 500 V3, Neighbours V2, Ace V2, Fives V2, Gotcha V2, Gold Hunt V2, Blackjack Darts V2 and Indy 500 V2. The other groups follow it.

### Consequences
* Good, because no migration is needed: every option is a fact of the configuration snapshot.
* Good, because a later option is again a new version, and the older ones stay readable.
* Bad, because results grouped by ruleset key separate the sessions before and after this change.
* Bad, because a personal best can now mix targets under one key.

### Confidence
High: the owner approved the screens and options on 2026-12-27, and the engine tests of the first versions pass unchanged in behaviour.

### Revisit When
* A game needs an option that changes what is captured.
* The owner wants results compared per setting.

### Confirmation
The V2 and V3 cases in `app/tests/modules/game/`, `app/tests/services/rulesets/settings-versions.test.ts` and `app/tests/lib/game/settings-versions-play.test.ts`.

## Pros and Cons of the Options
### One new ruleset version per game that carries all its settings, with defaults that play the first version
* Good, because the live schema stays closed.
* Bad, because each game has two keys to register.

### Optional fields on the live schema
* Good, because no new key is needed.
* Bad, because the schema is strict and live, and a stored config would no longer say which rules it was played under.

### A preset per combination of settings
* Good, because setup sends no overrides.
* Bad, because three settings of three values already need 27 presets.

## Evidence / More Information
* Decided: 2026-12-27
* `docs/superpowers/specs/2026-12-27-game-settings-design.md`
