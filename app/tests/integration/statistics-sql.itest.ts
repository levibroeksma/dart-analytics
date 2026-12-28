import { sql } from "drizzle-orm";
import { describe, expect, it, vi } from "vitest";
import type { GameTypeKey } from "@lib/types";
import { inRolledBackTx, type Db } from "./fixtures/itest-db";
import { FIXTURE_PLAYER, seedStatsWorld } from "./fixtures/stats-world";
import { CHECKOUT_170_SCRIPT, insertSession } from "./fixtures/stats-world-sql";

if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is required");

/** The rolled-back transaction every statistics call runs in; `null` outside one. */
let current: Db | null = null;

vi.mock("@db/client", () => ({
  getDb: () => {
    if (current === null) {
      throw new Error("getDb() called outside inRolledBackTx");
    }
    return current;
  },
}));

const {
  dartExerciseKindOf,
  sectionsForGame,
  sectionsForStep,
  sectionsForRoutine,
} = await import("@lib/stats/section-registry");
const { STEP_METRIC_SPECS } =
  await import("@modules/stats/step-metrics.module");
const stats = {
  ...(await import("@services/statistics/game-sections")),
  ...(await import("@services/statistics/game-sessions")),
  ...(await import("@services/statistics/overview")),
  ...(await import("@services/statistics/routine-steps")),
  ...(await import("@services/statistics/routines")),
  ...(await import("@services/statistics/skills")),
};

type Call = { label: string; player: string; run: () => Promise<unknown> };

/** Compile-time coverage: a new `GameTypeKey` fails `tsc` until it is listed here. */
const GAME_KEYS = {
  "501": true,
  TUOD: true,
  ONE_TWENTY_ONE: true,
  SCORE_TRAINING: true,
  SINGLES_TRAINING: true,
  DOUBLES_TRAINING: true,
  BOBS27: true,
  SHANGHAI: true,
  AROUND_THE_CLOCK: true,
  CRICKET: true,
  TACTICS: true,
  BASEBALL: true,
  KILLER: true,
  FIVES: true,
  ACE: true,
  BULL_500: true,
  GOTCHA: true,
  OVERS: true,
  KNOCKOUT: true,
  HIGH_AND_LOW: true,
  SHOOT_OUT: true,
  SCRAM: true,
  STEEPLECHASE: true,
  MULLIGAN: true,
  BINGO_DARTS: true,
  SHOVE_HAPENNY: true,
  NOUGHTS_AND_CROSSES: true,
  BOWLS_DARTS: true,
  LAWN_DARTS: true,
  SNOOKER_DARTS: true,
  BATTLESHIP_DARTS: true,
  NEIGHBOURS: true,
  TENNIS_DARTS: true,
  ACES: true,
  BLACKJACK_DARTS: true,
  POKER_DARTS: true,
  INDY_500: true,
  CASTLE: true,
  ENGLISH_CRICKET: true,
  HARE_AND_HOUNDS: true,
  FOOTBALL_DARTS: true,
  WARFARE: true,
  GOLD_HUNT: true,
  GOLF_DARTS: true,
  BOWLING_DARTS: true,
  DOLF: true,
  FOLLOW_THE_LEADER: true,
  MICKEY_MOUSE: true,
  PRISONER: true,
} satisfies Record<GameTypeKey, true>;
const GAMES = Object.keys(GAME_KEYS) as GameTypeKey[];

const RANGE = { from: "2020-01-01T00:00:00Z", to: "2030-01-01T00:00:00Z" };
const RANGES = [
  { ...RANGE, bucket: "none" as const },
  { ...RANGE, bucket: "month" as const, tz: "Europe/Amsterdam" },
];
const GAME_QUERY = { context: "all", inputMode: "VISUAL_BOARD" } as const;
const STATS_WORLD_501_START = 170;

function gameQuery(game: GameTypeKey) {
  return game === "501"
    ? { ...GAME_QUERY, variation: STATS_WORLD_501_START }
    : GAME_QUERY;
}
const ABSENT_PLAYER = "01990000-0000-7000-8000-00000000ffff";
const PLAYERS = [ABSENT_PLAYER, FIXTURE_PLAYER];

/**
 * Games whose sections go through the X01 visit fold, which drops an
 * undecodable config without any counter (spec F21). `sampleSize >= 1` on
 * the named section proves the fold saw the fixture session.
 */
const X01_GUARDS = [
  ["501", "leg-stats"],
  ["TUOD", "bust-rate"],
  ["ONE_TWENTY_ONE", "bust-rate"],
] as const;

/**
 * Runs `body` in a rolled-back transaction and publishes its handle to the
 * `@db/client` mock for the duration.
 */
function inStatsTx<T>(body: (db: Db) => Promise<T>): Promise<T> {
  return inRolledBackTx(body, (db) => {
    current = db;
  });
}

/**
 * The skip count a response carries: top-level `data.skippedSessions` (game
 * folds) plus every `buckets[i].metrics.skippedSessions` (routine
 * `step-result`). `null` when the response carries neither.
 */
function skippedSessionsOf(result: unknown): number | null {
  if (typeof result !== "object" || result === null) return null;
  const r = result as {
    ok?: boolean;
    data?: {
      skippedSessions?: unknown;
      buckets?: { metrics?: { skippedSessions?: unknown } }[];
    };
  };
  if (r.ok !== true || typeof r.data !== "object" || r.data === null) {
    return null;
  }
  const counts = [
    r.data.skippedSessions,
    ...(Array.isArray(r.data.buckets)
      ? r.data.buckets.map((bucket) => bucket.metrics?.skippedSessions)
      : []),
  ].filter((value): value is number => typeof value === "number");
  return counts.length === 0 ? null : counts.reduce((n, c) => n + c, 0);
}

/**
 * Sum of `buckets[].sampleSize`. Proves a fold decoded the config only for
 * the X01 game sections (guard 6): step sections count skipped sessions in
 * `sampleSize` too (`step-result.module.ts`), so do not extend `X01_GUARDS`
 * to them — guard 5 is their check.
 */
function totalSampleSize(result: unknown): number {
  const r = result as {
    ok?: boolean;
    data?: { buckets?: { sampleSize: number }[] };
  };
  if (r?.ok !== true || !Array.isArray(r.data?.buckets)) return 0;
  return r.data.buckets.reduce((n, bucket) => n + bucket.sampleSize, 0);
}

type Sweep = { failed: string[]; skipped: string[] };

/**
 * Runs `calls` one at a time, each behind a savepoint so a statement error
 * cannot abort the transaction for the calls after it. A throw is a
 * statement error (grouping, type resolution); `ok: false` is a handled
 * outcome. For the fixture player, any `ok` response reporting a non-zero
 * `skippedSessions` is a guard-5 violation.
 */
async function sweep(db: Db, calls: Call[]): Promise<Sweep> {
  const failed: string[] = [];
  const skipped: string[] = [];
  for (const call of calls) {
    await db.execute(sql`SAVEPOINT stat_call`);
    try {
      const result = await call.run();
      await db.execute(sql`RELEASE SAVEPOINT stat_call`);
      const count = skippedSessionsOf(result);
      if (call.player === FIXTURE_PLAYER && count !== null && count !== 0) {
        skipped.push(`${call.label}: skippedSessions=${count}`);
      }
    } catch (err) {
      // ROLLBACK TO keeps the savepoint alive; release it so a failed call
      // does not leave one nested savepoint per failure for the tx lifetime.
      await db.execute(sql`ROLLBACK TO SAVEPOINT stat_call`);
      await db.execute(sql`RELEASE SAVEPOINT stat_call`);
      failed.push(`${call.label}: ${(err as Error).message}`);
    }
  }
  return { failed, skipped };
}

function perRange(
  label: string,
  player: string,
  run: (range: (typeof RANGES)[number]) => Promise<unknown>,
): Call[] {
  return RANGES.map((range) => ({
    label: `${label}/${range.bucket}`,
    player,
    run: () => run(range),
  }));
}

/** The reads that span every game or routine of one player. */
function careerCalls(player: string): Call[] {
  return [
    {
      label: `overview ${player}`,
      player,
      run: () => stats.getStatisticsOverview(player),
    },
    {
      label: `doubles ${player}`,
      player,
      run: () => stats.getDoublesProgress(player),
    },
    {
      label: `switching ${player}`,
      player,
      run: () => stats.getSwitchingProgress(player),
    },
  ];
}

function gameCalls(player: string, game: GameTypeKey): Call[] {
  const sessions: Call = {
    label: `sessions ${game} ${player}`,
    player,
    run: () =>
      stats.listGameSessions(player, game, {
        ...RANGES[0],
        ...gameQuery(game),
        limit: 5,
      }),
  };
  const sections = sectionsForGame(game).flatMap((id) =>
    perRange(`${game}/${id} ${player}`, player, (range) =>
      stats.getGameSection(player, game, id, { ...range, ...gameQuery(game) }),
    ),
  );
  return [sessions, ...sections];
}

type StepDescriptor = Parameters<typeof sectionsForStep>[0] & {
  stepKey: string;
};

function stepCalls(player: string, key: string, step: StepDescriptor): Call[] {
  const label = `${key}/${step.stepKey}`;
  const sessions: Call = {
    label: `${label}/sessions`,
    player,
    run: () =>
      stats.listRoutineStepSessions(player, key, step.stepKey, {
        ...RANGE,
        limit: 5,
      }),
  };
  const sections = sectionsForStep(step).sections.flatMap((section) =>
    perRange(`${label}/${section.id}`, player, (range) =>
      stats.getRoutineStepSection(player, key, step.stepKey, section.id, range),
    ),
  );
  return [sessions, ...sections];
}

/**
 * A read the sweep's call list is built from. A throw or an `ok: false`
 * lands in `failed` instead of quietly shrinking the list; the savepoint
 * keeps a throw from aborting the transaction.
 */
async function preRead<T>(
  db: Db,
  failed: string[],
  label: string,
  run: () => Promise<{ ok: true; data: T } | { ok: false }>,
): Promise<T | null> {
  await db.execute(sql`SAVEPOINT stat_call`);
  try {
    const result = await run();
    await db.execute(sql`RELEASE SAVEPOINT stat_call`);
    if (result.ok) return result.data;
    failed.push(`${label}: ${JSON.stringify(result)}`);
  } catch (err) {
    await db.execute(sql`ROLLBACK TO SAVEPOINT stat_call`);
    await db.execute(sql`RELEASE SAVEPOINT stat_call`);
    failed.push(`${label}: ${(err as Error).message}`);
  }
  return null;
}

async function routineCalls(
  db: Db,
  failed: string[],
  player: string,
  key: string,
): Promise<Call[]> {
  const sections = sectionsForRoutine().flatMap((section) =>
    perRange(`${key}/${section.id}`, player, (range) =>
      stats.getRoutineSection(player, key, section.id, range),
    ),
  );
  const header = await preRead(db, failed, `header ${key}`, () =>
    stats.getRoutineHeader(player, key),
  );
  const steps = (header?.steps ?? []).flatMap((step) =>
    stepCalls(player, key, step),
  );
  return [...sections, ...steps];
}

async function routineKeys(
  db: Db,
  failed: string[],
  player: string,
): Promise<string[]> {
  const listed = await preRead(db, failed, `routines ${player}`, () =>
    stats.listTrainedRoutines(player),
  );
  return (listed?.items ?? []).map((item) => item.routineKey);
}

describe("statistics SQL executes against Postgres", () => {
  it("runs every game section, list and the overview against the stats world and an absent player", async () => {
    await inStatsTx(async (db) => {
      const world = await seedStatsWorld(db);

      expect(Object.keys(world.gameSessions).sort()).toEqual([...GAMES].sort());
      for (const game of GAMES) {
        expect(world.gameSessions[game], `${game} session id`).toMatch(
          /^01990000-0000-7000-8000-0000000a/,
        );
        const listed = await stats.listGameSessions(FIXTURE_PLAYER, game, {
          ...RANGES[0],
          ...gameQuery(game),
          limit: 5,
        });
        if (!listed.ok) {
          throw new Error(`${game} sessions: ${JSON.stringify(listed)}`);
        }
        expect(
          listed.data.items.length,
          `${game} is visible in v_stats_session_facts`,
        ).toBeGreaterThanOrEqual(1);
      }

      for (const [game, section] of X01_GUARDS) {
        const id = sectionsForGame(game).find(
          (candidate) => candidate === section,
        );
        if (id === undefined)
          throw new Error(`${game} does not offer ${section}`);
        const result = await stats.getGameSection(FIXTURE_PLAYER, game, id, {
          ...RANGES[0],
          ...gameQuery(game),
        });
        expect(
          totalSampleSize(result),
          `${game}/${section} sampleSize (X01 fold decoded the config)`,
        ).toBeGreaterThanOrEqual(1);
      }

      const calls: Call[] = PLAYERS.flatMap((player) => [
        ...careerCalls(player),
        ...GAMES.flatMap((game) => gameCalls(player, game)),
      ]);
      const result = await sweep(db, calls);
      expect(result.failed).toEqual([]);
      expect(result.skipped).toEqual([]);
    });
  });

  it("filters 501 by starting score against Postgres and lists the variations", async () => {
    await inStatsTx(async (db) => {
      await seedStatsWorld(db);

      const variations = await stats.listGameVariations(FIXTURE_PLAYER, "501");
      if (!variations.ok) {
        throw new Error(`variations: ${JSON.stringify(variations)}`);
      }
      const [preset, custom] = variations.data.variations;
      expect(preset).toEqual({ startingScore: 501, sessions: 0 });
      expect(custom?.startingScore).toBe(STATS_WORLD_501_START);
      expect(custom?.sessions).toBeGreaterThanOrEqual(1);
      expect(variations.data.variations).toHaveLength(2);

      const sessionsAt = async (variation: number | undefined) => {
        const listed = await stats.listGameSessions(FIXTURE_PLAYER, "501", {
          ...RANGES[0],
          ...GAME_QUERY,
          limit: 5,
          variation,
        });
        if (!listed.ok) throw new Error(JSON.stringify(listed));
        return listed.data.items.length;
      };
      expect(await sessionsAt(STATS_WORLD_501_START)).toBe(
        Math.min(custom?.sessions ?? 0, 5),
      );
      expect(await sessionsAt(undefined)).toBe(0);
      expect(await sessionsAt(301)).toBe(0);
    });
  });

  it("keeps 501 under other rules out of the figures and in the session list", async () => {
    await inStatsTx(async (db) => {
      await seedStatsWorld(db);
      const query = { ...RANGES[0], ...gameQuery("501") };
      const legStats = () =>
        stats.getGameSection(FIXTURE_PLAYER, "501", "leg-stats", query);
      const listed = async () => {
        const page = await stats.listGameSessions(FIXTURE_PLAYER, "501", {
          ...query,
          limit: 50,
        });
        if (!page.ok) throw new Error(JSON.stringify(page));
        return page.data.items.length;
      };
      const careerFigures = async () => {
        const { bestLegDarts, averageDartsPerLeg, oneFortyPlusCount } =
          await stats.getStatisticsOverview(FIXTURE_PLAYER);
        return { bestLegDarts, averageDartsPerLeg, oneFortyPlusCount };
      };
      const sampleBefore = totalSampleSize(await legStats());
      const listedBefore = await listed();
      const careerBefore = await careerFigures();

      const [activity] = await db.execute<{ activity_id: string }>(sql`
        SELECT activity_id FROM exercise_sessions
        WHERE activity_id IN (SELECT id FROM activities WHERE player_id = ${FIXTURE_PLAYER}::uuid)
        LIMIT 1`);
      await insertSession(db, {
        base: 0xaff00,
        activityId: activity!.activity_id,
        playerId: FIXTURE_PLAYER,
        exerciseTypeKey: "GAME",
        exerciseRulesetVersionKey: null,
        gameTypeKey: "501",
        rulesetVersionKey: "501_V3",
        captured: true,
        routineStepSequenceNumber: null,
        configuration: {
          starting_score: STATS_WORLD_501_START,
          check_in: "STRAIGHT_IN",
          check_out: "MASTER_OUT",
          max_darts_per_turn: 3,
          max_visit_score: 180,
          duration_type: "MATCH",
          duration_value: null,
          legs: { mode: "FIRST_TO", count: 1 },
          sets: null,
          win_by_two: null,
        },
        play: { stageTypeKey: "LEG", script: CHECKOUT_170_SCRIPT },
      });

      expect(await listed()).toBe(listedBefore + 1);
      expect(totalSampleSize(await legStats())).toBe(sampleBefore);
      expect(await careerFigures()).toEqual(careerBefore);
    });
  });

  it("runs every routine and step section for the stats world routine and an absent player", async () => {
    await inStatsTx(async (db) => {
      const world = await seedStatsWorld(db);

      expect(world.routine.stepKinds).toHaveLength(30);
      const listed = await stats.listTrainedRoutines(FIXTURE_PLAYER);
      if (!listed.ok) {
        throw new Error(`trained routines: ${JSON.stringify(listed)}`);
      }
      expect(listed.data.items.map((item) => item.routineKey)).toContain(
        world.routine.routineKey,
      );

      const header = await stats.getRoutineHeader(
        FIXTURE_PLAYER,
        world.routine.routineKey,
      );
      if (!header.ok) {
        throw new Error(`routine header: ${JSON.stringify(header)}`);
      }
      // A `STEP_METRIC_SPECS` key is a dart exercise *kind*, which since the
      // Switching merge is a composite (`SWITCHING:STANDARD`,
      // `SWITCHING:CHAIN`) resolved from the step's ruleset version key — not
      // the step's bare `exerciseTypeKey`. Resolve each step the way the app
      // does, so the coverage assertion keeps meaning "the fixture routine
      // exercises every kind".
      const kinds = header.data.steps.map((step) => dartExerciseKindOf(step));
      expect(
        header.data.steps.map((step) => sectionsForStep(step).kind),
      ).toContain("game");
      for (const kind of Object.keys(STEP_METRIC_SPECS)) {
        expect(kinds, `routine has a ${kind} step`).toContain(kind);
      }
      expect(header.data.steps.map((step) => step.exerciseTypeKey)).toContain(
        "WARM_UP",
      );

      const planFailed: string[] = [];
      const calls: Call[] = [];
      for (const player of PLAYERS) {
        for (const key of await routineKeys(db, planFailed, player)) {
          calls.push(...(await routineCalls(db, planFailed, player, key)));
        }
      }
      const result = await sweep(db, calls);
      expect([...planFailed, ...result.failed]).toEqual([]);
      expect(result.skipped).toEqual([]);
    });
  });

  it("isolates statement errors behind savepoints and refuses getDb() outside the transaction", async () => {
    const result = await inStatsTx(async (db) =>
      sweep(db, [
        {
          label: "bad",
          player: ABSENT_PLAYER,
          run: () => db.execute(sql`SELECT no_such_column FROM players`),
        },
        {
          label: "good",
          player: ABSENT_PLAYER,
          run: () => db.execute(sql`SELECT 1`),
        },
      ]),
    );
    expect(result.failed).toHaveLength(1);
    expect(result.failed[0]).toMatch(/^bad: /);
    expect(result.skipped).toEqual([]);

    await expect(stats.getStatisticsOverview(ABSENT_PLAYER)).rejects.toThrow(
      /outside inRolledBackTx/,
    );
  });
});
