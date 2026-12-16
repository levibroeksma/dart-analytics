<!--
status: canonical
scope: architecture/process
read-when: process and change-lifecycle questions
updated: 2026-12-12
-->

# Engineering Workflow

> **Version:** 1.3.0 (2026-12-12 — Versioning and Releases section: semver tag + GitHub Release per shipping merge, bump rulings (a new page is a minor, a style correction and a design sync run a patch), 0.x until the owner cuts 1.0.0)
>
> This document defines the mandatory engineering workflow for all contributors, including human developers and AI assistants.
>
> The purpose of this workflow is to preserve architectural consistency, maintain high engineering quality, and prevent architectural drift over the lifetime of the project.

---

# Purpose

This project follows an **architecture-first engineering process**.

Every change, regardless of size, follows a structured workflow.

The objective is not only to produce working software, but to produce software that remains maintainable, scalable and understandable for many years.

Consistency is considered more valuable than implementation speed.

---

# Engineering Philosophy

Every contribution should improve the project.

Engineering decisions should be:

- deliberate
- documented
- reviewable
- reproducible

Shortcuts that compromise architecture are discouraged, even when they appear to save time.

---

# The Engineering Lifecycle

Every feature progresses through the same lifecycle.

```
Request
    ↓
Discovery
    ↓
Analysis
    ↓
Architecture
    ↓
Design
    ↓
Review
    ↓
Implementation
    ↓
Validation
    ↓
Documentation
    ↓
Release
```

No phase should be skipped.

---

# Phase 1 — Request

A feature request should clearly describe:

- the problem
- the desired outcome
- any known constraints
- expected users
- expected business value

Solutions should not be proposed before the problem is understood.

---

# Phase 2 — Discovery

Gather sufficient information before designing a solution.

Examples include:

- current architecture
- existing functionality
- database model
- API contracts
- frontend behaviour
- previous recorded decisions (`decisions/**`)

The objective is to understand the existing system before introducing changes.

---

# Phase 3 — Analysis

Determine:

- what changes are required
- which architectural layers are affected
- whether existing functionality can be reused
- possible alternatives
- risks
- edge cases

At least one alternative solution should be considered before implementation begins.

---

# Phase 4 — Architecture

Evaluate whether the requested change affects:

- architectural principles
- ownership boundaries
- database schema
- API contracts
- frontend responsibilities
- replayability
- historical correctness

If architecture changes are required, they should be documented before implementation begins.

Major architectural changes require a dated block appended to the matching domain file under `decisions/**` — Status/Date/Decision/Reason/Consequences, routed via `DECISIONS.md` (the project's ADR mechanism).

---

# Phase 5 — Design

Design should include, where applicable:

- ERD updates
- sequence diagrams
- API contracts
- state transitions
- validation strategy
- database migrations
- UI changes

Design should be reviewed before implementation.

---

# Phase 6 — Review

Before implementation, confirm that the proposed design:

- follows project principles
- preserves consistency
- minimizes complexity
- minimizes coupling
- maximizes cohesion
- preserves replayability
- maintains historical correctness

If significant concerns remain unresolved, redesign before implementation.

---

# Phase 7 — Implementation

Implementation should follow existing project conventions.

Implementation should:

- be deterministic
- be testable
- follow naming conventions
- avoid duplication
- remain modular
- preserve architecture

Implementation should not introduce undocumented behaviour.

---

# Phase 8 — Validation

Every completed feature should be validated.

Validation includes:

- **test-driven development (mandatory for `app/`)** — red → green → refactor; `npm test` (Vitest) must pass before claiming completion (`app/CLAUDE.md` sole definition)
- functional testing
- edge case testing
- replay verification
- API verification
- SQL verification
- stale type validation (`bash scripts/fallow-gate.sh`, the `npx fallow` wrapper) for `app/` changes
- performance considerations

Validation should confirm that the implementation satisfies the original requirements.

---

# Phase 9 — Documentation

Documentation is part of the implementation.

Documentation should be updated whenever:

- architecture changes
- APIs change
- workflows change
- migrations change
- behaviour changes

Outdated documentation is considered a defect.

---

# Phase 10 — Release

Before release, verify:

- migrations execute successfully
- tests pass
- documentation is complete
- no architectural principles have been violated
- implementation is reviewed

---

# Dependency Updates

Dependabot keeps the `app/` npm packages and the GitHub Actions in `.github/workflows/` up to date D0574. `scripts/check-dependabot-config.sh` pins every value below.

| What | When it arrives | Review |
| --- | --- | --- |
| Patch and minor updates | Monday 06:00 Europe/Amsterdam, 1 grouped PR per ecosystem | The owner |
| Major updates | Monday 06:00 Europe/Amsterdam, 1 PR each | Claude impact comment, then the owner |
| Minor bump of a 0.x package | Inside the grouped PR | Claude impact comment, then the owner |
| CVE fixes (security updates) | As soon as the advisory exists | Same rule as above |

A release younger than 2 days waits (`cooldown`). CVE fixes skip that wait. Each ecosystem has at most 5 open update PRs. No job pushes, approves or merges.

TypeScript majors are ignored [pending:typescript-majors-wait-for-astro-check]: `astro check` (the type gate) needs the TypeScript compiler API, which TypeScript 7.0 does not ship. Lift the ignore once `@astrojs/check` supports a TypeScript 7 release.

The Claude impact comment comes from `.github/workflows/dependency-review.yml`. It lists the breaking changes, the files that use the affected APIs, and a verdict: `safe`, `needs changes` or `unclear`.

**Owner setup (once):**

1. Get the co-one Security Officer's approval to store a Claude plan token in this repo.
2. Run `claude setup-token` and copy the token.
3. Add it under *Settings → Secrets and variables → Dependabot* as `CLAUDE_CODE_OAUTH_TOKEN`.
4. Turn on Dependabot alerts and Dependabot security updates under *Settings → Code security*.

If the token is missing, the review job fails on every breaking PR with `CLAUDE_CODE_OAUTH_TOKEN is not set as a Dependabot secret`.

The repo setting *Settings → Actions → General → "Allow GitHub Actions to create and approve pull requests"* stays on, because `graph.yml` and `schema.yml` open PRs with it. That setting lets the review job's token approve a PR. Claude cannot use it: its tool list allows only `gh pr comment` and `gh pr view`, in default permission mode, and `check-dependabot-config.sh` fails if that list grows.

---

# Versioning and Releases

Every merge into `main` is versioned automatically D0588. A version is a git tag `v<major>.<minor>.<patch>` with a GitHub Release whose notes follow `.github/release-notes-template.md`. Nothing commits a version to `main`: `main` takes signed commits through pull requests only, so the tag is the version and `app/package.json`'s `version` field is not read.

## Does a merge release?

A merge releases when it changes what reaches the player: the deployed app or the production database. These paths count as shipped:

- `app/src/**`, `app/public/**`
- `app/package.json`, `app/package-lock.json`, `app/astro.config.mjs`, `app/wrangler.jsonc`, `app/tsconfig.json`
- `database/migrations/**`, `database/seeds/**`

Markdown files never count, even under those paths. A merge that touches none of them (docs, decisions, CI, gate scripts, tests, the knowledge graph refresh, `deps-dev` updates) gets no version of its own. It is listed under "Also merged" in the next release's notes.

## How far it bumps

The first matching row wins.

| # | The merge | Bump |
| - | --------- | ---- |
| 1 | carries the `release:skip` label | none |
| 2 | carries `release:major`, `release:minor` or `release:patch` | that level |
| 3 | is a design sync run: its title scope is `design-sync` (`chore(design-sync): …`), whatever it touches | patch |
| 4 | touches no shipped path, or its title scope is `deps-dev` | none |
| 5 | is **breaking**: its title has `!` before the colon (`feat(api)!: …`), or its PR body has a `BREAKING CHANGE:` line | major (minor while `0.x`) |
| 6 | adds a page: a new `.astro` file under `app/src/pages/` (API routes under `pages/api/` excluded), whatever its title | minor |
| 7 | has a `feat` title | minor |
| 8 | anything else that ships: `fix`, `perf`, `refactor`, `style`, `chore(deps)`, a title without a type | patch |

The PR title is the squash commit's subject, so it decides rows 3 to 5, 7 and 8. Labels are for when the title's type is right for the changelog but wrong for the version.

## When a change is breaking

A change is breaking when someone who used the app before the release loses something or must act, with no compatibility path in the release:

- an installed PWA or a queued offline batch can no longer talk to the new Worker (a removed or renamed endpoint, field or enum value with no compatibility window);
- a game, mode, setting or statistic the player used is removed, or a stored game can no longer be opened or replayed;
- recorded history changes meaning: a statistic is recomputed under a new definition, or a migration drops or rewrites stored facts;
- the player must sign in again, reinstall or re-enter data.

## Minor or patch

A style correction (spacing, colour, size, alignment, matching the design) is a patch, never a minor, even when it touches many screens: title it `fix` or `style`, or add `release:patch` if the title must stay `feat`. A new page is a minor, even when it lands in a `fix` PR (row 6). A design sync run is a patch, even when it only updates the lock or the artifact records (row 3).

Not breaking: new games, screens or stats (minor), a redesign of an existing screen that keeps what it shows (minor if it adds something, otherwise patch), bug fixes that make a wrong number right (patch, say so in the notes), additive migrations and seeds (follow the title).

## 0.x and 1.0.0

The app is `0.x` until the owner declares it stable. While `0.x`, a breaking change bumps the minor, not the major, so no rule reaches `1.0.0` on its own. `1.0.0` is cut by merging a PR with the `release:major` label. From then on a breaking change bumps the major.

## When the release job fails

The job releases everything since the last tag in one go, at the highest bump among those merges, so a failed or skipped run is caught up by the next merge. The history before this section was replayed with the same rules (spec: `docs/superpowers/specs/2026-12-12-release-versioning-design.md`).

---

# Decision Framework

Before implementing any change, answer the following questions.

## Problem

- Is the problem clearly understood?
- Are the requirements complete?
- Is additional information required?

---

## Existing Functionality

- Does this already exist?
- Can an existing pattern be reused?
- Can an existing component be extended?

Prefer extension over duplication.

---

## Architecture

- Which architectural layer owns this responsibility?
- Does ownership change?
- Does this require a new decision record under `decisions/**`?
- Does the ERD change?

---

## Database

- Does the schema change?
- Are migrations required?
- Does replay remain possible?
- Is runtime data still immutable?
- Can statistics still be derived?

---

## API

- Does the API contract change?
- Does validation change?
- Does identity verification logic change?
- Does domain authorization logic change?
- Does authentication-provider integration change (Neon Auth boundary)?
- Can existing endpoints be reused?

---

## Frontend

- Does the UI change?
- Does state ownership change?
- Is temporary state handled correctly?

---

## Documentation

- Which documents must be updated?
- Should a new architectural pattern be documented?
- Is a new decision record required under `decisions/**`?

---

# AI Engineering Workflow

AI assistants are expected to follow exactly the same engineering workflow as human contributors.

AI should assist engineering decisions, not replace them.

---

## Before Answering

AI should determine:

1. Is sufficient context available?
2. Is the architecture understood?
3. Does documentation already define this?
4. Can an existing pattern be reused?
5. Is additional clarification required?

If context is insufficient, clarification should be requested before proposing implementation.

---

## Before Suggesting Code

AI should evaluate:

- architecture
- ownership
- coupling
- cohesion
- replayability
- maintainability
- consistency

Implementation should only be proposed after these considerations.

---

## During Code Review

AI should verify:

- correctness
- readability
- consistency
- naming conventions
- architectural compliance
- database integrity
- replay preservation

AI should explain _why_ changes are recommended rather than only _what_ should change.

---

# Review Checklist

Every implementation should answer the following questions.

## Architecture

- Does this preserve architectural principles?
- Does it maintain clear ownership?
- Does it introduce unnecessary complexity?

---

## Database

- Is the data model normalized?
- Are constraints sufficient?
- Are indexes still appropriate?
- Is historical data immutable?

---

## API

- Does the endpoint have a single responsibility?
- Is validation complete?
- Is identity verification boundary correct (Neon Auth vs Worker)?
- Is domain authorization enforced at the Worker/API boundary?
- Is the transaction boundary correct?

---

## Frontend

- Is persistent state avoided?
- Is temporary state localized?
- Does the UI remain responsive?

---

## Documentation

- Has every affected document been updated?
- Are new patterns documented?
- Are architectural decisions recorded?

---

# Definition of Done

A feature is complete only when:

- requirements are satisfied
- architecture remains consistent
- implementation is complete
- validation succeeds
- documentation is updated
- migrations are reviewed
- API contracts are verified
- performance has been considered

Working code alone is not considered complete.

---

# Continuous Improvement

Engineering is an iterative process.

Every contribution should improve one or more of the following:

- correctness
- maintainability
- readability
- performance
- consistency
- documentation

The project should become easier to maintain with every release.

---

# Final Principle

Good engineering is not measured by how quickly software is written.

It is measured by how confidently the software can evolve.

Every contribution should reduce uncertainty for future contributors.
