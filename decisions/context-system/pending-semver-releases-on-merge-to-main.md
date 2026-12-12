---
id: pending
status: accepted
date: 2026-12-12
origin: contemporaneous
original-date:
tags: [ci, release, versioning, github-actions]
scope: repository
decision-makers: [owner]
consulted: []
informed: []
supersedes:
superseded-by:
---

# Every shipping merge to main gets a semver tag and GitHub Release, 0.x until the owner cuts 1.0.0

## Context and Problem Statement
The app had no versions: no tags, no releases, and `app/package.json` stuck at `0.0.1`. The owner wants a version for every merge into `main`, set automatically, with release notes, and the 966 PRs merged so far versioned as well. `main` takes signed commits through pull requests only, so CI cannot push a bumped version file.

## Decision Drivers
* No manual step per merge; the PR title and labels already say what a change is.
* Nothing may need a commit to `main` outside a PR.
* A version should mean "what the player has", not "what the repo has": most merges are docs, gates or the graph refresh.
* The owner: the app is not at v1 yet.

## Considered Options
* Semver tags + GitHub Releases from a repo-owned rules module, run on push to `main`
* release-please (release PR that bumps `package.json` and `CHANGELOG.md`)
* semantic-release with the conventional-commits preset
* Date-based versions (`2026.12.12.1`)

## Decision Outcome
Chosen option: "Semver tags + GitHub Releases from a repo-owned rules module", because it needs no commit to `main`, releases on the merge itself, and lets "ships" mean the app and database paths of this repo rather than any commit type.

Rules: a merge releases only when it changes `app/src`, `app/public`, the app's package and build config, or `database/migrations` / `database/seeds`; `release:*` labels override; a breaking title (`!`) or `BREAKING CHANGE:` line is a major, a minor while `0.x`; `feat` is a minor; any other shipping merge a patch. `1.0.0` only through the `release:major` label. History is replayed with the same rules (owner's choice over monthly milestones or a single baseline).

### Consequences
* Good, because every deployable change has a version and notes without anyone acting.
* Good, because docs, CI and graph-refresh merges do not inflate the version; they are listed in the next release's notes.
* Bad, because the version is not in the repo files: a checkout must ask git (`git describe --tags`) for it, and showing it in the app needs a build-time step.
* Bad, because the replay produces about 560 releases and a `0.157.x` version, which says little about maturity.
* Neutral, because PR titles now drive the version, so a wrong type (`fix` for a feature) gives a wrong bump unless relabelled.

### Confidence
Medium — the shipped-path list is a judgement; it may need tuning once real releases come out.

### Revisit When
* The owner cuts `1.0.0`, or wants the version shown in the app.
* A merge ships something outside the shipped paths, or a release is cut for a merge that shipped nothing.
* `main`'s ruleset allows a release bot to commit.

### Confirmation
Tests of the rules module; the release job's run summary names the bump and its reason for every merge.

## Pros and Cons of the Options
### release-please
* Good, because it is maintained upstream and writes a `CHANGELOG.md`.
* Bad, because a release waits for someone to merge its release PR: not automatic on merge, and the release PR's commit needs the same signature and review as any other.

### semantic-release
* Good, because it releases on push without a PR.
* Bad, because its default flow commits `package.json`/`CHANGELOG.md` to `main`, and its notion of "releasable" is the commit type, so `feat(skills)` doc changes would bump the version.

### Date-based versions
* Good, because there is nothing to judge.
* Bad, because the version then says nothing about what changed, which the owner asked rulings for.

## Evidence / More Information
* Spec and backfill plan: `docs/superpowers/specs/2026-12-12-release-versioning-design.md`
* Rules: `docs/architecture/03-Engineering-Workflow.md` § Versioning and Releases; notes: `.github/release-notes-template.md`
* Decided: 2026-12-12 (owner chose the full replay and 0.x in the project thread)
