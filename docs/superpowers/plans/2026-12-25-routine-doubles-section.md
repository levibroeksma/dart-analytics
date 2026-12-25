# Routine doubles section Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** The Routines tab on Statistics opens with a Doubles section that shows how the player's doubles are developing across all routines.

**Architecture:** One read-only endpoint, `GET /api/statistics/skills/doubles`, returns everything the section needs. It reads three existing views, folds the numbers in pure modules and stores nothing. One Alpine scope loads it and six Astro cards draw it.

**Tech Stack:** Astro, Alpine, Tailwind v4, TypeScript, Drizzle over Neon Postgres, Zod, Vitest. No new dependency. **No migration.**

**Design (approved 2026-12-25):** Screens artifact `74b59d59-1da6-4dfc-92df-eef06fc77f0b`, `Stats.html#g8`. Markup source: `/mnt/project-files/ds-progress/state.astro`.
**Statistics definitions:** https://claude.ai/artifact/M92GbjCBHe4MXGoNQHSZKZ

**Delivery:** one branch, one PR. When the build starts, copy this file to `docs/superpowers/plans/` and commit it first.

## Global Constraints

- Only darts thrown inside a routine count: every read starts from `v_stats_routine_step_facts`. No match data, no solo games.
- Only `input_mode_key = 'VISUAL_BOARD'`, statuses `COMPLETED` and `ABANDONED`.
- A dart is "at a double" when `intended_zone_key = 'DOUBLE'` **and** `intended_target_number IS NOT NULL`. Halve-It stores the zone without a number and stays out. The bull is not a double ring and stays out of everything except preferred double.
- Group size 300 darts. A comparison needs 600. Better or worse needs the median distance to move by at least 3.5 mm.
- Best and worst double have no minimum number of darts.
- Rates and verdicts are derived on read and never stored.
- Every value has a skeleton of its loaded height.
- `types.ts` barrels, no inline comments, no Tailwind arbitrary values, `x-cloak` with every `x-show`, no `x-init`.
- Unit names used below: **darts** (thrown at a double), **hits** (darts in the intended double), **attempts** (tries at a checkout, never darts).

## Review Focus

- A Halve-It dart in the counts makes the total 756 instead of 747.
- Darts without a landing point count in darts and hits, but not in distance or drift.
- An attempt that **starts** on a one-dart finish never counts for preferred double.
- `turns.sequence_number` restarts per stage: 121 must not interleave its rounds.
- With fewer than 600 darts there is no `previous` group and no verdict.
- Loading and loaded have the same height.

## Expected numbers (Levi's data on 2026-12-25)

Read through the same two views this plan uses. Task 8 checks the build against them.

| Value | Expected |
| ----- | -------- |
| Darts, hits | 747, 77 |
| Latest 300 | 27 hits (9.0%), median 26.4 mm, drift 0.0 sideways and 4.1 mm low |
| 300 before | 32 hits (10.7%), median 27.7 mm |
| Verdict | Same |
| Misses | 332 outside, 283 inside, 55 other |
| First, second, third dart | 20/250, 36/249, 21/248 |
| Most hits, highest %, lowest % | D8 (15 of 80), D1 (3 of 15), D19 (0 of 6) |
| Preferred double, 121 and Ten Up One Down only | 226 attempts: D16 70, D20 64, Bull 18 |

Catch 40 and Random Checkout add a few attempts to the last row, because the check above did not include them (26 darts in total).

---

### Task 1: Contract and types

**Files:**
- Modify: `app/src/modules/stats/types.ts`, `app/src/pages/api/statistics/types.ts`, `app/src/lib/client/api/types.ts`, `app/src/lib/stats/constants.ts`
- Test: `app/tests/pages/api/statistics/types.test.ts`, `app/tests/lib/stats/constants.test.ts`

**Interfaces — Produces:**

```ts
/** modules/stats/types.ts */
export type DoubleDartRow = {
  intendedTargetNumber: number;
  hit: boolean;
  locationX: number | null;
  locationY: number | null;
};
export type DoubleCountRow = {
  intendedTargetNumber: number;
  dartNumber: number;
  outcome: "HIT" | "INSIDE" | "OUTSIDE" | "OTHER";
  darts: number;
};
export type DoublesWindow = {
  darts: number;
  hits: number;
  medianMm: number | null;
  driftX: number | null; // mm, positive = right
  driftY: number | null; // mm, positive = low
};
export type DoublesVerdict = "BETTER" | "SAME" | "WORSE";
/** One attempt at a checkout: the score it started on and each visit's opening score. */
export type CheckoutAttempt = {
  visits: { startingRemaining: number; darts: { score: number }[] }[];
  bullFinish: boolean;
};
export type DoublesProgress = {
  darts: number;
  latest: DoublesWindow;
  previous: DoublesWindow | null;
  verdict: DoublesVerdict | null;
  doubles: { number: number; darts: number; hits: number }[];
  misses: { inside: number; outside: number; other: number };
  byDart: { dartNumber: number; darts: number; hits: number }[];
  preferred: {
    attempts: number;
    doubles: { finish: number; attempts: number }[]; // finish 2-40 even, or 50 = bull
  };
};
```

- `constants.ts`: `DOUBLES_GROUP_DARTS = 300`, `DOUBLES_VERDICT_MM = 3.5`.
- `DoublesProgressResponse` in the route types mirrors `DoublesProgress` in Zod. Counts are `z.number().int().nonnegative()`, millimetres are `z.number()`. Export `DoublesProgressResponseData` and re-export it from the client types, as `GameVariationsResponseData` is.

- [ ] Write failing tests: the schema accepts the table above as a payload, rejects a negative count, and accepts `previous: null` with `verdict: null`.
- [ ] Run `npx vitest run tests/pages/api/statistics/types.test.ts tests/lib/stats/constants.test.ts`. Expect FAIL.
- [ ] Add the types, schema and constants. Run again. Expect PASS.
- [ ] Commit: `feat(stats): contract for routine doubles progress`.

### Task 2: Distance, drift and verdict

**Files:**
- Create: `app/src/modules/stats/doubles-progress.module.ts`
- Test: `app/tests/modules/stats/doubles-progress.module.test.ts`

**Interfaces — Consumes:** `zoneCentroid`, `DoubleDartRow`, both constants. **Produces:** `doublesWindow(rows)`, `compareDoubles(rows): { latest; previous; verdict }`, with `rows` newest first and at most 600 long.

```ts
function median(values: readonly number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = sorted.length >> 1;
  return sorted.length % 2 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2;
}

export function doublesWindow(rows: readonly DoubleDartRow[]): DoublesWindow {
  const offsets = rows.flatMap((row) => {
    if (row.locationX === null || row.locationY === null) return [];
    const centre = zoneCentroid(row.intendedTargetNumber, "DOUBLE");
    if (centre === null) return [];
    return [{ dx: row.locationX - centre.x, dy: row.locationY - centre.y }];
  });
  return {
    darts: rows.length,
    hits: rows.filter((row) => row.hit).length,
    medianMm: median(offsets.map(({ dx, dy }) => Math.hypot(dx, dy))),
    driftX: median(offsets.map(({ dx }) => dx)),
    driftY: median(offsets.map(({ dy }) => dy)),
  };
}

export function compareDoubles(rows: readonly DoubleDartRow[]) {
  if (rows.length < 2 * DOUBLES_GROUP_DARTS)
    return { latest: doublesWindow(rows), previous: null, verdict: null };
  const latest = doublesWindow(rows.slice(0, DOUBLES_GROUP_DARTS));
  const previous = doublesWindow(
    rows.slice(DOUBLES_GROUP_DARTS, 2 * DOUBLES_GROUP_DARTS),
  );
  return { latest, previous, verdict: verdictOf(latest, previous) };
}
```

`verdictOf` returns `null` when either median is `null`, `BETTER` when `previous - latest >= 3.5`, `WORSE` when `latest - previous >= 3.5`, else `SAME`.

- [ ] Write failing tests:
  - a dart on the centre of D20 (`x 0, y -166`) gives distance 0;
  - a dart 4 mm below it gives `driftY` 4; 4 mm to its right gives `driftX` 4;
  - an even count averages the two middle values;
  - a dart without a location counts in `darts`, not in the median;
  - 599 rows give no `previous`; 600 give both groups of 300;
  - 3.5 mm closer is `BETTER`, 3.4 mm is `SAME`, 3.5 mm further is `WORSE`.
- [ ] Run the file. Expect FAIL. Implement. Expect PASS. Commit: `feat(stats): median distance and verdict for doubles`.

### Task 3: Counts per double, miss side and dart

**Files:** Modify `app/src/modules/stats/doubles-progress.module.ts` and its test.

**Interfaces — Consumes:** `DoubleCountRow[]`. **Produces:** `doublesCounts(rows): Pick<DoublesProgress, "darts" | "doubles" | "misses" | "byDart">`.

- `doubles` is sorted by number and lists only doubles with at least one dart.
- `byDart` always has three entries, 1 to 3, zero-filled.
- `misses` sums the three miss outcomes. `OTHER` holds misses level with the ring on another number and misses without a landing point.

- [ ] Write failing tests: rows for two doubles and all four outcomes give the right sums; no rows give `darts: 0`, no doubles and three zero darts.
- [ ] Run. Expect FAIL. Implement. Expect PASS. Commit: `feat(stats): doubles counts by number, side and dart`.

### Task 4: Preferred double

**Files:**
- Create: `app/src/modules/stats/checkout-attempts.module.ts`, `app/src/modules/stats/preferred-double.module.ts`
- Test: one file each under `app/tests/modules/stats/`

**Interfaces — Consumes:** `sessionCheckoutVisits` (`x01-checkout-sessions.module.ts`), `groupBySession` and `sessionFactsOf` (`replay.module.ts`), `getDartExerciseEngineFactory`. **Produces:**

```ts
export const CHECKOUT_EXERCISE_RULESETS: readonly ExerciseRulesetVersionKey[]; // the five below
export function x01Attempts(rows: readonly X01CheckoutDartRow[], setSequences?: ReadonlyMap<string, number>): CheckoutAttempt[];
export function exerciseAttempts(rows: readonly StepFoldSession[]): CheckoutAttempt[];
export function preferredDoubles(attempts: readonly CheckoutAttempt[]): DoublesProgress["preferred"];
```

What one attempt is:

| Step | One attempt |
| ---- | ----------- |
| Ten Up One Down | one visit |
| 121 | all visits in one `ROUND` stage |
| 501 | all visits in one `LEG` stage |
| Catch 40, Random Checkout, Double Down, Finishing Pyramid, Hubbe | the visits between two changes of the engine state's `attempts` |

Their ruleset keys: `CHECKOUT_SEQUENCE_V1`, `RANDOM_CHECKOUT_V1`, `DOUBLE_DOWN_V1`, `CHECKOUT_PYRAMID_V1`, `CHECKOUT_TIERS_V1`. Each of these engines exposes `remaining` and `attempts`, so one fold serves all five. The state before turn *i* gives that visit's opening score:

```ts
const opening = factory
  .create(configuration, { ...facts, turns: facts.turns.slice(0, index) })
  .state() as { remaining: number; attempts: number };
```

`bullFinish` is `false` only when the session's configuration bars it, otherwise `true`. A session whose engine throws or whose key has no factory is skipped, as `foldOneSession` does. Importing the five engine modules registers them; copy the import style of `step-result.module.ts`.

The rule for one attempt:

```ts
function isDouble(remaining: number, bullFinish: boolean): boolean {
  if (remaining === 50) return bullFinish;
  return remaining >= 2 && remaining <= 40 && remaining % 2 === 0;
}

/** The first double the player left and threw from, or `null`. */
function firstDoubleLeft({ visits, bullFinish }: CheckoutAttempt): number | null {
  const start = visits[0]?.startingRemaining;
  if (start === undefined || isDouble(start, bullFinish)) return null;
  for (const visit of visits) {
    let remaining = visit.startingRemaining;
    for (const dart of visit.darts) {
      if (isDouble(remaining, bullFinish)) return remaining;
      remaining -= dart.score;
      if (remaining < 2) break;
    }
  }
  return null;
}
```

`preferred.attempts` counts only attempts with a first double left, so the shares add up to 100%. `doubles` is sorted by attempts, most first, then by lower finish.

- [ ] Write failing tests for `preferredDoubles`: 60 then single 20 gives D20; an attempt starting on 40 gives nothing; a double left with the last dart of a one-visit attempt gives nothing; the same case in 121 counts on the next visit; a bust visit does not carry its darts over; 50 counts as bull only when `bullFinish` is true; a later double in the same attempt is ignored.
- [ ] Write failing tests for both attempt builders: two 121 rounds whose turn numbers both start at 1 stay apart; two TUOD visits are two attempts; a Catch 40 outshot over two visits is one attempt; an undecodable session is skipped.
- [ ] Run both files. Expect FAIL. Implement. Expect PASS. Commit: `feat(stats): preferred double from routine checkouts`.

### Task 5: Repository reads

**Files:** Modify `app/src/repositories/statistics.repository.ts`, `app/tests/repositories/statistics.repository.test.ts`, `app/tests/repositories/statistics-sql-golden.test.ts` (and its snapshot).

**Interfaces — Produces:**

```ts
findRoutineDoubleCounts(db, playerId, radii: { inner: number; outer: number }): Promise<DoubleCountRow[]>
findLatestRoutineDoubleDarts(db, playerId, limit: number): Promise<DoubleDartRow[]>
findRoutineCheckoutSessionIds(db, playerId, exerciseRulesets, maxDarts): Promise<{ x01: string[]; exercise: string[] }>
findX01RowsOfSessions(db, playerId, sessionIds): Promise<X01CheckoutDartRow[]>
findStepRowsOfSessions(db, playerId, sessionIds): Promise<StepFoldSession[]>
```

- The first two join `v_game_replay` to `v_stats_routine_step_facts` on `session_id` and share one condition helper for player, input mode, statuses and the "at a double" rule. Filter `player_id` on both views.
- `findRoutineDoubleCounts` groups by intended number, dart number and outcome, so it returns at most 20 × 3 × 4 rows however many darts exist. Radii come from `BOARD_RADII_MM` (162 and 170), never as literals in the SQL.
- `findLatestRoutineDoubleDarts` orders by `completed_at, session_id, stage_sequence, turn_sequence, dart_number`, all descending, with `LIMIT 600`.
- `findRoutineCheckoutSessionIds` takes game steps `501`, `TUOD`, `ONE_TWENTY_ONE` and the five exercise rulesets, newest first, while the running sum of `dart_count` stays at or under `MAX_FOLD_DARTS` (5,000). This bounds the fold.
- `findX01RowsOfSessions` reuses `findX01CheckoutDarts`' columns, mapping, order and `standardRulesPin`. Extract the shared part instead of copying it. An empty id list returns `[]` without a query, in both session reads.

- [ ] Write failing tests: rendered SQL names only `v_*` relations, binds the player, both statuses and `VISUAL_BOARD`, has `IS NOT NULL` on the intended number, orders descending and limits; `NUMERIC` coordinates arrive as numbers; an empty id list sends nothing. Add each read to the golden test.
- [ ] Run both files. Expect FAIL. Implement and update the snapshot. Read the snapshot diff: only new entries. Expect PASS. Commit: `feat(stats): routine doubles reads`.

### Task 6: Service and route

**Files:**
- Modify: `app/src/services/statistics.service.ts`, `app/src/lib/client/api/statistics.ts`, `app/tests/services/statistics.service.test.ts`, `app/tests/integration/statistics-sql.itest.ts`, the client API's existing statistics test
- Create: `app/src/pages/api/statistics/skills/doubles.ts`, `app/tests/pages/api/statistics/skills-doubles.test.ts`

**Interfaces — Produces:** `getDoublesProgress(playerId): Promise<ServiceResult<DoublesProgress>>`, `fetchDoublesProgress(): Promise<DoublesProgressResponseData>`.

```ts
/** The owner's doubles across every routine; takes no query. */
export const GET = statisticsRoute({
  schema: z.object({}).strict(),
  run: ({ playerId }) => getDoublesProgress(playerId),
});
```

The service runs the counts, the latest 600 darts and the session ids in parallel, then the two session reads in parallel, then the folds. A player without routine darts gets a normal answer with zeros, not `NOT_FOUND`. The 501 fold also needs `findSetSequences(db, playerId)`; read it as the caller of `findX01FoldRows` does.

- [ ] Write failing tests: 200 with `private, no-store` and a body the schema accepts; any query parameter gives `VALIDATION_FAILED`; the service passes the player id to every read; zero darts gives zeros and `verdict: null`.
- [ ] Add `getDoublesProgress` to the integration file, so CI runs the SQL on real Postgres. Include the fixture player and an unknown player.
- [ ] Run the unit files. Expect FAIL. Implement. Expect PASS. Commit: `feat(api): GET statistics/skills/doubles`.

### Task 7: The section

**Files:**
- Create: `app/src/lib/stats/doubles/routine-doubles-view.ts`, `app/src/lib/stats/sections/routine-doubles.data.ts`, and their tests
- Create in `app/src/components/layout/statistics/`: `RoutineDoubles.astro` (scope, heading, error), `RoutineDoublesHero.astro`, `RoutineBestDouble.astro`, `RoutinePreferredDouble.astro`, `RoutineDrift.astro`, `RoutineMisses.astro`, `RoutineDartInVisit.astro`
- Modify: `app/src/pages/statistics/index.astro`, `app/src/lib/client/alpine/register-route-data.ts` and its test, `app/src/lib/types.ts` barrels as needed

**Interfaces — Produces:** `routineDoublesSection()` with `loading`, `error`, `load()`, `sort: "rate" | "hits"`, `open` and one getter per card. All wording and rounding live in `routine-doubles-view.ts`, which is pure and tested; the components only place text.

Rules the view module holds:

| Card | Rule |
| ---- | ---- |
| Hero | Rate of `latest`, one decimal. Pill: Better (`success`), Same (neutral), Worse (`error`), Too few darts (neutral) |
| Hero, distance | "1.3 mm closer", "2.0 mm further" or "No change" |
| Hero, marker | Position `50 + (previous - latest) / 3.5 * 25` percent, held between 2 and 98 |
| Hero, sentence | "Judged on distance. It counts as better from 3.5 mm closer." When verdict and hit rate point in opposite directions: "Your hit rate moved the other way. Distance decides, because it is the steadier measure." |
| Hero, under 600 darts | "All darts so far", `n / 600`, and how many darts remain |
| Highest % | Ties go to more darts, then the lower number. "–" when there are no hits |
| Most hits | Ties go to the higher rate, then the lower number. "–" when there are no hits |
| Lowest % | Ties go to more darts, then the lower number |
| Preferred | Top three, share of attempts, and the hit rate of that double. Bull and doubles without darts show "–" |
| Drift | `describeDrift(driftX, driftY)`. "Half your darts land within 26 mm of the double" uses `latest.medianMm`, rounded |
| Misses, dart in the visit | One decimal. The best dart has the full accent colour |

- [ ] Write failing tests for each row above, plus the expected-numbers payload giving 9.0%, Same, "1.3 mm closer", D1, D8, D19 and "4 mm low".
- [ ] Write failing tests for the scope: it loads once on `init`, a failed read sets `error` and keeps `loading` false, `load()` retries, and the open list re-sorts.
- [ ] Run them. Expect FAIL. Implement both modules. Expect PASS. Commit.
- [ ] Build the components from `/mnt/project-files/ds-progress/state.astro`. Replace its arbitrary values: the preferred row's column widths and the double's bar widths need existing utilities, a token or a bound `:style`. Use `Toggle` for "By % / By hits", `x-collapse` for the list, `ErrorAlert` and `Button` for the error with a "Try again" action. The arrow is a `Button` with an `ariaLabel` and `aria-expanded`.
- [ ] No darts at a double yet: show the hero with "–" and `0 / 600`, and the preferred double card. Hide the other four cards.
- [ ] In `index.astro`, replace the "Routine statistics are being rebuilt." paragraph with `<template x-if="tab === 'routines'"><RoutineDoubles /></template>`. The section loads only when the tab opens.
- [ ] Check with `node scripts/screenshot-page.mjs /statistics out.png --click Routines --fixture "skills/doubles=<file>"` at 390 px: loaded, list open, loading, 214 darts, 0 darts and error. Compare the first four side by side with the approved frames. Measure loading against loaded height: equal.
- [ ] Commit: `feat(stats): doubles section on the Routines tab`.

### Task 8: Proof, docs and PR

**Files:** `docs/architecture/10-Statistics/00-Overview.md` (§6 route, §8 population), `10-Statistics/01-Section-Catalog.md` (new "Skill sections" part; the "Career-wide doubles" and "Dart-level sections for non-game steps" lines under Deferred), `06-API/04-Endpoint-Contracts.md`, `07-Frontend/08-Component-Inventory.md`, `00-File-Inventory.md`, `GLOSSARY.md` (preferred double, drift), `docs/context-history/<date>-routine-doubles-section.md`, `decisions/api/pending-skill-statistics-across-routines.md`.

- [ ] Check the endpoint's answer for Levi's player against the expected-numbers table, read-only. New routine darts since 2026-12-25 change the totals; in that case compare with the same query limited to sessions completed before 2026-12-26.
- [ ] The decision record holds: skills instead of routines on this tab, 300 against 300, distance decides, 3.5 mm, first double left.
- [ ] Write the docs. Run the `context-maintenance`, `run-all-gates` and `validate-app` skills.
- [ ] Format, push, open the PR, subscribe to it, and send Levi the push notification.
- [ ] After the merge: re-shoot the four states from `main`, replace the design frames in `Stats.html#g8` with them, and drop the "being rebuilt" frame.

---

## Left out on purpose

- No period filter: progress compares darts, not dates.
- No offline cache for this answer. It is one small response, read when the tab opens.
- The unused routine store and the per-routine endpoints stay as they are.
- Other skills. Each becomes its own section and its own route under `statistics/skills/`.
