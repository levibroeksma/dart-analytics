# Exercise Progress Statistics Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A server-folded `exercise-progress` statistics read that returns, per bucket and per measure, the summed numerator/denominator and the best session (the personal best candidate) for each of the 18 routine-step exercises.

**Architecture:** One measure registry (`EXERCISE_MEASURES`) defines every measure once. Each session is replayed through its own engine (non-game kinds, as `step-result` does) or an existing game fold (`ladderAttempts`, `aimedDarts`, owner turn totals) into a flat *reading*; a pure fold turns readings into buckets. A new route serves it with its own `dataVersion`. No migration: `v_stats_routine_step_facts` (0045) and `v_stats_session_facts`/`v_stats_dart_facts`/`v_x01_checkout_darts` already carry every key.

**Tech Stack:** TypeScript, Drizzle (read-only, views), Zod, Vitest, Cloudflare Workers routes (`statisticsRoute`).

**Spec:** `docs/superpowers/specs/2026-12-01-exercise-progress-statistics-design.md`

**Out of scope (next spec):** the client cache scope `exercise:<kind>`, the client API function, the all-time PB merge on the client, and every UI. A client export with no consumer fails the fallow gate, so they land with the page.

## Global Constraints

- Statistics are never persisted; reads go through `v_*` views only (root `CLAUDE.md`).
- A PB is a per-session rate, never a total; records are shown beside it, never as it (spec §Anti-goals).
- No combined measure across exercises (spec §Anti-goals).
- Only sessions with status `COMPLETED` count (spec §Section).
- Game kinds pool only the pinned ruleset version: `SCORE_TRAINING_V1`, `121_V2`, `TUOD_V1`, `AROUND_THE_CLOCK_V2`; both play contexts (spec §Scope).
- A skipped session (no engine, engine throws, missing state field) counts in `skippedSessions`, never guessed.
- A session whose measure denominator is 0 supplies no `best` candidate; a missing record field supplies no record candidate.
- Units: "visit" = up to 3 darts; "attempt" as named per checkout kind (spec §Measures). Every count below names its unit.
- Server fold bound: `MAX_FOLD_DARTS` (darts) checked before any fold row is read.
- No `//` comments inside function bodies; JSDoc cites decisions in parentheses only (`app/CLAUDE.md`).
- TDD per `app/CLAUDE.md` §Test-Driven Development; tests mirror `app/src/` under `app/tests/`.

## Review Focus

1. **A session with zero darts or zero attempts** (a step opened and timed out): the measure must yield no `best`, not `NaN`/`Infinity`. Pinned in Task 4.
2. **A ladder session with no failed attempt**: every attempt counts toward mean target held (spec). Pinned in Task 3.
3. **A legacy `SWITCHING` session with no `exercise_ruleset_version_key`**: it resolves to `SWITCHING:STANDARD` via `dartExerciseKindOf` and is skipped, not 500ed. Pinned in Task 6.
4. **Two sessions tie on the best value**: `best` keeps the earlier `completedAt` (the PB was set first). Pinned in Task 4.
5. **A `kind` path segment outside the registry, or URL-encoded `:`** (`GAME%3A121_V2`): the decoded kind is matched; an unknown kind is `VALIDATION_FAILED`. Pinned in Task 6.

---

## File Structure

| File | Responsibility |
| --- | --- |
| `app/src/modules/stats/exercise-progress/measures.module.ts` (create) | `ExerciseProgressKind` list, `EXERCISE_MEASURES`, `measureValue` |
| `app/src/modules/stats/exercise-progress/readings.module.ts` (create) | per-session reading for every kind (non-game via engine state, game via existing folds) |
| `app/src/modules/stats/sections/exercise-progress.module.ts` (create) | readings → buckets; chunk merge |
| `app/src/modules/stats/types.ts` (modify) | the types below |
| `app/src/repositories/statistics.repository.ts` (modify) | `rulesetVersionKey` on `SessionScope`; exercise fold rows, dart count, data version |
| `app/src/services/statistics.service.ts` (modify) | `getExerciseProgress` |
| `app/src/pages/api/statistics/exercises/[kind]/progress.ts` (create) | route |
| `app/src/pages/api/statistics/types.ts` (modify) | `ExerciseProgressQuery` (= `RoutineStatsQuery` fields, strict) |
| docs (Task 7) | catalog, overview, endpoint contract, decision record |

Shared types (Task 1 defines; all later tasks use exactly these names):

```ts
export type GameProgressKind =
  | "GAME:SCORE_TRAINING_V1" | "GAME:121_V2" | "GAME:TUOD_V1" | "GAME:AROUND_THE_CLOCK_V2";
export type ExerciseProgressKind = DartExerciseKind | GameProgressKind;
export type ExerciseReading = Readonly<Record<string, number>>;
export type ExerciseMeasureSpec = {
  measureKey: string;
  numerator: string;
  denominator: string;
  scale: 1 | 3;
  direction: "higher" | "lower";
  records: readonly { field: string; merge: "max" | "min" }[];
  settingsGroup: ((configuration: Record<string, unknown> | null) => string) | null;
};
export type SessionMark = { value: number; sessionId: string; completedAt: string };
export type MeasureBucket = {
  measureKey: string;
  settingsGroupKey: string | null;
  numerator: number;
  denominator: number;
  sessions: number;
  best: SessionMark | null;
  records: Record<string, SessionMark | null>;
};
export type ExerciseProgressMetrics = { measures: MeasureBucket[] };
export type ExerciseSessionReading = {
  sessionId: string;
  completedAt: string;
  bucketStart: string;
  bucketEnd: string;
  configuration: Record<string, unknown> | null;
  reading: ExerciseReading;
};
```

---

### Task 1: Measure registry

**Files:**
- Create: `app/src/modules/stats/exercise-progress/measures.module.ts`
- Modify: `app/src/modules/stats/types.ts` (types above)
- Test: `app/tests/modules/stats/exercise-progress/measures.module.test.ts`

**Interfaces:**
- Produces: `EXERCISE_PROGRESS_KINDS: readonly ExerciseProgressKind[]`, `EXERCISE_MEASURES: Readonly<Record<ExerciseProgressKind, readonly ExerciseMeasureSpec[]>>`, `isExerciseProgressKind(value: string): value is ExerciseProgressKind`, `measureValue(spec: ExerciseMeasureSpec, reading: ExerciseReading): number | null`.

Registry contents (measureKey · numerator / denominator · scale · direction · records). Every spec has `settingsGroup: null` except Around the Clock.

| Kind | Measures |
| --- | --- |
| `GAME:SCORE_TRAINING_V1` | `three-dart-average` · points / darts · 3 · higher |
| `SCORE_THRESHOLD` | `beat-rate` · beats / visits · 1 · higher |
| `HIT_COUNT` | `hits-per-visit` · hits / darts · 3 · higher |
| `SWITCHING:STANDARD` | `treble-hit-rate` · trebles / darts · 1 · higher |
| `SWITCHING:CHAIN` | `hits-per-visit` · hits / darts · 3 · higher · records `bestChain` max |
| `SWITCHBLADE` | `points-per-visit` · points / darts · 3 · higher |
| `DOUBLE_PATTERN`, `DOUBLES_LOCK` | `doubles-per-visit` · hits / darts · 3 · higher |
| `DOUBLES_SNAKES_LADDERS` | `doubles-per-visit` · hits / darts · 3 · higher · records `finishRounds` min |
| `BULLSEYE_CHECKOUT` | `checkout-rate` · checkouts / visits · 1 · higher |
| `CHECKOUT_SEQUENCE` | `points-per-attempt` · points / attempts · 1 · higher · records `checkouts` max |
| `RANDOM_CHECKOUT` | `checkout-rate` · checkouts / attempts · 1 · higher · records `highestCheckout` max |
| `GAME:121_V2`, `GAME:TUOD_V1` | `mean-target-held` · heldTargetSum / heldAttempts · 1 · higher · records `maxTarget` max |
| `BULL_UP` | `bullseye-rate` · bullseyes / throws · 1 · higher; `bull-rate` · bulls / throws · 1 · higher |
| `TARGET_SCORING` | `hits-per-visit` · hits / darts · 3 · higher · records `bestChain` max |
| `HALVE_IT` | `hits-per-visit` · hits / darts · 3 · higher · records `points` max (the session's final total, points); `halvings-per-visit` · halvings / darts · 3 · lower |
| `GAME:AROUND_THE_CLOCK_V2` | `hits-per-visit` · hits / darts · 3 · higher · `settingsGroup: (c) => String(c?.segment_rule ?? "ANY")` |

- [ ] **Step 1: Write the failing tests**

```ts
it("covers every DartExerciseKind and the four game kinds", () => {
  expect(new Set(Object.keys(EXERCISE_MEASURES))).toEqual(
    new Set([...Object.keys(STEP_METRIC_SPECS), "GAME:SCORE_TRAINING_V1", "GAME:121_V2", "GAME:TUOD_V1", "GAME:AROUND_THE_CLOCK_V2"]));
});
it("scales per visit", () => {
  const [spec] = EXERCISE_MEASURES.HIT_COUNT;
  expect(measureValue(spec!, { hits: 10, darts: 30 })).toBe(1);
});
it("returns null for a zero denominator", () => {
  const [spec] = EXERCISE_MEASURES.SCORE_THRESHOLD;
  expect(measureValue(spec!, { beats: 0, visits: 0 })).toBeNull();
});
it("only Around the Clock groups by settings", () => {
  const grouped = Object.entries(EXERCISE_MEASURES)
    .filter(([, specs]) => specs.some((s) => s.settingsGroup !== null)).map(([k]) => k);
  expect(grouped).toEqual(["GAME:AROUND_THE_CLOCK_V2"]);
  expect(EXERCISE_MEASURES["GAME:AROUND_THE_CLOCK_V2"][0]!.settingsGroup!({ segment_rule: "OUTER_SINGLE" })).toBe("OUTER_SINGLE");
});
it("recognises kinds", () => {
  expect(isExerciseProgressKind("GAME:121_V2")).toBe(true);
  expect(isExerciseProgressKind("GAME:121_V1")).toBe(false);
});
```

- [ ] **Step 2:** Run `cd app && npx vitest run tests/modules/stats/exercise-progress/measures.module.test.ts` — FAIL (module missing).
- [ ] **Step 3:** Implement the types and `measures.module.ts` per the table. `measureValue` returns `null` when the numerator or denominator field is absent or the denominator is `0`.
- [ ] **Step 4:** Re-run — PASS.
- [ ] **Step 5:** Commit `feat(stats): exercise progress measure registry`.

---

### Task 2: Non-game readings

**Files:**
- Create: `app/src/modules/stats/exercise-progress/readings.module.ts`
- Test: `app/tests/modules/stats/exercise-progress/readings.module.test.ts`

**Interfaces:**
- Consumes: `stepMetrics(kind, state, facts)` (`step-metrics.module.ts`), `drawStartScore(config, attemptIndex)` (`random-checkout.engine.module.ts`), `resolveCheckoutAttempt` (`modules/game/checkout-bust.module.ts`).
- Produces: `exerciseReading(kind: DartExerciseKind, state: unknown, facts: EngineFacts, configuration: Record<string, unknown> | null): ExerciseReading`.

Reading = `stepMetrics(kind, state, facts)` plus:
- `SWITCHING:STANDARD`: `trebles` = darts in `facts.turns` with `hitZoneKey === "TREBLE"` and `hitTargetNumber === intendedTargetNumber`.
- `RANDOM_CHECKOUT`: `highestCheckout` = max start score over checked-out attempts; attempt *n* is the *n*-th turn in `facts.turns` order, its start `drawStartScore(configuration, n)` with the same index base the engine's own `rules` uses (read it; pin it in the test); checked out per `resolveCheckoutAttempt(start, sum of dart scores, last dart is a double or `INNER_BULL`).checkedOut`. Absent when no attempt checked out.

- [ ] **Step 1: Write the failing tests** — build states and facts with the helpers the existing `tests/modules/stats/step-metrics.module.test.ts` uses.
  - `exerciseReading("SWITCHING:STANDARD", …)` on 3 darts aimed T20 that hit T20, S20, T19 → `trebles: 1`, and `hits` unchanged from `stepMetrics` (2).
  - `exerciseReading("RANDOM_CHECKOUT", …)` with a seed whose first two draws are known (compute them in the test via `drawStartScore`), turn 1 checks out, turn 2 busts → `highestCheckout` equals the first draw.
  - `RANDOM_CHECKOUT` with no checkout → no `highestCheckout` key.
  - `HIT_COUNT` → exactly the `stepMetrics` keys.
- [ ] **Step 2:** Run the file — FAIL.
- [ ] **Step 3:** Implement `exerciseReading`.
- [ ] **Step 4:** Run — PASS.
- [ ] **Step 5:** Commit `feat(stats): exercise readings for dart exercises`.

---

### Task 3: Game readings

**Files:**
- Modify: `app/src/modules/stats/exercise-progress/readings.module.ts`
- Test: same test file as Task 2

**Interfaces:**
- Consumes: `ladderAttempts(session: SessionCheckoutVisits)` (`sections/ladder-progress.module.ts`), `aimedDarts(session: SessionSteps<unknown>)` (`derived-aims.module.ts`).
- Produces:
  - `heldTargets(attempts: readonly { target: number; success: boolean }[]): { heldTargetSum: number; heldAttempts: number; maxTarget?: number }`
  - `ladderReading(session: SessionCheckoutVisits): ExerciseReading` (= `heldTargets(ladderAttempts(session))`)
  - `aroundTheClockReading(session: SessionSteps<unknown>): ExerciseReading` (`hits` = aimed darts whose hit matches the aim, `darts` = aimed darts)
  - `scoreTrainingReading(points: number, darts: number): ExerciseReading`

`heldTargets`: attempts from the index of the first `success === false` (inclusive) to the end; if none failed, all attempts. `maxTarget` over all attempts; absent when there are none.

- [ ] **Step 1: Write the failing tests**

```ts
expect(heldTargets([{target:41,success:true},{target:51,success:false},{target:50,success:true}]))
  .toEqual({ heldTargetSum: 101, heldAttempts: 2, maxTarget: 51 });
expect(heldTargets([{target:41,success:true},{target:51,success:true}]))
  .toEqual({ heldTargetSum: 92, heldAttempts: 2, maxTarget: 51 });
expect(heldTargets([])).toEqual({ heldTargetSum: 0, heldAttempts: 0 });
```
Plus one `aroundTheClockReading` case built with the fixtures `tests/modules/stats/derived-aims.module.test.ts` uses: 3 darts at target 1, two hit → `{ hits: 2, darts: 3 }`.
- [ ] **Step 2:** Run — FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run — PASS.
- [ ] **Step 5:** Commit `feat(stats): exercise readings for routine game steps`.

---

### Task 4: Bucket fold and chunk merge

**Files:**
- Create: `app/src/modules/stats/sections/exercise-progress.module.ts`
- Test: `app/tests/modules/stats/sections/exercise-progress.module.test.ts`

**Interfaces:**
- Consumes: Task 1 registry; `isClosed` (`sections/series.module.ts`) as `step-result.module.ts` uses it.
- Produces:
  - `exerciseProgressBuckets(kind: ExerciseProgressKind, sessions: readonly ExerciseSessionReading[], ctx: { to: string; now: Date }): SeriesBucket<ExerciseProgressMetrics>[]`
  - `mergeExerciseProgress(a: ExerciseProgressMetrics, b: ExerciseProgressMetrics): ExerciseProgressMetrics`

Per bucket and per `(measureKey, settingsGroupKey)`: sum numerator and denominator over sessions where both fields are present; `sessions` counts those; `best` is the session with the best `measureValue` by direction, ties to the earlier `completedAt`; each record is the best present value by its merge, same tie rule. Bucket shape (start, end, closed, empty buckets) mirrors `stepResultBuckets`. Merge: sums add, `sessions` add, `best`/records pick by the same rule, `null` is the identity, entries matched by `(measureKey, settingsGroupKey)`.

- [ ] **Step 1: Write the failing tests**
  - Two `HIT_COUNT` sessions in one bucket (10/30 darts, 12/30 darts) → `numerator 22`, `denominator 60`, `best.value 1.2` with the second session's id.
  - A zero-dart session → counted nowhere, `best` stays from the others; a bucket with only that session → `best: null`, `sessions: 0`.
  - A tie on value → the earlier `completedAt` wins.
  - `HALVE_IT` `halvings-per-visit` (lower) → the smaller value is `best`.
  - `DOUBLES_SNAKES_LADDERS` session without `finishRounds` → no record candidate; with it → record `min`.
  - Around the Clock sessions with `segment_rule` OUTER_SINGLE and ANY → two `MeasureBucket`s.
  - `mergeExerciseProgress` of two halves equals the fold of the whole.
- [ ] **Step 2:** Run — FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run — PASS.
- [ ] **Step 5:** Commit `feat(stats): exercise-progress bucket fold`.

---

### Task 5: Repository reads

**Files:**
- Modify: `app/src/repositories/statistics.repository.ts`, `app/src/modules/stats/types.ts` (`SessionScope`)
- Test: `app/tests/repositories/statistics.repository.test.ts` (and the golden file if `statistics-sql-golden.test.ts` covers the touched queries)

**Interfaces:**
- Produces:
  - `SessionScope.rulesetVersionKey?: string` — applied wherever `variation` is applied today (`variationCondition` and its dart-facts sub-select twin), so `findX01FoldRows`, `findDartFoldRows`, `findReplayFoldRows`, the scope dart count and session-level reads all honour it.
  - `type ExerciseScope = { playerId: string; exerciseTypeKey: string; from: string; to: string }`
  - `findExerciseFoldRows(db, q: ExerciseScope & { bucket: Bucket; tz: string | undefined }): Promise<StepFoldBucketRow[]>` — `findStepFoldRows`' join and columns, conditions: player, `exercise_type_key = q.exerciseTypeKey`, `status_key = 'COMPLETED'`, `completed_at` in range; no routine or step key.
  - `findExerciseScopeDartCount(db, q: ExerciseScope): Promise<number>` (darts)
  - `findExerciseDataVersion(db, playerId: string, scope: { exerciseTypeKey: string } | { gameTypeKey: GameTypeKey; rulesetVersionKey: string }): Promise<{ count: number; maxCompletedAt: string | null }>` — COMPLETED sessions only (sessions).

- [ ] **Step 1: Write the failing tests** in the file's existing render-SQL style: `findExerciseFoldRows` SQL contains `exercise_type_key`, `status_key`, and no `routine_key`/`step_key`; a `SessionScope` with `rulesetVersionKey` renders `ruleset_version_key = $n` in `findReplayFoldRows` and `findDartFoldRows`; `findExerciseDataVersion` renders the COMPLETED filter for both scope shapes.
- [ ] **Step 2:** `npx vitest run tests/repositories` — FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run — PASS (update the golden snapshot only for the queries this task changed, and read the diff).
- [ ] **Step 5:** Commit `feat(stats): exercise progress repository reads`.

---

### Task 6: Service and route

**Files:**
- Modify: `app/src/services/statistics.service.ts`, `app/src/pages/api/statistics/types.ts`
- Create: `app/src/pages/api/statistics/exercises/[kind]/progress.ts`
- Test: `app/tests/services/statistics.service.exercise-progress.test.ts` (match the existing service test location/mocking for `getRoutineStepSection`), `app/tests/pages/api/statistics/exercises-progress.test.ts`

**Interfaces:**
- Consumes: Tasks 1–5; `getDartExerciseEngineFactory`, `sessionFactsOf`, `groupBySession` (as `step-result.module.ts`); `foldLoad`/`stepsLoad`-equivalent loads for game kinds; `encodeDataVersion`; `MAX_FOLD_DARTS`, `foldBoundMessage`, `validationFailed`.
- Produces:
  - `ExerciseProgressQuery` — `RoutineStatsQuery`'s fields, `.strict()`, same refinement.
  - `getExerciseProgress(playerId: string, kind: string, q: ExerciseProgressQueryData, now?: Date): Promise<ServiceResult<Series<ExerciseProgressMetrics> & { skippedSessions: number }>>` with `sectionId: "exercise-progress"`, `sectionVersion: 1`.
  - Route `GET /api/statistics/exercises/:kind/progress` via `statisticsRoute`, passing `decodeURIComponent(params.kind)`.

Flow: unknown kind → `VALIDATION_FAILED`. **Non-game kind:** type key = the part before `:`; dart count over `findExerciseScopeDartCount` > `MAX_FOLD_DARTS` → `VALIDATION_FAILED` with `foldBoundMessage`; rows from `findExerciseFoldRows`, grouped by session; keep sessions where `dartExerciseKindOf({ exerciseTypeKey, exerciseRulesetVersionKey })` equals `kind`; replay each through its factory (a `null` key, a missing factory or a throw → skipped) and `exerciseReading`. **Game kind:** `SessionScope` with the game type of the pinned version, `rulesetVersionKey` pinned, `context: "all"`, statuses `["COMPLETED"]`, the same dart bound as game server sections; 121/TUOD through the x01 fold load → `ladderReading`; Around the Clock through the dart fold load → `aroundTheClockReading`; Score Training through the session facts' `counted_score` and `dart_count` → `scoreTrainingReading` (sessions with `dart_count = 0` read as zero darts and supply no best). `dataVersion` = `encodeDataVersion(findExerciseDataVersion(...))`.

- [ ] **Step 1: Write the failing tests**
  - Service, mocked repository: an unknown kind → `{ ok: false, code: "VALIDATION_FAILED" }`; dart count 5_001 → `VALIDATION_FAILED`; a legacy `SWITCHING` row with `exerciseRulesetVersionKey: null` → `skippedSessions: 1`, no throw; a `SWITCHING_CHAIN_V1` row under kind `SWITCHING:STANDARD` → excluded (not skipped); `GAME:121_V2` passes `rulesetVersionKey: "121_V2"` to the fold load.
  - Route: `GET …/exercises/GAME%3A121_V2/progress?from=…&to=…&bucket=month` reaches the service with kind `GAME:121_V2`; an extra `context` param → 400 (strict).
- [ ] **Step 2:** Run both files — FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run — PASS; then `cd app && npm test` — all green.
- [ ] **Step 5:** Commit `feat(stats): exercise-progress endpoint`.

---

### Task 7: Docs, decision, gates, PR

**Files:**
- Modify: `docs/architecture/10-Statistics/01-Section-Catalog.md` (new §3.2 "Exercise progress": section row, the measure table from Task 1, scope and COMPLETED rule), `docs/architecture/10-Statistics/00-Overview.md` (§6 endpoint row; §12 rollout item 8; §4 note that `exercise-progress` is bounded like `step-result`), `docs/architecture/06-API/04-Endpoint-Contracts.md` (contract), `docs/architecture/00-File-Inventory.md` (`~tokens` for changed docs if `check-context-budget.sh` asks)
- Create: `decisions/<statistics domain>/pending-exercise-progress-statistics.md` from `decisions/TEMPLATE.md` (chosen option A; per-session-rate PB; ladder mean-target-held cut-off; Around the Clock `segment_rule` grouping; COMPLETED only)

- [ ] **Step 1:** Write the docs and the decision record (domain from `DECISIONS.md`'s routing table).
- [ ] **Step 2:** Run the `context-maintenance` skill, then the `run-all-gates` skill and `cd app && npm run validate:app`; every script exits 0 and the type gate reports 0 errors, 0 warnings, 0 hints.
- [ ] **Step 3:** `cd app && npm run format && npm run format:check` — clean; commit any diff.
- [ ] **Step 4:** Ask the owner whether to run the design sync (D524). Then finish with `finishing-a-dart-branch` (push, open the PR) and `subscribe_pr_activity` on it.
