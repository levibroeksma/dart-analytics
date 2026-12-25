# Agent Operating Manual — Dart Analytics

> Router file — auto-loaded every session. Every rule lives in exactly one place; this file tells you where.

---

# Project

Personal darts scoring app with long-term progression tracking. Architecture-first: design before implementation.

**Stack:** Astro.js, TypeScript, Alpine.js, PostgreSQL (Neon), Cloudflare Workers API (in `app/`).

**Principle:** Store what happened. Derive what it means.

---

# Behaviour Constraints

Concision and acknowledgment rules live in one place: the `UserPromptSubmit` hook in `.claude/settings.json`, injected on every prompt. Not restated here.

---

# Superpowers Skills

Process skills come from the official `superpowers` plugin (`superpowers@claude-plugins-official`, declared in `.claude/settings.json`) and are invoked under their `superpowers:` prefix. In cloud sessions the `SessionStart` hook (`.claude/hooks/session-start.sh`) installs the plugin when absent. Plugin skills are not vendored into `.claude/skills/`; that directory holds this repo's own skills plus third-party skills the owner asked to install, each registered in the File Inventory with its source commit. Never copy a plugin skill into the repo to edit it; carry the deviation in the paired file below instead, which is always a *delta* — never a copy of upstream text that can drift.

Where a plugin skill and this repo disagree, load both — the plugin skill for the procedure, the pairing for what this repo does differently:

| Plugin skill | Also load | The deviation |
| ------------ | --------- | ------------- |
| `superpowers:finishing-a-development-branch` | `finishing-a-dart-branch` skill | Step 4's menu is skipped — Option 2 (push + PR), every time |
| `superpowers:test-driven-development` | `app/CLAUDE.md` §Test-Driven Development | the repo's red→green→refactor procedure and `npm test` commands (D99) |
| `superpowers:verification-before-completion` | `run-all-gates` skill | which command actually proves a claim here |
| `superpowers:executing-plans`, `superpowers:subagent-driven-development` | `capturing-discovered-work` skill | incidental findings become GitHub issues; they are never fixed in the same pass |
| `superpowers:writing-plans`, `superpowers:executing-plans`, `superpowers:subagent-driven-development` | `syncing-design-system` skill § 11–12, 14 | a new or visibly changed screen is drawn in the Design System artifact and approved by the owner before the plan is written (D0599); visual choices the spec leaves open follow the artifact; before the PR, the owner is asked whether to run the design sync (D524) |
| `superpowers:writing-plans` | this row | every count or ratio in a Produces block names its unit (darts, marks, games, sessions) in the spec's own words; self-review step 1 checks it |
| `superpowers:brainstorming` | `authoring-game-rules` skill | for a game, exercise, routine or trivia tool, the rules document is authored first and is brainstorming's *input* — this skill owns the V1 cut test and the defer list, brainstorming still owns the spec (D322) |
| `superpowers:brainstorming`, `superpowers:writing-plans` | `auditing-the-codebase` skill | for an audit, the findings spec comes first and the owner answers every open decision in one question before any plan is written (D547) |

`superpowers:brainstorming` and `superpowers:using-git-worktrees` run as written, unmodified — the commit and worktree invariants below are aligned to them.

---

# Context Loading Protocol

1. Open `docs/architecture/00-Context-Map.md` — the router.
2. Find your task type in its Context Packs table and load exactly those files.
3. Do not preload anything else. Escalate to `docs/architecture/00-File-Inventory.md` only when the pack demonstrably lacks the answer.

The authority order for conflicts is defined once, in the context map. Docs win over code.

---

# Knowledge Graph (graphify)

A committed codebase knowledge graph lives at `graphify-out/graph.json` (AST-only; built with the `graphifyy` CLI — PyPI package `graphifyy`, repo `Graphify-Labs/graphify`).

- **Consult the committed file before broad grep/exploration.** Grep it for an entity, or use the `graph-lookup` skill's recipe. Never read it whole (~1.9M tokens; `.claude/settings.json` denies the read, D314). Use it to orient across app code + SQL schema + docs, then read the specific files it points to.
- **The CLI is optional**: where installed, `graphify query "<question>"`, `graphify path "<A>" "<B>"` and `graphify explain "<entity>"` read the same file. It is not in the session container; nothing here depends on it. Local install: `.claude/skills/graph-lookup/references/building.md`.
- **The graph is a map, not authority.** On any conflict, the authority order in `00-Context-Map.md` wins; verify a graph answer against the cited file before acting.
- **Freshness is CI-owned**: `.github/workflows/graph.yml` rebuilds the graph on every merge to `main`, pushes it to `chore/graph-refresh` and opens a PR, which only a bypass actor can merge (its commit is unsigned; `main` requires verified signatures; D289). If the PR cannot be opened, the workflow files a `graph: refresh PR could not be opened` issue (D287). Not a local completion-report item.
- **Scope caveat:** `.astro` files are only partially parsed (no tree-sitter grammar); TS/JS/SQL/Markdown are fully covered.

---

# Hard Invariants

- Completed gameplay is immutable; corrections create new records.
- Store facts; statistics live in views (`v_*`) only — never persisted.
- An engine-only task must still prove its state shape can be persisted: name the capture/input mode, the stage type, and the `turns`/`darts` mapping in the spec before implementation. Deferring persistence is allowed; choosing a state shape that cannot express it is not.
- IDs: UUIDv7 for domain entities (app/Worker generated), SMALLINT for seeded lookups. The database never generates ids.
- Runtime tables never FK-reference templates; configuration is copied as a snapshot.
- Never modify applied migrations; new schema change = new migration + spec update, created with `npm run db:new` (timestamp name, never a number). Applied migrations are closed to edits. Sole carve-out (D344): a migration may be corrected in place while it is still unmerged **and** both `npm run db:status` and `npm run db:status:prod` report it pending — proof, not judgement. No `DATABASE_URL` means no proof and no carve-out; never infer "unapplied" from that silence.
- Reads via views, writes to runtime tables in transactions; gameplay is uploaded in batches.
- Every task uses a dedicated branch; never merge to `main` directly. Exception: issue fixes may share one branch, one commit per issue, each closing its issue (D0567). A completed task's branch is integrated into `main` via PR promptly — long-lived divergence from `main` is a defect.
- Completed work always ends in a PR, without being asked: commit on the task branch, push it, open the PR (`finishing-a-dart-branch`). Commit as the task needs while it runs. `superpowers:brainstorming` commits its design doc to `docs/superpowers/specs/YYYY-MM-DD-<topic>-design.md`; that tree is non-canonical (see the context map), so no File Inventory row is owed per spec. A Stop hook asking to commit and push is the same finish.
- Every PR a session creates is watched from creation: call `subscribe_pr_activity` on it right away. While watched, every gate or test failure is fixed and pushed until CI is fully green on the current head; then call `unsubscribe_pr_activity`. A later red CI or review comment brings the session back only if the user asks.
- At most one open task branch may target another task branch. A third stacked branch means the first must land, or the work merges into one branch. Mechanically enforced on every PR by the `branch-stack-cap` job in `.github/workflows/pr-gates.yml`, which also fails a PR whose base already landed.
- Task branches may be worked in a git worktree under `.worktrees/` or checked out directly in the main working copy. Worktrees live only under `.worktrees/` (the prefix `superpowers:finishing-a-development-branch` cleans up) and are removed once their branch lands — one left behind after its PR merges is a defect. `scripts/check-worktree-location.sh` enforces the path and warns on merged branches still holding one.
- Start a task worktree by launching into it: `claude --worktree <name>` — the default; `EnterWorktree`'s `path` argument is the fallback for an existing worktree. The `WorktreeCreate` hook (`.claude/hooks/worktree-create.sh`, declared in `.claude/settings.json`) places it at `.worktrees/<name>` branched from `origin/main`. A name shaped like `chore/foo` becomes that branch verbatim; a bare name becomes `worktree-<name>`; reusing a name reopens the existing worktree. `git worktree add .worktrees/<name> -b <branch> origin/main` by hand is also valid.
- Mid-session, enter an existing worktree with `EnterWorktree`'s `path` argument (it prompts every time — no permission rule or "don't ask again" suppresses it); never use its `name` argument. The `Read(./.worktrees/**/*)` deny in `.claude/settings.json` blocks worktree files — Bash `cat`/`head`/`sed` included — while the session sits in the main copy; entering with `path` lifts it, `cd`-ing in does not.
- Minimal diffs; validate and fix docs with targeted edits — never regenerate them.
- When a test's subject is removed or migrated, the test must be deleted or re-pointed at the same guarantee — never re-pointed at a different input so it keeps passing. A green suite after a constraint is removed is a failure to detect, not evidence of safety.
- Discovered work is not a work item. Anything you notice that the task did not ask you to change — a bug, a stale doc, a contradicting rule, a dead file — is captured as a GitHub issue (`discovered-work` label) per the `capturing-discovered-work` skill, and named in the completion report; it is never fixed in the same pass. Acting on one requires explicit user permission, always. This governs *incidental* discovery only: work a task step names, including adjacent edits that work genuinely requires, proceeds as normal.

---

# Context Maintenance (mandatory, every task)

The context system is part of every deliverable. Before claiming any task done, run the `context-maintenance` skill.

A change that leaves the context map, CLAUDE.md files, decision ledger, or knowledge graph stale is incomplete, even if the code works.

Decisions are one MADR file each, domain-scoped (D564): the chosen option and the `Decided:` date in Evidence never change; other sections, `status` and `superseded-by` may be filled in later. A reversal is a new record with `supersedes`. New records start as `decisions/<domain>/pending-<slug>.md`, cited `[pending:<slug>]`; they merge that way and a bot assigns the id on `main` after the merge. Update a stacked branch with `scripts/merge-main.sh`. Steps: `DECISIONS.md`.

---

# Forbidden Actions

(These are the standalone prohibitions; the Hard Invariants above are equally binding.)

- Expose raw database tables through the API
- Generic EAV / polymorphic FK patterns for gameplay
- Force-push to main/master; commit secrets (`.env`, credentials)

---

# Where Everything Lives

| Need | File |
| ---- | ---- |
| Context packs, authority order | `docs/architecture/00-Context-Map.md` |
| File inventory (escalation only) | `docs/architecture/00-File-Inventory.md` |
| Why a decision was made | `DECISIONS.md` (router); domain files live in `decisions/**` |
| What a word means here (visit or turn, routine or training) and which word to use | `GLOSSARY.md` |
| Something noticed but not fixed | GitHub issue, `discovered-work` label — see `.claude/skills/capturing-discovered-work/SKILL.md` |
| App implementation rules + validation procedure | `app/CLAUDE.md` |
| Condensed database rules | `docs/architecture/05-Database/10-Database-Agent-Guide.md` |
| Pre-spec game/exercise/routine/trivia rule notes (non-canonical, permanent) | `docs/game-rules/README.md`; authored via the `authoring-game-rules` skill |
| Sync with the Design System artifact | `.claude/skills/syncing-design-system/SKILL.md` |

---
