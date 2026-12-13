---
id: pending
status: accepted
date: 2026-12-13
origin: contemporaneous
original-date:
tags: [frontend, design-sync, process]
scope: repository
decision-makers: [owner]
consulted: []
informed: []
supersedes:
superseded-by:
---

# New screens are designed in the Design System artifact before they are built

## Context and Problem Statement
Eleven games shipped in December 2026 (Bull 500 through Bowling Darts) with setup, play and result screens that had no frame in the Design System artifact. The artifact only caught up afterwards, as screenshots of the built app (`Game Screens.html`, PR #1479). The owner asked (2026-12-13) that before a new feature is added, the design system is updated.

## Decision Drivers
* The artifact is the design authority (D0585); screens built without it invert that.
* The owner wants to approve how a screen looks before it is coded.
* The artifact must not lag `main`.

## Considered Options
* Design first: draw and approve new screens in the artifact before the plan
* Design after: shoot built screens into the artifact once the feature merges

## Decision Outcome
Chosen option: "Design first". A feature that adds a screen or visibly changes one draws it in the artifact (390 px frames from the artifact's tokens and components, with a loading state) after the spec names the screens and before `superpowers:writing-plans`; the owner approves the frames, and the plan builds to them. After merge the as-built screenshot replaces the design frame. Screens that reuse an existing look unchanged are exempt.

### Consequences
* Good, because the owner sees and approves every new screen before code exists.
* Good, because the artifact stays ahead of, or level with, `main`.
* Bad, because every new screen waits on an owner approval.
* Neutral, because the after-merge re-shoot still costs one artifact file per game (512-file cap).

### Confidence
High — the owner asked for it directly.

### Revisit When
The artifact moves, the file cap blocks new frames, or approvals routinely stall feature work.

### Confirmation
`.claude/skills/syncing-design-system/SKILL.md` § 14; the `superpowers:writing-plans` row in root `CLAUDE.md`; `.claude/skills/authoring-game-rules/SKILL.md` hand-off.

## Pros and Cons of the Options
### Design first: draw and approve new screens in the artifact before the plan
* Good, because the design leads, as D0585 intends.
* Bad, because it adds a step before planning.

### Design after: shoot built screens into the artifact once the feature merges
* Good, because it costs nothing up front.
* Bad, because screens ship unreviewed and the artifact lags.

## Evidence / More Information
Decided: 2026-12-13, owner, in the project thread after PR #1479 merged. Related: D499, D523, D524, D0585.
