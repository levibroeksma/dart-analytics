# Score Training V2 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship ruleset version `SCORE_TRAINING_V2` with five scoring variants and a target score.

**Architecture:** The existing engine spec serves both keys. A new rules module turns the config into per-visit `VisitPointsRules`, so points exist only in the fold. Setup starts every new session on V2 and lays its keys over the V1 presets.

**Tech Stack:** TypeScript, Zod, Alpine.js, Astro, Vitest, Postgres seeds.

**Spec:** `docs/superpowers/specs/2026-12-24-score-training-v2-design.md`

## Global Constraints

- The V1 schema, golden log and results do not change.
- Setup defaults: `variant` `STANDARD`, `target_score` `null`. Both keys are required in the config.
- `darts.score` and `turns.total_score` hold board scores in every variant.
- `BIG_BULL`, `MULTIPLE_COUNT_UP` and `EAGLES_EYE` need `ANALYTICS` + `VISUAL_BOARD`.
- Seed `0105_score_training_v2_ruleset.sql`; `ruleset_versions` id `0198f100-0000-7000-8000-00000000004c`.
- No migration. No new preset. The routine step stays on `SCORE_TRAINING_V1`.
- The engine, the validator and the registries land in 1 commit.

## Review Focus

- A miss as dart 1 of a Multiple Count-Up visit keeps its place, so dart 2 still scores 2× (Task 1).
- An open Minus visit lowers the live total at once (Task 1).
- An Up Down total below 0 still decides the winner correctly (Task 1).
- A player with Quick Score as default starts Big Bull: the session opens on the visual board (Task 2).
- A player sets a target, then adds an opponent: the request sends `target_score: null` (Task 2).

### Task 1: Config, engine and registration

**Files:**
- Create: `app/src/modules/game/score-training-rules.module.ts`, `database/seeds/0105_score_training_v2_ruleset.sql`
- Modify: `app/src/lib/game/rulesets/{types,refinement-contract,seat-limits,capabilities}.ts`, `app/src/services/rulesets/{registry,score-training/score-training.validator}.ts`, `app/src/modules/game/{types,score-training.engine.module,session-context.module,session-progress.module}.ts`, `database/seeds/0007*`, `database/verification/0007*`, `database/README.md`
- Test: the matching files under `app/tests/`

**Interfaces (produces):**
- `ScoreTrainingV2Config`; `ScoreTrainingVariant`; `ScoreTrainingV2Snapshot = ScoreTrainingSnapshot & { variant: ScoreTrainingVariant; targetScore: number | null }`
- `isBoardOnlyVariant(variant): boolean`
- `scoreTrainingSeatPoints(turns: TurnFact[], variant): { visits: number; result: number; lastVisitPoints: number | null }`: `result` counts an open visit's darts
- `scoreTrainingV2EngineFactory`
- `ScoreTrainingSeatState.totalScore` is the result in game points

- [ ] **Step 1:** Write failing engine tests:
  - Big Bull: inner single = 50, outer bull = 50, inner bull = 70, T20 = 60, D20 = 40, outer single 20 = 20, miss = 0; three inner bulls = 210
  - Multiple: miss, T20, T20 = 300; three T20 = 360
  - Eagle's Eye: 25, 50, T20 = 75
  - Streak: 20 visits, best window at visits 1–5 and at 16–20; fewer than 5 visits = their sum
  - Up Down: 60, 20 = 40; 0, 60 = -60; open Minus visit; signs per seat; -10 beats -20
  - `turns.totalScore` stays the board sum; undo and replay restore the state
  - a keypad total on a board-only variant is refused
  - default V2 equals V1 on 1 log
- [ ] **Step 2:** Write failing schema, contract, capability, seat-cap, validator and registry tests for the spec's values.
- [ ] **Step 3:** Run `cd app && npx vitest run <files>`. Expected: FAIL.
- [ ] **Step 4:** Implement the interfaces, registrations and seed.
- [ ] **Step 5:** Run the tests again. Expected: PASS. Run `bash scripts/check-game-wiring.sh`.

### Task 2: Setup, play and results

**Files:**
- Create: `app/src/lib/game/score-training-options.data.ts`
- Modify: `app/src/lib/game/{score-training-setup.data,score-training-play.data,setup-controller,play-lifecycle,types}.ts`, `ScoreTrainingSetupForm.astro`, `ScoreTraining.astro`, `ScoreTrainingResults.astro`
- Test: `app/tests/lib/game/score-training-{setup,play,options}.data.test.ts`

**Interfaces (produces):** setup scope fields `variant`, `targetOn: boolean`, `targetScore: number`, method `canStart(): boolean`; play methods `targetReached(): boolean | null`, `variantLabel(): string`.

- [ ] **Step 1:** Write failing tests: each start sends `SCORE_TRAINING_V2` with all keys; variant visit counts (8, 20, even); forced board mode; Rounds-only variants leave Time; blocked solo Up Down; target cleared with an opponent; play stats read points; bot aim per variant; target pass and fail; play again keeps the options and a V1 session's version.
- [ ] **Step 2:** Run them. Expected: FAIL.
- [ ] **Step 3:** Implement with the existing `Select`, `Switch` and `Input` controls.
- [ ] **Step 4:** Run the tests. Expected: PASS. Commit Tasks 1 and 2 together: the wiring gate needs the play data to know the new key.

### Task 3: Statistics

**Files:** Modify `app/src/repositories/statistics.repository.ts`; test `app/tests/repositories/statistics.repository.test.ts`.

- [ ] **Step 1:** Write a failing test: the SQL of the visit, dart and Home queries leaves out the four variants; the session list does not.
- [ ] **Step 2:** Add the condition to the shared scope helpers. Run the tests. Expected: PASS. Commit.

### Task 4: Verification and context

- [ ] **Step 1:** Seed a throwaway Postgres (`scripts/local-pg.sh`) and run `database/verification/`.
- [ ] **Step 2:** Check the setup form with `app/scripts/screenshot-page.mjs`.
- [ ] **Step 3:** Update the rules file, decision record, endpoint contract, DartBot, File Inventory and context-history docs.
- [ ] **Step 4:** Run the gates, push, and open the draft PR.
