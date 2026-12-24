# Alex Roy's Finishing Routine Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship the three-step, 55-minute system routine, with a timed Doubles Training and the two exercise settings it needs.

**Architecture:** `DOUBLES_TRAINING_V3` joins the existing Doubles Training spec and class; the kernel wraps the path when the config has a duration. Catch 40 and Frustration read an optional setting in their V1 engines. The routine is seed data over those three.

**Tech Stack:** TypeScript, Zod, Vitest, Astro + Alpine, PostgreSQL seeds, bash gates.

**Spec:** `docs/superpowers/specs/2026-12-24-alex-roy-finishing-routine-design.md`

## Global Constraints

- Failing test first (`app/CLAUDE.md` §TDD). Run `npx vitest run <path>` from `app/`.
- `DOUBLES_TRAINING_V1` and `V2`, `CHECKOUT_SEQUENCE_V1` and `SETUP_FINISH_V1` fold every stored session to the same result.
- Three other branches edit the routine wiring tables. Edits there are additive.
- Database checks use a throwaway local Postgres only.

### Task 1: Timed engine

**Files:** `lib/game/rulesets/{types,refinement-contract,capabilities,seat-limits}.ts`, `modules/game/{types,doubles-training.engine.module}.ts`, `services/rulesets/{registry,doubles-training/doubles-training.validator}.ts`.
**Produces:** `doublesRuns(outcomes, mode): DoublesRun[]`, one entry per completed run with its `darts` (darts thrown) and `hits` (doubles hit); `bestDoublesRun(runs, mode)`.

- [ ] Tests: the path wraps; Hard repeats a target; runs per mode; an open visit at expiry is played out; a closed one completes at once; `wouldComplete`; undo and refold. Then implement.

### Task 2: Setup, play and statistics

**Files:** `lib/game/doubles-training-{setup,play}.data.ts`, `DoublesTrainingSetupForm.astro`, `DoublesTraining.astro`, `DoublesTrainingResults.astro`, `training-result.module.ts`, `section-registry.ts`, `replay-presenters.ts`, `session-progress.module.ts`.

- [ ] Tests: the key per mode, duration and seats; clamped minutes; countdown resume, expiry and play again; the tile and result fields; headline and group key. Then implement.

### Task 3: Exercise settings

**Files:** `lib/training/exercises/rulesets/types.ts`, `checkout-sequence.engine.module.ts`, `setup-finish.engine.module.ts`, `checkout-exercise-spec.module.ts`, `routine-play.data.ts`, `routine-summary.module.ts`.

- [ ] Tests: 80 is the first outshot; a bull finish busts and a bull that does not finish scores; the 20-target path ends on D20; the shared path is unchanged without the setting. Then implement.

### Task 4: Routine

**Files:** `services/routines/game-step.ts`, `lib/training/routines/adapters/**`, `routine-summary.module.ts`, `pages/training/routines/play/index.astro`, `lib/training/tips/tips.ts`, two seeds, one verification.

- [ ] Tests: the step hook, the adapter table, the summary rows, the seeded configs. Then implement and apply all seeds to a throwaway Postgres.

### Task 5: Docs, gates and PR

- [ ] Rules files, `01-Routines.md`, Endpoint Contracts, Section Catalog, `08-DartBot.md`, File Inventory, decision records, context history.
- [ ] Run `run-all-gates`, push, open the PR, follow it until it merges.
