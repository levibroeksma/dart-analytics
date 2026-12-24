---
id: pending
status: accepted
date: 2026-12-24
origin: contemporaneous
original-date:
tags: [game-engine, statistics, dartbot, frontend]
scope: repository
decision-makers: [agent]
consulted: []
informed: [owner]
supersedes:
superseded-by:
---

# 501_V3 adds in rules, out rules and a Speed clock, and 501 aggregates keep to the standard rules

## Context and Problem Statement

`docs/game-rules/rulesets/501.md` deferred double in, master in, master out, straight out and Speed 501. Quick score stores one visit total and no darts, so it cannot say which darts fell before the opening hit. The existing 501 averages and checkout rates assume straight in, double out and no clock. The rules file also left open what happens to the leg in progress when the clock runs out.

## Decision Drivers

* A stored fact must be true in both capture modes.
* Existing 501 statistics keep their meaning.
* Sessions stored under `501_V1` and `501_V2` still replay and resume.

## Considered Options

* One `501_V3` config with an in rule, an out rule and a match-or-clock switch
* A separate game type for Speed 501
* Leave the in and out rules out of quick score

## Decision Outcome

Chosen option: "One `501_V3` config", because all 5 features share the 501 leg, and every combination can store true facts.

* **Opening.** Each seat opens each leg. The opening dart counts; earlier darts keep their board score and count nothing. `totalScore` holds what counted, so the open state is derived and never stored. A bust in the opening visit also voids the opening.
* **Quick score.** The player types the total from the opening dart on, and 0 for a visit that did not open. A total that no 3 darts can make under the in rule is refused.
* **Bust.** A rest of 1 busts under double out and master out. It stays playable under straight out. A dart that reaches 0 on a refused segment busts.
* **Speed 501.** Solo only, 3 to 30 minutes, 10 by default. After the clock runs out, the next visit to close ends the session, and its checkout counts. The cut leg stays an unwon leg. The client store keeps the closed-visit count at expiry, so a reload does not grant an extra visit.
* **Statistics.** Aggregates count a 501 session only when its snapshot says straight in, double out and no clock. A missing key counts as standard. Darts thrown, games played, play time and the variation list still count every session.
* **DartBot.** It plays every in and out rule in both capture modes, and never Speed 501.

### Consequences

* Good, because every 501 average, checkout rate and heatmap keeps its present meaning without a migration.
* Good, because the session list, the result and the replay still show every session.
* Bad, because a player who only plays double in sees no 501 averages for those sessions.
* Neutral, because quick score relies on the player to leave out the darts before the opening hit.

### Confidence

Medium — the rules follow common practice, but no owner approved the setup, play and result screens yet.

### Revisit When

Players ask for averages under other in or out rules, or for Speed 501 with 2 seats.

### Confirmation

`five-oh-one-v3.engine.test.ts`, `five-oh-one-speed.engine.test.ts`, the "501 standard-rules filter" repository tests and `statistics-sql.itest.ts`.

## Pros and Cons of the Options

### One `501_V3` config with an in rule, an out rule and a match-or-clock switch

* Good, because the V2 match format, seats and presets carry over unchanged.
* Bad, because the statistics reads need a filter on the snapshot.

### A separate game type for Speed 501

* Good, because its sessions stay out of the 501 figures by themselves.
* Bad, because it needs its own engine, screens and statistics page for the same leg.

### Leave the in and out rules out of quick score

* Good, because no player has to work out the counted total.
* Bad, because quick score is the default mode, and the total from the opening dart on is a true fact.

## Evidence / More Information

Spec: `docs/superpowers/specs/2026-12-24-501-v3-in-out-speed-design.md`. Seed: `database/seeds/0103_501_v3_ruleset.sql`.
