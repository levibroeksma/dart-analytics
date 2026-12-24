# Timestamped migrations and seeds Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A new migration, seed or ruleset needs no number, no shared total and no shared index edit.

**Architecture:** One module holds the name and header rule. The tests read it, and `db:new` writes files that meet it. The verification runner sends the declared capabilities to SQL at run time.

**Tech Stack:** TypeScript (tsx, vitest), bash gates, dbmate 2.39.0, Postgres 16 in CI.

**Spec:** `docs/superpowers/specs/2026-12-24-timestamped-migrations-seeds-design.md`

## Global Constraints

- Name: `YYYYMMDDHHMMSS_<slug>.sql`, UTC. Frozen range: migrations `0058`, seeds `0106`, verification `0105`.
- No existing file is renamed. No applied migration is edited. No new dependency.
- PR 1583 (`0105`) and PR 1577 (`0106`) landed first.

## Review Focus

- A date that does not exist, such as `20270230120000`, fails.
- A new file with a 4-digit name fails with the numbered range named.
- A capability triple in 2 seeds fails.
- An empty or missing declared list fails the verification script.
- `check-context-map.sh` reads the numbered maximum when a timestamped migration exists.

---

### Task 1: Name rule and author command

**Files:** Create `app/scripts/new-sql.ts`, `app/tests/scripts/sql-files.test.ts`. Modify `app/package.json`, `app/tests/scripts/seed.test.ts`, `app/tests/scripts/verify-db.test.ts`, `app/scripts/seed.ts`, `app/tests/scripts/check-migration-drift.test.ts`.

**Interfaces:** Produces `isTimestampName(name: string): boolean`, `sqlFileName(slug: string, now: Date): string`, `headerProblems(name: string, sql: string): string[]`, `sqlTemplate(kind: SqlKind, name: string): string`.

- [ ] Write failing tests: real dates only, slug format, template meets the header rule, all 3 directories meet the name rule, numbered range contiguous.
- [ ] Run `npx vitest run tests/scripts/sql-files.test.ts`; expect FAIL.
- [ ] Implement, add the `db:new` script, remove the README index tests, run again; expect PASS.
- [ ] Commit.

### Task 2: Capabilities

**Files:** Create `app/scripts/declared-capabilities.ts`, `app/tests/integration/capability-verification.itest.ts`. Modify `app/scripts/verify-db.ts`, `database/verification/0007_capability_seed_checks.sql`, `app/tests/lib/game/rulesets/capability-seed-parity.test.ts`, `.github/workflows/integration.yml`.

**Interfaces:** Produces `withDeclaredCapabilities(sql: string): string`; the setting name is `verify.ruleset_capabilities`.

- [ ] Write failing tests: triples from every seed equal the constant; the script has no literal triple; the prelude carries every declared triple.
- [ ] Implement; run the 2 unit files; expect PASS. CI proves the integration test.
- [ ] Commit.

### Task 3: Bash gates

**Files:** Modify `scripts/check-context-map.sh`, `scripts/check-seed-ids.sh`, `scripts/test-check-seed-ids.sh`.

- [ ] Add a timestamp-named fixture to the seed-id test and assert that a clash names both files.
- [ ] Limit the migration maximum to `^[0-9]{4}_`. Check it with a temporary timestamped migration, then remove the file.
- [ ] Commit.

### Task 4: Rules, docs and decision

**Files:** `CLAUDE.md`, `database/CLAUDE.md`, `database/README.md`, `docs/architecture/**` as the spec's rules require, `.claude/skills/run-all-gates/SKILL.md`, `decisions/database/pending-timestamp-names-for-migrations-and-seeds.md`, `docs/context-history/2026-12-24-timestamped-migrations-seeds.md`.

- [ ] Replace every sequential-number instruction. `git grep -nE 'next (free|unused)'` shows none for migrations, seeds or seed ids.
- [ ] Run all gates; commit.
