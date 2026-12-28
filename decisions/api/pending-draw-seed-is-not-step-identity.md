---
id: pending
status: accepted
date: 2026-12-28
origin: contemporaneous
original-date:
tags: [statistics, routine, step, snapshot, view, seed]
scope: repository
decision-makers: [owner]
consulted: []
informed: []
supersedes:
superseded-by:
---

# The per-run draw seed is not part of a routine step's identity

## Context and Problem Statement
D0372 decision 2 keys a routine step by its index plus an md5 of its snapshot element, configuration included. Random Checkout, Double Down and Random Targets carry a `drawSeed` in that configuration, which the server mints for every run (D0424). Each run therefore got its own `step_key`, and the routine statistics listed every run as a new step with one session (#1706).

## Decision Drivers
* Two runs of an unchanged step belong to one trend.
* A key never mixes two versions of a step the player edited (D0372).
* Runs that are already stored must regroup, and completed gameplay is immutable.
* Trends of steps without a seed must not restart.

## Considered Options
* Leave `configuration.drawSeed` out of the hash in the view
* Store the seed outside the step's snapshot element
* Do nothing

## Decision Outcome
Chosen option: "Leave `configuration.drawSeed` out of the hash in the view", because the key is derived on read, so stored runs regroup without a data change and unseeded steps keep their key.

`step` and `configuration` still return the seed, because replay and the result fold draw the targets from it.

### Consequences
* Good, because the three seeded exercises show a trend, past runs included.
* Bad, because the view knows one configuration key by name. A seeded exercise that stores its seed under another key splits per run again.
* Neutral, because an old link to a seeded step's key no longer matches; the Routines tab then opens the routine's first current step.

### Confidence
High — reproduced through the training and statistics services on Postgres 16, before and after the change.

### Revisit When
A second value is minted per run into a step's configuration.

### Confirmation
`app/tests/integration/seeded-step-identity.itest.ts` runs one routine twice and expects two sessions per step. `database/verification/20261228002228_routine_step_key_without_draw_seed_checks.sql` checks that unseeded steps hash as before.

## Pros and Cons of the Options
### Leave `configuration.drawSeed` out of the hash in the view
* Good, because it needs no write and no change to the app.
* Bad, because the exception lives in SQL, away from the code that mints the seed.

### Store the seed outside the step's snapshot element
* Good, because the hash needs no exception.
* Bad, because stored runs keep their split keys, and the engines and replay read the seed from the configuration.

### Do nothing
* Bad, because these exercises can never show a trend.

## Evidence / More Information
Decided: 2026-12-28. Issue #1706; amends decision 2 of D0372 for the draw seed only.
