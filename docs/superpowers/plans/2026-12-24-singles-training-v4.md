# Singles Training V4 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship ruleset version `SINGLES_V4` with Professional, PAW and 180 Around the Clock.

**Architecture:** The existing Singles engine class reads the new settings from the config: required hits, points table, and a path that follows `target_order`. Setup starts every new session on V4 and lays its keys over the existing preset.

**Tech Stack:** TypeScript, Zod, Alpine.js, Astro, Vitest, Postgres seeds.

**Spec:** `docs/superpowers/specs/2026-12-24-singles-training-v4-design.md`

## Global Constraints

- The V1, V2 and V3 schemas and results do not change.
- Defaults: `target_set` `NUMBERS_AND_BULL`, `difficulty` `EASY`, `scoring_mode` `STANDARD`.
- Seed `0107_singles_training_v4_ruleset.sql`; `ruleset_versions` id `0198f100-0000-7000-8000-000000000050`.
- No migration. No new preset. Doubles Training does not change.
- The engine, the validator, the registries and the play data land in 1 commit (`check-game-wiring.sh`).

## Review Focus

- A player picks Accuracy, then the capture mode turns to the keypad: the request sends Standard (Task 2).
- A player picks the bull, then 180: the request sends 20 targets (Task 2).
- Play again after a Random PAW run draws 20 targets, never 21 (Task 2).
- An undo of the last dart of a 20-target run reopens number 20, not the bull (Task 1).
- A visit with 2 hits and a bounce-out under Professional ends the run (Task 1).

### Task 1: Config, engine and registration

**Files:**
- Modify: `app/src/lib/game/rulesets/{types,refinement-contract,seat-limits,capabilities}.ts`, `app/src/lib/types.ts` if the barrel needs it, `app/src/services/rulesets/{registry,singles-training/singles-training.validator}.ts`, `app/src/modules/game/{singles-training.engine,session-progress}.module.ts`
- Create: `database/seeds/0107_singles_training_v4_ruleset.sql`. Modify: `database/seeds/0007*`, `database/verification/0007*`, `database/README.md`
- Test: the matching files under `app/tests/`

**Interfaces (produces):**
- `SinglesV4Config`, `SinglesV4Snapshot` with `targetSet: "NUMBERS_AND_BULL" | "NUMBERS_ONLY"`, `difficulty: … | "PROFESSIONAL"`, `scoringMode: "STANDARD" | "ACCURACY" | "ONE_EIGHTY"`
- `singlesTrainingV4EngineFactory`, `singlesTrainingV4Validator`

- [ ] **Step 1:** Write failing engine tests that assert `status`, `targetIndex` and `totalPoints`:
  - Professional: 3 hits in any ring advance; 2 hits and a miss end the run (solo `LOST`, 1v1 the other seat wins)
  - numbers only: the 20th visit completes the run; a perfect Standard run is 180 points; Accuracy 60 points
  - 180: single 1, double 1, treble 3; a perfect run is 180 points; equal totals tie
  - each scoring value with each difficulty on 20 targets; High → low ends on 1; undo reopens the last target
  - a default V4 equals V3 on 1 log
- [ ] **Step 2:** Write failing schema, contract, capability, seat-cap, validator, progress and registry tests for the values in the spec.
- [ ] **Step 3:** Run them: `cd app && npx vitest run <files>`. Expected: FAIL.
- [ ] **Step 4:** Implement the interfaces, the registrations and the seed.
- [ ] **Step 5:** Run the tests again. Expected: PASS. Run `bash scripts/check-game-wiring.sh`.

### Task 2: Setup and play

**Files:**
- Modify: `app/src/lib/game/{target-order,singles-training-setup.data,singles-training-play.data,types}.ts`, `app/src/components/layout/games/setup/{SinglesTrainingSetupForm,ToggleSetting}.astro`
- Test: `app/tests/lib/game/{target-order,singles-training-setup.data,singles-training-play.data}.test.ts`

**Interfaces (produces):** `targetOrderFor(mode, targetSet = "NUMBERS_AND_BULL"): number[]`; setup scope field `targetSet`.

- [ ] **Step 1:** Write failing tests: every start sends `SINGLES_V4` and the 5 keys; 180 sends the numbers; the keypad never sends Accuracy; V4 resumes, previews hits per scoring value and plays again with its own settings.
- [ ] **Step 2:** Run them. Expected: FAIL.
- [ ] **Step 3:** Implement. `ToggleSetting`'s `hint` becomes optional.
- [ ] **Step 4:** Run the tests. Expected: PASS. Commit Tasks 1 and 2 together.

### Task 3: Statistics grouping

**Files:** `app/src/modules/stats/sections/training-result.module.ts`, `app/src/lib/stats/section-registry.ts` and their tests.

- [ ] **Step 1:** Write a failing test: a `NUMBERS_ONLY` run and a `NUMBERS_AND_BULL` run fill 2 groups. Only `SINGLES_V4` keys gain the field; section version stays 1.
- [ ] **Step 2:** Run it. Expected: FAIL. Implement. Run it again. Expected: PASS.

### Task 4: Verification and context

- [ ] **Step 1:** Seed a throwaway Postgres (`scripts/local-pg.sh`) and run `database/verification/`.
- [ ] **Step 2:** Check the setup form with `app/scripts/screenshot-page.mjs`.
- [ ] **Step 3:** Update the rules file, the decision record, the endpoint contract, DartBot, statistics, File Inventory and context-history docs.
- [ ] **Step 4:** Run the gates, push, and open the draft PR.
