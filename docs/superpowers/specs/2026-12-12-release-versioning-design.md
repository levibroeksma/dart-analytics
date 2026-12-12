# Release versioning on merge to main — design and backfill plan

Date: 2026-12-12 · Owner: Levi · Record: [pending:semver-releases-on-merge-to-main]

The rules themselves live in `docs/architecture/03-Engineering-Workflow.md` § Versioning and Releases. This spec covers how they are run: the merge-time release job and the one-off replay of history.

## Owner choices (2026-12-12)

- Every merge into `main` is versioned automatically.
- History is backfilled by replaying the rules over every merged PR, not by monthly milestones and not by a single baseline.
- "Current version is not at v1 yet": history stays `0.x`; `1.0.0` comes only from a PR the owner labels `release:major`.

## Constraints from the repo

- `main` accepts signed commits through pull requests only, and only the owner can bypass. A workflow cannot push a version bump to `main`, so the version lives in tags and GitHub Releases. `app/package.json` keeps `0.0.1` and is not read.
- No ruleset covers tags, so `GITHUB_TOKEN` with `contents: write` can create them.
- Since about 2026-07-10 every change reaches `main` as a PR; squash titles are conventional (`feat(stats): …`) from then on, apart from bundled "Issue fixes: …" PRs. Almost every merge is followed by a `chore(graph): refresh knowledge graph` PR.
- There are no existing tags or releases.

## Merge-time release job

`.github/workflows/release.yml`, `on: push` to `main`, concurrency group `release` without cancelling, so merges are released in order.

1. Find the newest `v*` tag reachable from the pushed commit. If there is none, stop with a notice: the backfill has not run yet.
2. List the PRs merged between that tag and the pushed commit (first-parent commits of `main`, each looked up with `GET /repos/{owner}/{repo}/commits/{sha}/pulls`), with title, labels, body and the files of their commit.
3. Apply the bump table to each PR and take the highest bump. None: stop, the merges wait for the next release.
4. Render `.github/release-notes-template.md`. The releasing PR is the newest one with a bump; the others go under "Also merged". Decision records are the `decisions/**/D*.md` files added in the range; database lines are the files added under `database/migrations/` and `database/seeds/`.
5. Create an annotated tag `v<version>` on the pushed commit and a GitHub Release with the notes, marked latest.

The rules are one pure module under `scripts/release/` with Vitest tests in `app/tests/scripts/release/`, the same layout as `scripts/decisions/`. The job and the backfill both import it.

## Backfill plan

### Scope

Every PR merged into `main` up to the moment the backfill runs: 966 on 2026-12-12, from #1 (2026-07-09) to #1464. Commits pushed to `main` without a PR in the first days are folded into the next PR's range, so their files count towards that PR.

### Dry run on 2026-12-12 (no overrides)

| | PRs |
| - | - |
| Release, minor (`feat`) | 157 |
| Release, patch | 405 |
| No release (nothing shipped) | 404 |
| Major | 0 |

Result: 562 releases, from `0.0.1` (#1) to `0.157.0` (#1464).

With the overrides file (73 of the 187 untyped PRs set to minor), new pages as minors, design sync runs as patches and `deps-dev` updates releasing nothing: 566 releases, 230 minor and 336 patch, ending at `0.230.0`. 187 of the patch releases come from titles without a conventional type ("Apply dark teal theme across app shell and navigation", "Issue fixes: …"), which default to patch.

### Steps

1. **Overrides.** Claude proposes a level for each of the 187 untyped shipping PRs in `scripts/release/backfill-overrides.tsv` (`<PR number>\t<major|minor|patch|none>\t<why>`), judged from the title and body against the rulings. The owner reviews the file in the automation PR. Only untyped titles are overridden; typed titles follow the table as merged.
2. **Dry run.** `release-backfill.yml` (`workflow_dispatch`, input `dry_run`, default `true`) computes every version and renders every release's notes. It uploads them as a run artifact (`versions.tsv` plus one notes file per version) and writes the version table to the run summary. Nothing is created.
3. **Owner review** of the dry-run artifact.
4. **Real run** (`dry_run: false`), oldest first:
   - annotated tag `v<version>` on the PR's merge commit, tagger date set to the PR's merge time, so `git tag --sort=creatordate` reads in history order;
   - GitHub Release with `make_latest: false`, the merge date in the notes' header;
   - one call per second against the secondary rate limit; an existing tag is skipped, so a failed run is resumed by starting it again;
   - last, the newest release is marked latest.
5. **Cutover.** The release job does nothing while no tag exists (step 1 of the job), so the automation PR can merge before the backfill. Merges that land between that PR and the backfill run are part of the replay. After the run, the next merge is released by the job.

### Undo

`release-backfill.yml` in `undo` mode recomputes the same plan and deletes those releases and tags. Tags and releases do not touch `main`, deploys or the database.

## Labels

`release:major`, `release:minor`, `release:patch` and `release:skip` are created on the repository with the automation PR.

## Pull requests

1. Rulings, notes template, this plan and the decision record (docs only).
2. Release module with tests, `release.yml`, `release-backfill.yml`, the overrides file and the labels. Opened from `main` once PR 1 has merged, so it is not stacked on it.

## Out of scope

- Showing the version in the app (e.g. on the profile screen). It needs the tag at build time in `deploy.yml`; a later task.
- A `CHANGELOG.md` in the repo: it would need a commit to `main` per release.
