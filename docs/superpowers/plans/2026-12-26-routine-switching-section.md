# Routine Switching Section Implementation Plan

**Goal:** the Routines tab shows a Switching section below Doubles, as approved on 2026-12-26 (Screens artifact, `Stats.html#g-switching`).

**Architecture:** one read-only route, `GET /api/statistics/skills/switching`, over two existing views. A pure module splits the darts by aim. The comparison, hero and load scope of Doubles become shared parts. No migration.

## Constraints

- Only darts thrown inside a routine, entered on the board, in finished steps.
- The exercise type decides the aim, not the stored zone.
- Units: **darts**, **hits** (darts that count for their aim), **visits** (three recorded darts).

## Steps

1. Share what Doubles has: `skill-progress.module.ts`, `skill-view.ts`, `skill-section.data.ts`, `RoutineSkill*.astro`. Doubles looks and counts the same.
2. `switchingProgress()` with the repository read, service, route and schema.
3. View functions, `routineSwitchingSection()` and the cards.
4. Check against the owner's data and the design; loading height equals loaded height.
5. Docs, decision record, gates, one PR.

## Expected numbers (owner's data on 2026-12-26)

| Value | Segment | Double |
| ----- | ------- | ------ |
| Darts, hits | 959, 503 | 699, 71 |
| Latest 300 | 163 hits, 19 of them trebles, 15.5 mm | 29 hits, 26.1 mm |
| 300 before | 164 hits, 16.0 mm | 30 hits, 27.6 mm |
| Verdict | Same | Same |
| Darts 1, 2, 3 | 178/324, 160/319, 165/316 | 19/234, 34/233, 18/232 |
| Visits with 3, 2, 1, 0 hits | 46, 130, 98, 42 | 1, 5, 58, 168 |
