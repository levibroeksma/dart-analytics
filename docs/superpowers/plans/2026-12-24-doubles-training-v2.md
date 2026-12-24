# Doubles Training V2 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ship Hard and Challenge for Doubles Training as `DOUBLES_TRAINING_V2`, with Easy unchanged on V1.

**Architecture:** One engine spec and class serve both keys. The mode picks a visit-close policy and a match outcome. The setup picks the key from the mode.

**Tech Stack:** TypeScript, Zod, Vitest, Astro + Alpine, PostgreSQL seeds, bash gates.

**Spec:** `docs/superpowers/specs/2026-12-24-doubles-training-v2-design.md`

## Global Constraints

- Failing test first (`app/CLAUDE.md` §TDD). Run `npm test -- <path>` from `app/`.
- `DOUBLES_TRAINING_V1` keeps its schema, folds and goldens.
- Seed `0103`; ruleset version id `0198f100-0000-7000-8000-00000000004b`. No migration.
- Edits to shared files are additive. 121 and 501 are not touched.
- Database checks use a throwaway local Postgres only.

### Task 1: Config, types and engine

**Files:** `app/src/lib/game/rulesets/{types,refinement-contract}.ts`, `app/src/modules/game/{types,doubles-training.engine.module}.ts`; tests in `app/tests/modules/game/doubles-training.engine.module.test.ts`.

- [ ] Write failing tests: Hard repeats a missed target; Challenge steps back; a blank first target is `LOST`; a hit at index 20 finishes; the high-to-low first target is the bull; both 1v1 endings; refusal after the match; undo; refold.
- [ ] Add the schema, the snapshot and the engine branch. Run the tests and the V1 goldens.

### Task 2: Registration

**Files:** `capabilities.ts`, `seat-limits.ts`, `games-visibility.ts`, `services/rulesets/registry.ts`, `doubles-training.validator.ts`, `session-progress.module.ts`, seeds `0007` and `0103`, `database/verification/0007_capability_seed_checks.sql`, `database/README.md`.

- [ ] Extend the exhaustive-list tests, see them fail, add the rows.
- [ ] Apply all migrations, seeds and verifications to a throwaway Postgres.

### Task 3: Setup and play

**Files:** `doubles-training-{setup,play}.data.ts`, `lib/game/types.ts`, `DoublesTrainingSetupForm.astro`.

- [ ] Test the key and overrides per mode, resume under both keys, play again, the subtitle and the titles. Then implement.

### Task 4: Statistics and DartBot

**Files:** `training-result.module.ts`, `section-registry.ts`, `replay-presenters.ts`, DartBot harness contract.

- [ ] Test the distinct-target headline, the grouping by mode, replay of repeated targets, derived aims, and a bot run per mode. Then implement.

### Task 5: Docs, gates and PR

- [ ] Decision record, context history, File Inventory, Endpoint Contracts, `08-DartBot.md`, Section Catalog, the rules file's `Current version`.
- [ ] Run `run-all-gates`, push, open a draft PR, follow CI to green.
