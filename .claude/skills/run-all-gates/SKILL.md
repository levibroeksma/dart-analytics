---
name: run-all-gates
description: Use before claiming any Dart Analytics task done that touched app/, database/, docs/, scripts/ or .claude/ — dispatches the right check-*.sh scripts and validate:app/database checklist by changed area and reports each script's pass/fail explicitly.
---

# Run All Gates

Identifies and runs the gate scripts that apply to what changed, and reports every result explicitly — the "identify the command that proves the claim, then run it" step `superpowers:verification-before-completion` demands. This skill is that skill's repo pairing (D312): it is what "the command that proves it" resolves to here, and what `superpowers:finishing-a-development-branch` Step 1 means by the test suite.

## Always run

```bash
bash scripts/check-context-map.sh
bash scripts/check-doc-links.sh
bash scripts/check-context-budget.sh   # --update rewrites drifting File Inventory ~Nk claims
bash scripts/test-check-context-budget.sh
bash scripts/check-agent-mirrors.sh
bash scripts/check-file-locations.sh
bash scripts/check-skill-pointers.sh
bash scripts/check-worktree-location.sh
bash scripts/check-gate-wiring.sh
bash scripts/check-test-coverage.sh
bash scripts/check-doc-sync.sh
bash scripts/check-history-versions.sh
bash scripts/test-check-history-versions.sh
bash scripts/check-game-rules.sh
bash scripts/test-check-game-rules.sh
bash scripts/check-tag-seeds.sh
bash scripts/test-check-tag-seeds.sh
bash scripts/check-seed-ids.sh
bash scripts/test-check-seed-ids.sh
bash scripts/check-dependabot-config.sh
bash scripts/test-check-dependabot-config.sh
```

`check-dependabot-config.sh` fails when `.github/dependabot.yml` drifts from the values the dependency-update spec pins: npm in `/app` and github-actions in `/`, weekly Monday 06:00 Europe/Amsterdam, a 2-day cooldown, at most 5 open PRs, and 1 minor+patch group per ecosystem with majors ungrouped. It also fails when `.github/workflows/dependency-review.yml` loosens: permissions other than `contents: read` + `pull-requests: write`, a job condition other than the exact Dependabot-only expression, an action not pinned to a commit SHA, a Claude step without `github_token`, with an API key, or with `claude_args` beyond `--permission-mode default` and the allowed tool list, or a prompt that interpolates step outputs. It parses YAML with Ruby's stdlib; `test-check-dependabot-config.sh` proves each rule on a mutated copy and the `dependency-review-select.sh` cases.

`check-seed-ids.sh` fails when two `database/seeds/*.sql` files define the same id in one table: the seeds insert with `ON CONFLICT DO NOTHING`, so the later row is dropped silently and only a read of it fails. A new row takes a fresh literal UUIDv7, which `npm run db:new -- seed <slug>` prints, never the next id in a range.

`check-tag-seeds.sh` fails when the committed catalog tag seed (`database/seeds/0042_catalog_tags.sql`) is out of date with the rules docs. It runs `check-game-rules.sh` first, then `generate-tag-seed.ts --check` (needs `app/` dependencies for `tsx`). Fix drift with `npm run tags:generate` (in `app/`). Generator warnings such as `no tag source` are printed, not failing. `test-check-tag-seeds.sh` proves the drift detection on a one-byte-edited copy.

`check-history-versions.sh` fails when `00-Context-Map-History.md` gains an entry above its freeze at `1.274.0`, or two of its entries at or above `1.200.0` share a version or ascend, and when a file in `docs/context-history/` is not named `YYYY-MM-DD-<slug>.md` or is empty. A new history entry is its own file there, so parallel PRs never conflict on it.

`check-doc-sync.sh` fails when the change set touches `database/migrations/`, `app/src/services/` or a domain subdirectory of `app/src/modules/` (`game`, `training`, `dartbot`, `stats`) with no edit under `docs/architecture/` or `decisions/`. It reads the change set the same way `check-test-coverage.sh` does — staged files mid-commit, otherwise the diff against the merge base with `origin/main` (override with `DOC_SYNC_BASE_REF`). `docs/superpowers/` does not satisfy it: specs and plans are non-canonical (D312). It is absent from `.husky/pre-commit` on purpose — mid-branch it would fail the code commit that precedes the docs commit.

`check-test-coverage.sh` reads the change set itself — staged files mid-commit, otherwise the working tree against the merge base with `origin/main` (committed, unstaged and untracked files; override the base with `TEST_COVERAGE_BASE_REF`). It fails when a runtime source file changed and no test importing it changed with it, so run it before the commit that would trip it, not after.

`check-skill-pointers.sh` asserts that every `.claude/skills/*/SKILL.md` and `.claude/rules/*.md` has a row in `00-File-Inventory.md`, and that every `superpowers:<name>` named in a live tracked Markdown file resolves under the installed plugin cache. That last check prints `SKIP` and passes when the cache is absent — CI installs no plugins, so it is a local-only check by design; the registration checks run everywhere.

`check-game-rules.sh` checks every file under `docs/game-rules/` against its
shape's template contract — required sections, the `Version`/`Applies to`
vocabulary, the `Current version:` and `Entry points:` header fields, and
Glossary → Features agreement. Shape is inferred from the folder;
`README.md` and anything under a `_drafts/` directory are skipped. It is
**blocking**: any finding fails the run. `GAME_RULES_GATE=warn` prints the
findings and exits 0, which is useful mid-edit but is not what CI runs — the
default was warn only until the #464/#465 backfill landed all 12 files on the
contract. (2026-09-19, D322; blocking 2026-09-19, D323) It also checks each
`## Tags` section against `docs/game-rules/TAGS.md`;
`test-check-game-rules.sh` proves that check on fixtures. (2026-10-15, D461)

`check-worktree-location.sh` fails when a worktree inside the repo root sits anywhere but `.worktrees/`, or when the retired `.claude/worktrees/` directory exists. A checkout *beside* the repo is out of scope — it is a separate working copy, not a task worktree. It also prints a non-fatal `WARN` for a `.worktrees/` worktree whose branch is already merged into `origin/main`: the prune signal D312 asked for, left advisory because worktrees are shared across concurrent sessions and another session's landed branch must not fail your commit. In CI there are no task worktrees, so it passes vacuously.

## If `app/` changed, also run

```bash
cd app && npm run validate:app && cd ..
bash scripts/check-astro-class-composition.sh
bash scripts/check-astro-conventions.sh
bash scripts/check-game-engines.sh
bash scripts/check-engine-kernels.sh
bash scripts/test-check-engine-kernels.sh
bash scripts/check-refinement-coverage.sh
bash scripts/check-type-barrels.sh
bash scripts/check-alias-sync.sh
bash scripts/check-constraint-mirror.sh
bash scripts/check-no-inline-comments.sh
bash scripts/check-style-tokens.sh
bash scripts/check-mock-reset-hooks.sh
bash scripts/check-game-wiring.sh
bash scripts/check-dupes.sh
bash scripts/check-quality-benchmarks.sh
```

`check-quality-benchmarks.sh` also fails a production file below a maintainability of 85 ([pending:every-file-keeps-maintainability-85]); how to raise one: `.claude/skills/validate-app/references/fallow-scoring.md`.

`.husky/pre-push` runs `npm test`, `check-types.sh` when the pushed range touches `app/`, then `fallow-gate.sh` and `check-quality-benchmarks.sh` when it touches `app/src/` (about 1–2 min; skipped with `SKIP:` when `app/node_modules` is absent).

## If `.claude/hooks/` or `scripts/` changed, also run

```bash
bash scripts/test-check-file-mode.sh
bash scripts/test-check-test-repointing.sh
bash scripts/test-edit-gate.sh
bash scripts/test-block-main-commit.sh
bash scripts/test-precommit-scope.sh
bash scripts/test-check-html-parity.sh
bash scripts/test-reuse-lookup.sh
bash scripts/test-check-dupes.sh
bash scripts/test-check-types.sh
bash scripts/test-check-quality-benchmarks.sh
bash scripts/test-check-test-coverage.sh
bash scripts/test-scaffold-game-screens.sh
```

## If `.claude/skills/` or `.claude/rules/` changed

The "Always run" list already holds `check-skill-pointers.sh`: every new `SKILL.md` or rule file needs a row in `00-File-Inventory.md`, or `quality / structure` fails in CI. Add the row in the same commit.

## If `database/` changed, also run

```bash
bash scripts/check-constraint-mirror.sh
```

Then work through the Validation Checklist in `database/CLAUDE.md` by hand (file name and header, order against `main`, index rationale, spec sync) — it is not fully mechanized.

## If `decisions/` or `DECISIONS.md` changed, also run

```bash
bash scripts/check-decision-ids.sh
bash scripts/check-decision-pending.sh
```

`check-decision-ids.sh` is the durable integrity guard for the MADR ledger: frontmatter and headings valid, ids unique and equal to the file name, `supersedes`/`superseded-by` point both ways, no id from the split baseline missing. `check-decision-pending.sh` dry-runs the numbering that `decision-ids.yml` does on `main` after the merge: it fails on a `[pending:<slug>]` citation without a record, a pending file whose slug is already numbered in its domain, or a citation in a migration, seed or workflow file. Pending records themselves pass. Both run unconditionally in `quality.yml` CI, so a missed local run is still caught before merge — they are absent from the local "Always run" list and `.husky/pre-commit` because they have nothing to say unless `decisions/**` itself changed. `context-maintenance`'s decision-ledger step calls this out directly when a new decision record is added.

## If only `docs/` changed

The "Always run" scripts above already cover doc consistency (context map, links, token budget). No additional scripts apply — also review `docs/CLAUDE.md`'s Editing Workflow by hand (canonical-doc-first, cascade to secondary docs), which is not mechanized. If the changed docs are under `decisions/` or `DECISIONS.md`, see the section above instead.

## Adding a gate

The wiring list is the `ADDING A GATE` comment in `scripts/check-gate-wiring.sh`, which fails until every place is wired; run it after adding a `scripts/check-*.sh` or `scripts/test-*.sh`.

## Reporting

State each script's result (`OK` or `FAIL` and why) explicitly in the completion report. Do not summarize as "gates pass" without having actually run every applicable script in this session.
