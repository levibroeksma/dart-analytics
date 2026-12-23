<!--
status: canonical
scope: repository-wide decision ledger routing
read-when: "why was X decided?" before touching any history — routes to the domain file, doesn't hold the decisions itself
updated: 2026-12-23
-->

# Architectural Decision Ledger

> This file is a **router**, not a record. All decisions live in `decisions/**`, one MADR record file per decision, one directory per row of the table below (25 ids never issued — see the ID-gap note below). This file holds only what's shared across all of them: the authority note, the Source key, the routing table, the Deferred list, and the rules for adding a new decision.
>
> Canonical docs always win over this ledger — a decision explains *why*, `docs/architecture/**` states *what is*. On conflict, `docs/architecture/00-Context-Map.md`'s authority order governs.
>
> **Source key:** P*n* = original design conversation prompt range · dates = later work sessions.

## Routing table

| Domain | Directory | Load when |
| ------ | ---- | --------- |
| Domain model | `decisions/architecture/` | domain model, activity, session, stage, turn, dart, ruleset, platform, player, participant, configuration, snapshot, immutability, capability, capture mode, input mode |
| Database platform & process | `decisions/database/` | schema, migration, table, column, constraint, index, view, Neon, seed, replay, ID strategy, denormalisation |
| API | `decisions/api/` | endpoint, contract, envelope, auth, middleware, idempotency, batch, Worker, session, status, error code, validation, JWT |
| Game engines | `decisions/game-engine/` | engine, GameEngine, ruleset, scoring, checkout, fact log, 501, Score Training, undo, leg, visit, bust, turns, darts |
| Testing | `decisions/testing/` | test, TDD, Vitest, mock, coverage, fixture, test location, red-green, suite |
| Frontend architecture | `decisions/frontend/architecture/` | layering, folder structure, suffix, barrel, type import, error mapping, API client, types, interfaces, error, import direction, aliases |
| Frontend Astro | `decisions/frontend/astro/` | .astro, component, prerender, routing, layout, cn(), props, frontmatter, PWA, manifest, icon, safe-area, nav, page, slot, class composition |
| Frontend Alpine | `decisions/frontend/alpine/` | Alpine, stores, state, persist, recovery, x-data, x-show, outbox, x-init, idempotency, auth gate, session recovery |
| Frontend style | `decisions/frontend/style/` | style, CSS, token, Tailwind, primitive, typography, spacing, glass, surface, PWA, manifest, icon, safe-area, font, colour, dark mode, motion, accessibility |
| Context & documentation system | `decisions/context-system/` | docs, context map, CLAUDE.md, skill, gate, check script, knowledge graph, CI, deploy, Prettier, format, husky, pre-commit, branch, PR, workflow, AGENT.md |

Each record's front-matter carries `tags`, `status`, `supersedes` and `superseded-by`. Find records with `scripts/decision-index.sh` (see "How to find a decision"), never by reading a directory whole.

## Deferred (open, not rejected)

> Unbuilt things defer here. Broken things go to a GitHub issue (`discovered-work` label, `capturing-discovered-work` skill).

guest-adding UI for the other 8 setup screens beyond 501 (2026-08-21; 501 shipped, D225) · `board_segments` lookup (P37) · event sourcing (P37) · zero-downtime migrations (P50) · PostgreSQL RLS (post-v1) · statistics endpoints overview/trends/checkouts + `v_statistics_overview` view (post-v1, 2026-07-12) · JSONB config key vocabulary review against game engines. · configuration-preset CRUD (2026-07-13) · per-dart thrown_at timestamp (2026-07-13) · 501 capture mode — DETAILED_DARTS, or a schema revision adding an attempted-score / void-visit fact, so a bust stops being indistinguishable from a scoreless visit and bust rate + true checkout attempts become computable (2026-07-26) · copy-on-share custom routines, incl. recipient identification (`docs/superpowers/specs/2026-09-17-configurable-training-routines-roadmap-design.md` §6) · schedule adherence — "did the player train on the scheduled day", derivable from `activities.started_at` once a schedule's history is kept rather than overwritten on edit (`docs/superpowers/specs/2026-09-18-weekly-training-schedules-design.md` §9)

## Facts vs. decisions

Durable facts — schemas, contracts, inventories, what a system *is* — belong in `docs/architecture/`. This tree records only choices and their rationale: what was decided, why, and what it cost. A statement of what *is*, with no alternative weighed and no rationale, is not a decision and does not belong here.

## How to find a decision

1. Run `bash scripts/decision-index.sh --domain <directory>` for one routing-table row, or `--tag <tag>` / `--status <status>` to filter across domains.
2. Read the one-line rows. Each names the record file.
3. Read only the record files your task needs.

## How to add a decision

1. Pick the domain directory from the routing table above.
2. Copy `decisions/TEMPLATE.md` to `decisions/<domain>/pending-<slug>.md`. The slug is the title in lower case, at most 6 words, joined by hyphens.
3. Fill the template. Leave `id: pending`. Set `status`, `date`, `tags`. The chosen option and the `Decided:` date in Evidence are fixed once written.
4. Cite the record as `[pending:<slug>]` (or `[pending:<domain>/<slug>]` when two domains share a slug) in every doc, comment or plan that names it. Never invent an id.
5. For a reversal, set `supersedes: D<4-digit id>` (for example `supersedes: D0184`) in the new record only. When the record is numbered, the bot sets `superseded-by`, `status: superseded` and the new date on the old one.
6. Never put a `[pending:...]` citation in `database/migrations/`, `database/seeds/` or `.github/workflows/`: the bot may not rewrite those. Name the record's slug there, without brackets; the file name keeps the slug after numbering.
7. Run `bash scripts/check-decision-ids.sh` (frontmatter, unique ids, file names, the `supersedes`/`superseded-by` pairs) and `bash scripts/check-decision-pending.sh` (a dry run of the numbering). Both run in the required `quality / decision-ledger` check.
8. Open the PR and merge it with the record still pending. `.github/workflows/decision-ids.yml` runs on every push to `main`: `scripts/number-decisions.sh` gives each pending file the next id, renames it, sets `id` and rewrites every citation, and the bot commits that to `main` (decision `decision-ids-assigned-on-main`). If a run fails, the records stay pending and the next push to `main`, or a manual run of the workflow, numbers them.
9. A branch stacked on a PR that has landed updates with `bash scripts/merge-main.sh`, not a plain `git merge origin/main`: it merges the base PR's squash commit first, so the numbering commit after it applies without conflicts.

### Decision bot setup

The bot is a GitHub App, because `main`'s ruleset admits only bypass actors:

1. Create a GitHub App on the owner's account with repository permission Contents: Read and write and no webhook, and install it on this repository only.
2. Store its Client ID as the Actions variable `DECISIONS_APP_CLIENT_ID` and a generated private key as the Actions secret `DECISIONS_APP_PRIVATE_KEY`.
3. Add the App to the bypass list of the `Main branch protection` ruleset, with bypass mode Always.

A record's chosen option and `Decided:` date never change. Context, drivers, options, evidence, `status` and `superseded-by` may be filled in later. `decisions/context-system/D0564-decision-records-are-madr-files.md` is the rule.

## ID-gap note

Ids are non-contiguous: derive the current count and highest id with `bash scripts/decision-index.sh | tail -1` rather than trusting a number here. These 25 were never issued: `D18 D19 D29 D38 D39 D42 D43 D44 D45 D46 D47 D48 D49 D53 D54 D55 D56 D57 D58 D59`, numbering artifacts from the original distillation of the raw design history into this ledger (2026-07-11), and `D354 D384 D389 D400 D438`, skipped when later records were numbered (`D389` was filed and renumbered `D390` before merge; no record of the others exists anywhere in git history). None is a lost or deleted decision. Do not renumber numbered decisions or try to "fill" these ids.
