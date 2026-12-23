import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderingDb, onlyStatement } from "./render-sql";

function fakeSelect(rows: unknown[]) {
  const chain = {
    from: vi.fn().mockReturnThis(),
    innerJoin: vi.fn().mockReturnThis(),
    leftJoin: vi.fn().mockReturnThis(),
    where: vi.fn().mockReturnThis(),
    groupBy: vi.fn().mockReturnThis(),
    limit: vi.fn().mockResolvedValue(rows),
    then: (resolve: (v: unknown[]) => void) => resolve(rows), // supports `await db.select(...).from(...)` without .limit()
  };
  return chain;
}

describe("findGameTypeAndRuleset", () => {
  it("returns the joined row when found", async () => {
    const row = { gameTypeId: "gt-1", rulesetVersionId: "rv-1" };
    const db = { select: vi.fn(() => fakeSelect([row])) } as any;
    const { findGameTypeAndRuleset } =
      await import("@repositories/session.repository");
    const result = await findGameTypeAndRuleset(
      db,
      "SCORE_TRAINING",
      "SCORE_TRAINING_V1",
    );
    expect(result).toEqual(row);
  });

  it("returns undefined when no row matches", async () => {
    const db = { select: vi.fn(() => fakeSelect([])) } as any;
    const { findGameTypeAndRuleset } =
      await import("@repositories/session.repository");
    const result = await findGameTypeAndRuleset(db, "UNKNOWN", "UNKNOWN_V1");
    expect(result).toBeUndefined();
  });
});

describe("findExerciseTypeId", () => {
  it("returns the id for a matching implementation key", async () => {
    const db = { select: vi.fn(() => fakeSelect([{ id: "et1" }])) } as any;
    const { findExerciseTypeId } =
      await import("@repositories/session.repository");
    const result = await findExerciseTypeId(db, "GAME");
    expect(result).toBe("et1");
  });

  it("returns undefined when no row matches", async () => {
    const db = { select: vi.fn(() => fakeSelect([])) } as any;
    const { findExerciseTypeId } =
      await import("@repositories/session.repository");
    const result = await findExerciseTypeId(db, "UNKNOWN");
    expect(result).toBeUndefined();
  });
});

describe("findStageTypeIdMap", () => {
  it("builds a key-to-id map", async () => {
    const db = {
      select: vi.fn(() => fakeSelect([{ id: 5, key: "EXERCISE_BLOCK" }])),
    } as any;
    const { findStageTypeIdMap } =
      await import("@repositories/session.repository");
    const map = await findStageTypeIdMap(db);
    expect(map.get("EXERCISE_BLOCK")).toBe(5);
  });
});

describe("findSessionRow", () => {
  it("joins ruleset_versions, capture_modes and input_modes to expose their keys", async () => {
    const row = {
      id: "s1",
      playerId: "p1",
      statusId: 1,
      rulesetVersionKey: "SCORE_TRAINING_V1",
      captureModeKey: "RECREATIONAL",
      inputModeKey: "QUICK_SCORE",
    };
    const db = { select: vi.fn(() => fakeSelect([row])) } as any;
    const { findSessionRow } = await import("@repositories/session.repository");
    const result = await findSessionRow(db, "s1");
    expect(result).toEqual(row);
  });

  it("left-joins so a non-GAME exercise session (no ruleset/capture/input mode) is still found", async () => {
    const row = {
      id: "s1",
      playerId: "p1",
      statusId: 1,
      rulesetVersionKey: null,
      captureModeKey: null,
      inputModeKey: null,
    };
    const db = { select: vi.fn(() => fakeSelect([row])) } as any;
    const { findSessionRow } = await import("@repositories/session.repository");
    const result = await findSessionRow(db, "s1");
    expect(result).toEqual(row);
  });
});

describe("countTurnsForSession", () => {
  it("groups turn counts by participant id", async () => {
    const db = {
      select: vi.fn(() =>
        fakeSelect([
          { participantId: "p1", count: 2 },
          { participantId: "p2", count: 1 },
        ]),
      ),
    } as any;
    const { countTurnsForSession } =
      await import("@repositories/session.repository");
    const result = await countTurnsForSession(db, "s1");
    expect(result).toEqual({ p1: 2, p2: 1 });
  });

  it("returns an empty map when no rows exist", async () => {
    const db = { select: vi.fn(() => fakeSelect([])) } as any;
    const { countTurnsForSession } =
      await import("@repositories/session.repository");
    const result = await countTurnsForSession(db, "s1");
    expect(result).toEqual({});
  });
});

describe("findIdempotencyRecord", () => {
  it("returns the stored record when present", async () => {
    const record = {
      normalizedPayloadHash: "abc",
      result: { created: { stages: 1, turns: 1, darts: 0 } },
    };
    const db = { select: vi.fn(() => fakeSelect([record])) } as any;
    const { findIdempotencyRecord } =
      await import("@repositories/session.repository");
    const result = await findIdempotencyRecord(db, "s1", "key-1");
    expect(result).toEqual(record);
  });
});

const insertedValuesByTable = new Map<unknown, unknown>();

vi.mock("@db/client", () => ({
  withTransaction: vi.fn(async (fn: (tx: unknown) => unknown) => {
    // Every table's `.insert(...).values(...)` just needs to resolve — this
    // proves insertSessionRecords runs inside withTransaction and returns the
    // right shape. Values are also recorded per table so a specific insert's
    // row content can be asserted (see the exercise_sessions row test below).
    const tx = {
      insert: (table: unknown) => ({
        values: (values: unknown) => {
          insertedValuesByTable.set(table, values);
          return Promise.resolve();
        },
      }),
    };
    return fn(tx);
  }),
}));

describe("insertSessionRecords", () => {
  beforeEach(() => {
    insertedValuesByTable.clear();
  });

  it("resolves with the generated sessionId", async () => {
    const { insertSessionRecords } =
      await import("@repositories/session.repository");
    const result = await insertSessionRecords({
      activityId: "a1",
      sessionId: "s1",
      configurationId: "c1",
      participants: [
        {
          id: "pt1",
          participantTypeId: 1,
          playerId: "p1",
          displayName: "Levi",
        },
      ],
      playerId: "p1",
      gameTypeId: "gt1",
      rulesetVersionId: "rv1",
      captureModeId: 1,
      inputModeId: 1,
      activeStatusId: 1,
      exerciseTypeId: "et1",
      configuration: {
        duration_type: "ROUNDS",
        duration_value: 10,
        max_darts_per_turn: 3,
      },
    });
    expect(result).toEqual({ sessionId: "s1" });
  });

  it("writes exerciseTypeId onto the exercise_sessions row (required NOT NULL since migration 0031)", async () => {
    const { insertSessionRecords } =
      await import("@repositories/session.repository");
    const { exerciseSessions } = await import("@db/schema");
    await insertSessionRecords({
      activityId: "a1",
      sessionId: "s1",
      configurationId: "c1",
      participants: [
        {
          id: "pt1",
          participantTypeId: 1,
          playerId: "p1",
          displayName: "Levi",
        },
      ],
      playerId: "p1",
      gameTypeId: "gt1",
      rulesetVersionId: "rv1",
      captureModeId: 1,
      inputModeId: 1,
      activeStatusId: 1,
      exerciseTypeId: "et1",
      configuration: {
        duration_type: "ROUNDS",
        duration_value: 10,
        max_darts_per_turn: 3,
      },
    });
    const row = insertedValuesByTable.get(exerciseSessions) as {
      exerciseTypeId?: string;
    };
    expect(row.exerciseTypeId).toBe("et1");
  });
});

describe("insertActivityRecord", () => {
  beforeEach(() => {
    insertedValuesByTable.clear();
  });

  it("inserts one activities row with the given id", async () => {
    const { insertActivityRecord } =
      await import("@repositories/session.repository");
    const { activities } = await import("@db/schema");
    const { withTransaction } = await import("@db/client");
    await withTransaction((tx) =>
      insertActivityRecord(tx as any, {
        activityId: "act-1",
        playerId: "p1",
        activeStatusId: 1,
      }),
    );
    const row = insertedValuesByTable.get(activities) as { id?: string };
    expect(row.id).toBe("act-1");
  });
});

describe("insertExerciseSessionRecord", () => {
  beforeEach(() => {
    insertedValuesByTable.clear();
  });

  it("does not touch the activities table", async () => {
    const { insertExerciseSessionRecord } =
      await import("@repositories/session.repository");
    const { activities } = await import("@db/schema");
    const { withTransaction } = await import("@db/client");
    await withTransaction((tx) =>
      insertExerciseSessionRecord(tx as any, {
        activityId: "act-1",
        sessionId: "s1",
        configurationId: "c1",
        participants: [
          {
            id: "pt1",
            participantTypeId: 1,
            playerId: "p1",
            displayName: "Levi",
          },
        ],
        playerId: "p1",
        activeStatusId: 1,
        exerciseTypeId: "et-warmup",
        exerciseRulesetVersionId: "erv-1",
        routineStepSequenceNumber: 1,
        configuration: { phases: [] },
      }),
    );
    expect(insertedValuesByTable.has(activities)).toBe(false);
  });

  it("writes routineStepSequenceNumber and exerciseRulesetVersionId onto the row", async () => {
    const { insertExerciseSessionRecord } =
      await import("@repositories/session.repository");
    const { exerciseSessions } = await import("@db/schema");
    const { withTransaction } = await import("@db/client");
    await withTransaction((tx) =>
      insertExerciseSessionRecord(tx as any, {
        activityId: "act-1",
        sessionId: "s1",
        configurationId: "c1",
        participants: [
          {
            id: "pt1",
            participantTypeId: 1,
            playerId: "p1",
            displayName: "Levi",
          },
        ],
        playerId: "p1",
        activeStatusId: 1,
        exerciseTypeId: "et-warmup",
        exerciseRulesetVersionId: "erv-1",
        routineStepSequenceNumber: 2,
        configuration: { phases: [] },
      }),
    );
    const row = insertedValuesByTable.get(exerciseSessions) as {
      routineStepSequenceNumber?: number;
      exerciseRulesetVersionId?: string;
      gameTypeId?: string | null;
    };
    expect(row.routineStepSequenceNumber).toBe(2);
    expect(row.exerciseRulesetVersionId).toBe("erv-1");
    expect(row.gameTypeId).toBeNull();
  });
});

describe("findExerciseRulesetVersionId", () => {
  it("returns the id for a matching implementation key", async () => {
    const db = { select: vi.fn(() => fakeSelect([{ id: "erv1" }])) } as any;
    const { findExerciseRulesetVersionId } =
      await import("@repositories/session.repository");
    const result = await findExerciseRulesetVersionId(db, "WARM_UP_V1");
    expect(result).toBe("erv1");
  });

  it("returns undefined when no row matches", async () => {
    const db = { select: vi.fn(() => fakeSelect([])) } as any;
    const { findExerciseRulesetVersionId } =
      await import("@repositories/session.repository");
    const result = await findExerciseRulesetVersionId(db, "UNKNOWN");
    expect(result).toBeUndefined();
  });
});

describe("insertBatchRecords", () => {
  it("resolves with the created counts", async () => {
    const { insertBatchRecords } =
      await import("@repositories/session.repository");
    const result = await insertBatchRecords({
      sessionId: "s1",
      idempotencyRecordId: "idem-row-1",
      idempotencyKey: "idem-1",
      normalizedPayloadHash: "hash-1",
      stages: [
        {
          id: "stage-1",
          parentStageId: null,
          stageTypeId: 5,
          sequenceNumber: 1,
        },
      ],
      turns: [
        {
          id: "turn-1",
          stageId: "stage-1",
          participantId: "p1",
          sequenceNumber: 1,
          totalScore: 45,
          kept: false,
          completedAt: null,
          darts: [],
        },
      ],
    });
    expect(result).toEqual({ stages: 1, turns: 1, darts: 0 });
  });

  it("passes kept through into the turns insert", async () => {
    const { turns } = await import("@db/schema");
    const { insertBatchRecords } =
      await import("@repositories/session.repository");
    insertedValuesByTable.clear();
    await insertBatchRecords({
      sessionId: "s1",
      idempotencyRecordId: "idem-row-k",
      idempotencyKey: "idem-k",
      normalizedPayloadHash: "hash-k",
      stages: [
        {
          id: "stage-1",
          parentStageId: null,
          stageTypeId: 5,
          sequenceNumber: 1,
        },
      ],
      turns: [
        {
          id: "turn-1",
          stageId: "stage-1",
          participantId: "p1",
          sequenceNumber: 1,
          totalScore: 0,
          kept: true,
          completedAt: null,
          darts: [],
        },
      ],
    });
    const rows = insertedValuesByTable.get(turns) as { kept: boolean }[];
    expect(rows[0].kept).toBe(true);
  });

  it("resolves with zero counts for an empty batch", async () => {
    const { insertBatchRecords } =
      await import("@repositories/session.repository");
    const result = await insertBatchRecords({
      sessionId: "s1",
      idempotencyRecordId: "idem-row-2",
      idempotencyKey: "idem-2",
      normalizedPayloadHash: "hash-2",
      stages: [],
      turns: [],
    });
    expect(result).toEqual({ stages: 0, turns: 0, darts: 0 });
  });

  it("carries the dart location pair into the darts insert as numeric strings", async () => {
    const { darts: dartsTable } = await import("@db/schema");
    const { withTransaction } = await import("@db/client");
    const insertCalls: { table: unknown; rows: unknown[] }[] = [];
    vi.mocked(withTransaction).mockImplementationOnce((async (
      fn: (tx: unknown) => unknown,
    ) => {
      const tx = {
        insert: (table: unknown) => ({
          values: (rows: unknown[]) => {
            insertCalls.push({ table, rows });
            return Promise.resolve();
          },
        }),
      };
      return fn(tx);
    }) as any);

    const { insertBatchRecords } =
      await import("@repositories/session.repository");
    await insertBatchRecords({
      sessionId: "s1",
      idempotencyRecordId: "idem-row-3",
      idempotencyKey: "idem-3",
      normalizedPayloadHash: "hash-3",
      stages: [],
      turns: [
        {
          id: "turn-1",
          stageId: "stage-1",
          participantId: "p1",
          sequenceNumber: 1,
          totalScore: 60,
          kept: false,
          completedAt: null,
          darts: [
            {
              id: "dart-1",
              dartNumber: 1,
              intendedTargetNumber: null,
              intendedZoneId: null,
              hitTargetNumber: 20,
              hitZoneId: 9,
              score: 60,
              locationX: 0,
              locationY: -102,
            },
          ],
        },
      ],
    });

    const dartsCall = insertCalls.find((call) => call.table === dartsTable);
    expect(dartsCall?.rows[0]).toMatchObject({
      locationX: "0",
      locationY: "-102",
      declaredResultId: null,
    });
  });

  it("preserves fractional coordinates as precise strings", async () => {
    const { darts: dartsTable } = await import("@db/schema");
    const { withTransaction } = await import("@db/client");
    const insertCalls: { table: unknown; rows: unknown[] }[] = [];
    vi.mocked(withTransaction).mockImplementationOnce((async (
      fn: (tx: unknown) => unknown,
    ) => {
      const tx = {
        insert: (table: unknown) => ({
          values: (rows: unknown[]) => {
            insertCalls.push({ table, rows });
            return Promise.resolve();
          },
        }),
      };
      return fn(tx);
    }) as any);

    const { insertBatchRecords } =
      await import("@repositories/session.repository");
    await insertBatchRecords({
      sessionId: "s2",
      idempotencyRecordId: "idem-row-4",
      idempotencyKey: "idem-4",
      normalizedPayloadHash: "hash-4",
      stages: [],
      turns: [
        {
          id: "turn-2",
          stageId: "stage-2",
          participantId: "p2",
          sequenceNumber: 1,
          totalScore: 50,
          kept: false,
          completedAt: null,
          darts: [
            {
              id: "dart-2",
              dartNumber: 1,
              intendedTargetNumber: null,
              intendedZoneId: null,
              hitTargetNumber: 18,
              hitZoneId: 5,
              score: 50,
              locationX: -166.5,
              locationY: 45.25,
            },
          ],
        },
      ],
    });

    const dartsCall = insertCalls.find((call) => call.table === dartsTable);
    expect(dartsCall?.rows[0]).toMatchObject({
      locationX: "-166.5",
      locationY: "45.25",
    });
  });

  it("converts null coordinates to database null, not the string 'null'", async () => {
    const { darts: dartsTable } = await import("@db/schema");
    const { withTransaction } = await import("@db/client");
    const insertCalls: { table: unknown; rows: unknown[] }[] = [];
    vi.mocked(withTransaction).mockImplementationOnce((async (
      fn: (tx: unknown) => unknown,
    ) => {
      const tx = {
        insert: (table: unknown) => ({
          values: (rows: unknown[]) => {
            insertCalls.push({ table, rows });
            return Promise.resolve();
          },
        }),
      };
      return fn(tx);
    }) as any);

    const { insertBatchRecords } =
      await import("@repositories/session.repository");
    await insertBatchRecords({
      sessionId: "s3",
      idempotencyRecordId: "idem-row-5",
      idempotencyKey: "idem-5",
      normalizedPayloadHash: "hash-5",
      stages: [],
      turns: [
        {
          id: "turn-3",
          stageId: "stage-3",
          participantId: "p3",
          sequenceNumber: 1,
          totalScore: 0,
          kept: false,
          completedAt: null,
          darts: [
            {
              id: "dart-3",
              dartNumber: 1,
              intendedTargetNumber: null,
              intendedZoneId: null,
              hitTargetNumber: null,
              hitZoneId: 1,
              score: 0,
              locationX: null,
              locationY: null,
            },
          ],
        },
      ],
    });

    const dartsCall = insertCalls.find((call) => call.table === dartsTable);
    expect(dartsCall?.rows[0]).toMatchObject({
      locationX: null,
      locationY: null,
    });
  });
});

describe("findActiveSessionForGameType", () => {
  it("returns the active session summary when one exists", async () => {
    const row = { sessionId: "s1", startedAt: "2026-07-22T10:00:00.000Z" };
    const db = { select: vi.fn(() => fakeSelect([row])) } as any;
    const { findActiveSessionForGameType } =
      await import("@repositories/session.repository");
    const result = await findActiveSessionForGameType(db, "p1", "gt1");
    expect(result).toEqual(row);
  });

  it("returns undefined when no active session exists", async () => {
    const db = { select: vi.fn(() => fakeSelect([])) } as any;
    const { findActiveSessionForGameType } =
      await import("@repositories/session.repository");
    expect(await findActiveSessionForGameType(db, "p1", "gt1")).toBeUndefined();
  });
});

describe("updateSessionStatusRecord", () => {
  it("issues a single update against the plain HTTP db client", async () => {
    const whereMock = vi.fn().mockResolvedValue(undefined);
    const setMock = vi.fn(() => ({ where: whereMock }));
    const db = { update: vi.fn(() => ({ set: setMock })) } as any;
    const { updateSessionStatusRecord } =
      await import("@repositories/session.repository");
    await updateSessionStatusRecord(db, "s1", 2, "2026-07-16T00:00:00.000Z");
    expect(setMock).toHaveBeenCalledWith({
      statusId: 2,
      completedAt: "2026-07-16T00:00:00.000Z",
    });
  });
});

describe("findActiveSessions projection", () => {
  it("selects DTO columns and never player_id", async () => {
    const selectMock = vi.fn(() => fakeSelect([{ sessionId: "s1" }]));
    const db = { select: selectMock } as any;
    const { findActiveSessions } =
      await import("@repositories/session.repository");
    await findActiveSessions(db, "p1");
    const projection = (selectMock.mock.calls as unknown[][])[0]![0] as Record<
      string,
      unknown
    >;
    expect(projection).not.toHaveProperty("playerId");
    expect(Object.keys(projection).sort()).toEqual(
      [
        "captureModeKey",
        "configuration",
        "gameTypeKey",
        "gameTypeName",
        "inputModeKey",
        "isRoutineStep",
        "rulesetVersionKey",
        "sessionId",
        "startedAt",
      ].sort(),
    );
  });

  it("reads the view alone: no join, filtered by player", async () => {
    const { db, statements } = renderingDb();
    const { findActiveSessions } =
      await import("@repositories/session.repository");
    await findActiveSessions(db, "p1");
    const rendered = onlyStatement(statements);
    expect(rendered).not.toContain("join");
    expect(rendered).not.toContain("exercise_sessions");
    expect(rendered).not.toContain("exercise_configurations");
    expect(rendered).toContain('"is_routine_step"');
    expect(rendered).toContain('"configuration"');
    expect(rendered).toContain('from "v_active_sessions"');
    expect(rendered).toContain('where "v_active_sessions"."player_id" = $1');
  });

  it("returns a strict boolean isRoutineStep and a record-or-null configuration", async () => {
    const rows = [
      { sessionId: "s1", isRoutineStep: true, configuration: { a: 1 } },
      { sessionId: "s2", isRoutineStep: false, configuration: null },
    ];
    const db = { select: vi.fn(() => fakeSelect(rows)) } as any;
    const { findActiveSessions } =
      await import("@repositories/session.repository");
    const result = await findActiveSessions(db, "p1");
    expect(result.map((r) => r.isRoutineStep)).toEqual([true, false]);
    expect(result.map((r) => r.configuration)).toEqual([{ a: 1 }, null]);
  });
});

describe("findConfigurationPresets projection", () => {
  it("selects DTO columns and never player_id", async () => {
    const selectMock = vi.fn(() =>
      fakeSelect([{ configurationTemplateId: "c1" }]),
    );
    const db = { select: selectMock } as any;
    const { findConfigurationPresets } =
      await import("@repositories/session.repository");
    await findConfigurationPresets(db, "SCORE_TRAINING", "p1");
    const projection = (selectMock.mock.calls as unknown[][])[0]![0] as Record<
      string,
      unknown
    >;
    expect(projection).not.toHaveProperty("playerId");
    expect(Object.keys(projection).sort()).toEqual(
      [
        "configuration",
        "configurationTemplateId",
        "description",
        "gameTypeKey",
        "isSystemTemplate",
        "name",
      ].sort(),
    );
  });
});

/**
 * Rendered-statement coverage for the write paths and the single-active reads.
 * The mocked builders above assert which columns a predicate mentions, never
 * what drizzle emits, so a statement Postgres rejects still passes them
 * (issue #397). `renderingDb` runs the real builder and captures the SQL.
 */
describe("session.repository rendered SQL", () => {
  it("renders the activity insert", async () => {
    const { db, statements } = renderingDb();
    const { insertActivityRecord } =
      await import("@repositories/session.repository");
    await insertActivityRecord(db, {
      activityId: "a1",
      playerId: "p1",
      activeStatusId: 1,
    });
    expect(onlyStatement(statements)).toBe(
      'insert into "activities" ("id", "player_id", "status_id", "started_at", "completed_at", "created_at") values ($1, $2, $3, $4, default, $5)',
    );
  });

  it("renders the session, configuration and participant inserts", async () => {
    const { db, statements } = renderingDb();
    const { insertExerciseSessionRecord } =
      await import("@repositories/session.repository");
    await insertExerciseSessionRecord(db, {
      sessionId: "s1",
      activityId: "a1",
      playerId: "p1",
      configurationId: "c1",
      configuration: {},
      activeStatusId: 1,
      exerciseTypeId: "et1",
      participants: [
        {
          id: "pt1",
          participantTypeId: 1,
          playerId: "p1",
          displayName: "Levi",
        },
      ],
    } as never);
    expect(statements).toHaveLength(3);
    expect(statements[0].sql).toContain('insert into "exercise_sessions"');
    expect(statements[1].sql).toContain(
      'insert into "exercise_configurations"',
    );
    expect(statements[2].sql).toContain('insert into "participants"');
  });

  it("renders the session status update scoped to one session", async () => {
    const { db, statements } = renderingDb();
    const { updateSessionStatusRecord } =
      await import("@repositories/session.repository");
    await updateSessionStatusRecord(db, "s1", 2, "2026-01-01T00:00:00.000Z");
    expect(onlyStatement(statements)).toBe(
      'update "exercise_sessions" set "status_id" = $1, "completed_at" = $2 where "exercise_sessions"."id" = $3',
    );
  });

  it("renders the game-type single-active lookup as an open-session predicate", async () => {
    const { db, statements } = renderingDb();
    const { findActiveSessionForGameType } =
      await import("@repositories/session.repository");
    await findActiveSessionForGameType(db, "p1", "gt1");
    expect(onlyStatement(statements)).toBe(
      'select "id", "started_at" from "exercise_sessions" where ("exercise_sessions"."player_id" = $1 and "exercise_sessions"."game_type_id" = $2 and "exercise_sessions"."completed_at" is null) limit $3',
    );
  });

  it("renders the exercise-type single-active lookup with the null game-type guard", async () => {
    const { db, statements } = renderingDb();
    const { findActiveSessionForExerciseType } =
      await import("@repositories/session.repository");
    await findActiveSessionForExerciseType(db, "p1", "et1");
    expect(onlyStatement(statements)).toBe(
      'select "id", "started_at" from "exercise_sessions" where ("exercise_sessions"."player_id" = $1 and "exercise_sessions"."exercise_type_id" = $2 and "exercise_sessions"."game_type_id" is null and "exercise_sessions"."completed_at" is null) limit $3',
    );
  });

  it("binds player, then the type key, then the single-row limit for both single-active lookups", async () => {
    const { findActiveSessionForGameType, findActiveSessionForExerciseType } =
      await import("@repositories/session.repository");
    const game = renderingDb();
    await findActiveSessionForGameType(game.db, "p1", "gt1");
    expect(game.statements[0].params).toEqual(["p1", "gt1", 1]);
    const exercise = renderingDb();
    await findActiveSessionForExerciseType(exercise.db, "p1", "et1");
    expect(exercise.statements[0].params).toEqual(["p1", "et1", 1]);
  });
});
