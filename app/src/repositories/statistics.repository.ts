import {
  and,
  asc,
  count,
  desc,
  eq,
  gt,
  gte,
  inArray,
  isNotNull,
  lt,
  lte,
  max,
  or,
  sql,
} from "drizzle-orm";
import type { Column, SQL } from "drizzle-orm";
import {
  exerciseConfigurations,
  vGameReplay,
  vReplayStages,
  vPlayerLegFacts,
  vPlayerVisitFacts,
  vSessionOverview,
  vStatsDartFacts,
  vStatsRoutineRunFacts,
  vStatsRoutineStepFacts,
  vStatsSessionFacts,
  vX01CheckoutDarts,
} from "@db/schema";
import { SCORING_STATISTICS_VARIANTS } from "@lib/game/rulesets/score-training-variants";
import { nonNull } from "./row-helpers";
import type { getDb } from "@db/client";
import type {
  Bucket,
  ContextFilter,
  ExerciseRulesetVersionKey,
  GameTypeKey,
} from "@lib/types";
import type {
  DartFoldRow,
  DartScope,
  DartDeclarationKey,
  DartZoneKey,
  DoubleCountRow,
  DoubleDartRow,
  DoubleOutcome,
  SwitchingDartRow,
  SwitchingExerciseKey,
  HeatmapCellRow,
  HomeScope,
  HitNumberCellRow,
  AimLanding,
  IntentCellRow,
  IntentMomentRow,
  MissReference,
  MissSectorRow,
  PlayerLegFactRow,
  PlayerSessionSummaryRow,
  PlayerVisitFactRow,
  ReplayParticipantRow,
  ReplayRow,
  ReplaySessionRow,
  ReplayStageRow,
  RoutineCheckoutSessions,
  RoutineHeaderRow,
  RoutineRunBucketRow,
  RoutineScope,
  RoutineStepDescriptorRow,
  RoutineStepScope,
  SessionScope,
  StatsBucketRow,
  StatsSessionRow,
  StepBucketRow,
  StepFoldBucketRow,
  StepFoldSession,
  StagedReplayRow,
  ReplayFoldRow,
  StepScope,
  StepSessionRow,
  TrainedRoutineRow,
  VisitScoringRow,
  X01CheckoutDartRow,
  X01FoldRow,
} from "@modules/types";

type Db = ReturnType<typeof getDb>;

/** Reads career session summaries through `v_session_overview`. */
export async function findSessionSummaries(
  db: Db,
  playerId: string,
): Promise<PlayerSessionSummaryRow[]> {
  const rows = await db
    .select({
      gameTypeKey: vSessionOverview.gameTypeKey,
      statusKey: vSessionOverview.statusKey,
      startedAt: vSessionOverview.startedAt,
      durationSeconds: vSessionOverview.durationSeconds,
    })
    .from(vSessionOverview)
    .where(eq(vSessionOverview.playerId, playerId));

  return rows.map((row) => ({
    gameTypeKey: row.gameTypeKey,
    statusKey: nonNull(row.statusKey, "status_key"),
    startedAt: nonNull(row.startedAt, "started_at"),
    durationSeconds: nonNull(row.durationSeconds, "duration_seconds"),
  }));
}

/** Reads every completed turn through `v_player_visit_facts`. */
export async function findVisitFacts(
  db: Db,
  playerId: string,
): Promise<PlayerVisitFactRow[]> {
  const rows = await db
    .select({
      sessionId: vPlayerVisitFacts.sessionId,
      gameTypeKey: vPlayerVisitFacts.gameTypeKey,
      stageId: vPlayerVisitFacts.stageId,
      stageTypeKey: vPlayerVisitFacts.stageTypeKey,
      turnSequence: vPlayerVisitFacts.turnSequence,
      totalScore: vPlayerVisitFacts.totalScore,
      dartCount: vPlayerVisitFacts.dartCount,
      configuredMaxDartsPerTurn: vPlayerVisitFacts.configuredMaxDartsPerTurn,
      configuration: exerciseConfigurations.configuration,
    })
    .from(vPlayerVisitFacts)
    .leftJoin(
      exerciseConfigurations,
      eq(exerciseConfigurations.exerciseSessionId, vPlayerVisitFacts.sessionId),
    )
    .where(eq(vPlayerVisitFacts.playerId, playerId));

  return rows.map((row) => ({
    sessionId: nonNull(row.sessionId, "session_id"),
    gameTypeKey: row.gameTypeKey,
    stageId: nonNull(row.stageId, "stage_id"),
    stageTypeKey: nonNull(row.stageTypeKey, "stage_type_key"),
    turnSequence: nonNull(row.turnSequence, "turn_sequence"),
    totalScore: nonNull(row.totalScore, "total_score"),
    dartCount: nonNull(row.dartCount, "dart_count"),
    configuredMaxDartsPerTurn: row.configuredMaxDartsPerTurn,
    configuration: row.configuration as Record<string, unknown> | null,
  }));
}

/**
 * Reads complete-capture legs through `v_player_leg_facts`, 501 legs under
 * standard rules only.
 * `total_darts_in_leg` is a Postgres NUMERIC (SUM of a bigint COUNT), which
 * arrives as a string through Drizzle/node-postgres -- parsed to a number here.
 */
export async function findLegFacts(
  db: Db,
  playerId: string,
): Promise<PlayerLegFactRow[]> {
  const rows = await db
    .select({
      sessionId: vPlayerLegFacts.sessionId,
      gameTypeKey: vPlayerLegFacts.gameTypeKey,
      stageId: vPlayerLegFacts.stageId,
      totalDartsInLeg: vPlayerLegFacts.totalDartsInLeg,
    })
    .from(vPlayerLegFacts)
    .leftJoin(
      exerciseConfigurations,
      eq(exerciseConfigurations.exerciseSessionId, vPlayerLegFacts.sessionId),
    )
    .where(
      and(
        eq(vPlayerLegFacts.playerId, playerId),
        standardRulesPin(
          vPlayerLegFacts.gameTypeKey,
          exerciseConfigurations.configuration,
        ),
      ),
    );

  return rows.map((row) => ({
    sessionId: nonNull(row.sessionId, "session_id"),
    gameTypeKey: row.gameTypeKey,
    stageId: nonNull(row.stageId, "stage_id"),
    totalDartsInLeg: Number(nonNull(row.totalDartsInLeg, "total_darts_in_leg")),
  }));
}

const X01_FOLD_COLUMNS = {
  sessionId: vX01CheckoutDarts.sessionId,
  gameTypeKey: vX01CheckoutDarts.gameTypeKey,
  rulesetVersionKey: vX01CheckoutDarts.rulesetVersionKey,
  configuration: vX01CheckoutDarts.configuration,
  stageId: vX01CheckoutDarts.stageId,
  stageSequence: vX01CheckoutDarts.stageSequence,
  stageTypeKey: vX01CheckoutDarts.stageTypeKey,
  parentStageId: vX01CheckoutDarts.parentStageId,
  turnId: vX01CheckoutDarts.turnId,
  turnSequence: vX01CheckoutDarts.turnSequence,
  turnTotalScore: vX01CheckoutDarts.turnTotalScore,
  turnCompletedAt: vX01CheckoutDarts.turnCompletedAt,
  participantId: vX01CheckoutDarts.participantId,
  dartNumber: vX01CheckoutDarts.dartNumber,
  hitTargetNumber: vX01CheckoutDarts.hitTargetNumber,
  hitZoneKey: vX01CheckoutDarts.hitZoneKey,
  score: vX01CheckoutDarts.score,
  locationX: vX01CheckoutDarts.locationX,
  locationY: vX01CheckoutDarts.locationY,
};

/**
 * `location_x`/`location_y` are `NUMERIC(6, 2)` and arrive as strings through
 * node-postgres, so the X01 fold rows parse them here.
 */
function landingOf(value: string | number | null): number | null {
  return value === null ? null : Number(value);
}

/** The player's `v_x01_checkout_darts` rows under standard rules that also meet `narrowing`, in fold order. */
async function selectX01CheckoutDarts(
  db: Db,
  playerId: string,
  narrowing?: SQL,
): Promise<X01CheckoutDartRow[]> {
  const rows = await db
    .select(X01_FOLD_COLUMNS)
    .from(vX01CheckoutDarts)
    .where(
      and(
        eq(vX01CheckoutDarts.playerId, playerId),
        standardRulesPin(
          vX01CheckoutDarts.gameTypeKey,
          vX01CheckoutDarts.configuration,
        ),
        narrowing,
      ),
    )
    .orderBy(
      vX01CheckoutDarts.sessionId,
      vX01CheckoutDarts.stageSequence,
      vX01CheckoutDarts.turnSequence,
      vX01CheckoutDarts.dartNumber,
    );

  return rows.map((row) => ({
    sessionId: nonNull(row.sessionId, "session_id"),
    gameTypeKey: nonNull(row.gameTypeKey, "game_type_key"),
    rulesetVersionKey: nonNull(row.rulesetVersionKey, "ruleset_version_key"),
    configuration: row.configuration as X01CheckoutDartRow["configuration"],
    stageId: nonNull(row.stageId, "stage_id"),
    stageSequence: nonNull(row.stageSequence, "stage_sequence"),
    stageTypeKey: nonNull(row.stageTypeKey, "stage_type_key"),
    parentStageId: row.parentStageId,
    turnId: nonNull(row.turnId, "turn_id"),
    turnSequence: nonNull(row.turnSequence, "turn_sequence"),
    turnTotalScore: nonNull(row.turnTotalScore, "turn_total_score"),
    turnCompletedAt: row.turnCompletedAt,
    participantId: nonNull(row.participantId, "participant_id"),
    dartNumber: nonNull(row.dartNumber, "dart_number"),
    hitTargetNumber: row.hitTargetNumber,
    hitZoneKey: row.hitZoneKey as X01CheckoutDartRow["hitZoneKey"],
    score: nonNull(row.score, "score"),
    locationX: landingOf(row.locationX),
    locationY: landingOf(row.locationY),
  }));
}

/**
 * Reads every X01 checkout dart the player owns through
 * `v_x01_checkout_darts`, 501 darts under standard rules only, ordered so a
 * session's rows arrive in stage, turn and dart order -- the order
 * `checkoutVisitsFromRows` folds them in.
 */
export async function findX01CheckoutDarts(
  db: Db,
  playerId: string,
): Promise<X01CheckoutDartRow[]> {
  return selectX01CheckoutDarts(db, playerId);
}

/** `findX01CheckoutDarts` for the named sessions only; no ids, no query. */
export async function findX01RowsOfSessions(
  db: Db,
  playerId: string,
  sessionIds: readonly string[],
): Promise<X01CheckoutDartRow[]> {
  if (sessionIds.length === 0) return [];
  return selectX01CheckoutDarts(
    db,
    playerId,
    inArray(vX01CheckoutDarts.sessionId, [...sessionIds]),
  );
}

const BUCKET_UNIT: Readonly<Record<Exclude<Bucket, "none">, string>> = {
  day: "day",
  week: "week",
  month: "month",
  year: "year",
};

/**
 * `db.execute()`'s raw-row shape differs by driver: neon-http (production)
 * returns `{ rows }`, while the pg-proxy driver the test suite renders SQL
 * through (`render-sql.ts`) resolves to the row array itself. Both are
 * normalized here rather than assuming either shape.
 */
function executedRows<T>(result: unknown): T[] {
  if (Array.isArray(result)) return result as T[];
  return (result as { rows: T[] }).rows;
}

function contextCondition(context: ContextFilter) {
  return context === "all"
    ? undefined
    : eq(vStatsSessionFacts.contextKey, context.toUpperCase());
}

const TZ_NAME = /^[A-Za-z0-9_+\-/:]+$/;

const ISO_UTC_FORMAT = sql.raw(`'YYYY-MM-DD"T"HH24:MI:SS.MS"Z"'`);

/**
 * A `timestamptz` expression as UTC ISO text (`2026-01-01T00:00:00.000Z`),
 * the form the request contract's `z.iso.datetime()` accepts back as a
 * `from`; the driver's own `timestamptz` text (`2026-01-01 00:00:00+00`) does
 * not parse there.
 */
function isoUtcText(timestamp: SQL) {
  return sql<string>`to_char((${timestamp}) AT TIME ZONE 'UTC', ${ISO_UTC_FORMAT})`;
}

/**
 * The shared bucket-start/bucket-end expression pair (`00-Overview.md` §5):
 * a whitelisted `date_trunc(unit, … AT TIME ZONE tz)` pair applied to
 * whichever view's `completedAt` column the caller passes.
 *
 * `tz` renders as a literal, not a bind parameter: Postgres cannot match a
 * SELECT expression to its GROUP BY twin when each carries its own `$n`, even
 * with equal values (42803). A `tz` outside the IANA name alphabet throws
 * rather than reaching the literal.
 */
function bucketExprs(
  completedAt: Column,
  unit: Exclude<Bucket, "none">,
  tz: string,
) {
  if (!TZ_NAME.test(tz)) throw new Error(`invalid tz: ${JSON.stringify(tz)}`);
  const unitLiteral = sql.raw(`'${BUCKET_UNIT[unit]}'`);
  const intervalLiteral = sql.raw(`interval '1 ${BUCKET_UNIT[unit]}'`);
  const tzLiteral = sql.raw(`'${tz}'`);
  return {
    bucketStartExpr: isoUtcText(
      sql`(date_trunc(${unitLiteral}, ${completedAt} AT TIME ZONE ${tzLiteral}) AT TIME ZONE ${tzLiteral})`,
    ),
    bucketEndExpr: isoUtcText(
      sql`((date_trunc(${unitLiteral}, ${completedAt} AT TIME ZONE ${tzLiteral}) + ${intervalLiteral}) AT TIME ZONE ${tzLiteral})`,
    ),
  };
}

/**
 * A reader's bucket bounds and their GROUP BY terms. `bucket = none` binds
 * `from`/`to` as the bounds and groups by nothing; any other bucket requires
 * `tz` and takes the `bucketExprs` pair, grouped by that same pair.
 */
function bucketWindow(
  completedAt: Column,
  q: { from: string; to: string; bucket: Bucket; tz: string | undefined },
): {
  columns: { bucketStart: SQL<string>; bucketEnd: SQL<string> };
  groupBy: SQL[];
} {
  if (q.bucket === "none") {
    return {
      columns: {
        bucketStart: sql<string>`${q.from}::timestamptz`,
        bucketEnd: sql<string>`${q.to}::timestamptz`,
      },
      groupBy: [],
    };
  }
  const tz = nonNull(q.tz ?? null, "tz");
  const { bucketStartExpr, bucketEndExpr } = bucketExprs(
    completedAt,
    q.bucket,
    tz,
  );
  return {
    columns: { bucketStart: bucketStartExpr, bucketEnd: bucketEndExpr },
    groupBy: [bucketStartExpr, bucketEndExpr],
  };
}

/**
 * A GAME routine step's session_id sub-select (D372 decision 5):
 * `dartScopeWhere`/`sessionScopeWhere` add this only when the caller's scope
 * carries a `routineStep`, so a game page's reader, which leaves the
 * optional field unset, reads the whole game scope.
 */
function routineStepCondition(
  sessionIdColumn: Column,
  playerId: string,
  scope: RoutineStepScope,
) {
  return sql`${sessionIdColumn} IN (SELECT ${vStatsRoutineStepFacts.sessionId} FROM ${vStatsRoutineStepFacts} WHERE ${vStatsRoutineStepFacts.playerId} = ${playerId} AND ${vStatsRoutineStepFacts.routineKey} = ${scope.routineKey} AND ${vStatsRoutineStepFacts.stepKey} = ${scope.stepKey})`;
}

/** The starting score of a session's configuration snapshot; a missing snapshot or key counts as 501. */
function variationExpr() {
  return sql`coalesce((${vStatsSessionFacts.configuration} ->> 'starting_score')::int, 501)`;
}

function variationCondition(variation: number | undefined) {
  return variation === undefined
    ? undefined
    : sql`${variationExpr()} = ${variation}`;
}

/** Dart facts carry no snapshot, so a snapshot condition filters through a session_id sub-select. */
function dartSessionCondition(playerId: string, condition: SQL) {
  return sql`${vStatsDartFacts.sessionId} IN (SELECT ${vStatsSessionFacts.sessionId} FROM ${vStatsSessionFacts} WHERE ${vStatsSessionFacts.playerId} = ${playerId} AND ${condition})`;
}

/**
 * Whether a configuration snapshot plays 501 as its figures mean it: straight
 * in, double out, no clock. A snapshot without the rule keys (`501_V1`,
 * `501_V2`) counts as standard.
 */
function standardRulesExpr(configuration: Column) {
  return sql`(coalesce(${configuration} ->> 'check_in', 'STRAIGHT_IN') = 'STRAIGHT_IN' AND coalesce(${configuration} ->> 'check_out', 'DOUBLE_OUT') = 'DOUBLE_OUT' AND coalesce(${configuration} ->> 'duration_type', 'MATCH') = 'MATCH')`;
}

/** The standard-rules filter over a mixed-game reader: other game types pass. */
function standardRulesPin(gameTypeKey: Column, configuration: Column) {
  return sql`(${gameTypeKey} <> '501' OR ${standardRulesExpr(configuration)})`;
}

/** The standard-rules filter a single-game session aggregate adds; games other than 501 have none. */
function standardRulesCondition(gameTypeKey: GameTypeKey) {
  return gameTypeKey === "501"
    ? standardRulesExpr(vStatsSessionFacts.configuration)
    : undefined;
}

function dartStandardRulesCondition(
  playerId: string,
  gameTypeKey: GameTypeKey,
) {
  return gameTypeKey === "501"
    ? dartSessionCondition(
        playerId,
        standardRulesExpr(vStatsSessionFacts.configuration),
      )
    : undefined;
}

function dartVariationCondition(
  playerId: string,
  variation: number | undefined,
) {
  const condition = variationCondition(variation);
  return condition === undefined
    ? undefined
    : dartSessionCondition(playerId, condition);
}

/**
 * Score Training sessions whose variant plays plain scoring visits; a
 * snapshot without a variant is a V1 session and counts.
 */
function scoringVariantExpr() {
  const variants = sql.join(
    SCORING_STATISTICS_VARIANTS.map((variant) => sql`${variant}`),
    sql`, `,
  );
  return sql`coalesce(${vStatsSessionFacts.configuration} ->> 'variant', 'STANDARD') IN (${variants})`;
}

function scoringVariantCondition(gameTypeKey: GameTypeKey) {
  return gameTypeKey === "SCORE_TRAINING" ? scoringVariantExpr() : undefined;
}

function dartScoringVariantCondition(
  playerId: string,
  gameTypeKey: GameTypeKey,
) {
  return gameTypeKey === "SCORE_TRAINING"
    ? dartSessionCondition(playerId, scoringVariantExpr())
    : undefined;
}

/**
 * Home counts only real 501 games and plain-scoring Score Training: a
 * `501`-game session must start from 501 under standard rules; other game
 * types pass.
 */
function homePinCondition() {
  return sql`(${vStatsSessionFacts.gameTypeKey} <> '501' OR (${variationExpr()} = 501 AND ${standardRulesExpr(vStatsSessionFacts.configuration)})) AND (${vStatsSessionFacts.gameTypeKey} <> 'SCORE_TRAINING' OR ${scoringVariantExpr()})`;
}

function homeDartPinCondition(playerId: string) {
  return sql`(${vStatsDartFacts.gameTypeKey} <> '501' OR (${dartVariationCondition(playerId, 501)} AND ${dartStandardRulesCondition(playerId, "501")})) AND (${vStatsDartFacts.gameTypeKey} <> 'SCORE_TRAINING' OR ${dartSessionCondition(playerId, scoringVariantExpr())})`;
}

/** The shared filter every dart-level reader applies to `v_stats_dart_facts`. */
function dartScopeWhere(scope: DartScope) {
  const conditions = [
    eq(vStatsDartFacts.playerId, scope.playerId),
    eq(vStatsDartFacts.gameTypeKey, scope.gameTypeKey),
    gte(vStatsDartFacts.completedAt, scope.from),
    lt(vStatsDartFacts.completedAt, scope.to),
    inArray(vStatsDartFacts.statusKey, scope.statuses),
    scope.context === "all"
      ? undefined
      : eq(vStatsDartFacts.contextKey, scope.context.toUpperCase()),
    scope.routineStep === undefined
      ? undefined
      : routineStepCondition(
          vStatsDartFacts.sessionId,
          scope.playerId,
          scope.routineStep,
        ),
    dartVariationCondition(scope.playerId, scope.variation),
    dartStandardRulesCondition(scope.playerId, scope.gameTypeKey),
    dartScoringVariantCondition(scope.playerId, scope.gameTypeKey),
  ].filter((condition) => condition !== undefined);
  return and(...conditions);
}

/**
 * The shared filter every fold/scoring reader applies to
 * `v_stats_session_facts`: player, game type and status in range, restricted
 * to `input_mode_key = 'VISUAL_BOARD'` .
 */
function sessionScopeWhere(scope: SessionScope) {
  const conditions = [
    eq(vStatsSessionFacts.playerId, scope.playerId),
    eq(vStatsSessionFacts.gameTypeKey, scope.gameTypeKey),
    gte(vStatsSessionFacts.completedAt, scope.from),
    lt(vStatsSessionFacts.completedAt, scope.to),
    inArray(vStatsSessionFacts.statusKey, scope.statuses),
    eq(vStatsSessionFacts.inputModeKey, "VISUAL_BOARD"),
    contextCondition(scope.context),
    scope.routineStep === undefined
      ? undefined
      : routineStepCondition(
          vStatsSessionFacts.sessionId,
          scope.playerId,
          scope.routineStep,
        ),
    variationCondition(scope.variation),
    standardRulesCondition(scope.gameTypeKey),
    scoringVariantCondition(scope.gameTypeKey),
  ].filter((condition) => condition !== undefined);
  return and(...conditions);
}

/**
 * The `dart_count` sum over `v_stats_session_facts` for a scope (phase-3
 * decision 1): the fold bound `MAX_FOLD_DARTS` gates against this before a
 * server section reads `findX01FoldRows`.
 */
export async function findScopeDartCount(
  db: Db,
  scope: SessionScope,
): Promise<number> {
  const [row] = await db
    .select({
      dartCount: sql<string>`coalesce(sum(${vStatsSessionFacts.dartCount}), 0)::integer`,
    })
    .from(vStatsSessionFacts)
    .where(sessionScopeWhere(scope));

  return Number(nonNull(row?.dartCount ?? null, "dart_count"));
}

/**
 * Reads every `v_x01_checkout_darts` dart the scope covers, inner-joined to
 * `v_stats_session_facts` under `sessionScopeWhere`, each row carrying the
 * bucket its session's `completed_at` falls in. Ordered exactly as
 * `findX01CheckoutDarts` pins (session, stage, turn, dart), the order every
 * checkout-visit fold requires.
 */
export async function findX01FoldRows(
  db: Db,
  q: SessionScope & { bucket: Bucket; tz: string | undefined },
): Promise<X01FoldRow[]> {
  const whereClause = sessionScopeWhere(q);
  const order = [
    vX01CheckoutDarts.sessionId,
    vX01CheckoutDarts.stageSequence,
    vX01CheckoutDarts.turnSequence,
    vX01CheckoutDarts.dartNumber,
  ] as const;
  const window = bucketWindow(vStatsSessionFacts.completedAt, q);

  const rows = await db
    .select({
      ...X01_FOLD_COLUMNS,
      ...window.columns,
    })
    .from(vX01CheckoutDarts)
    .innerJoin(
      vStatsSessionFacts,
      eq(vX01CheckoutDarts.sessionId, vStatsSessionFacts.sessionId),
    )
    .where(whereClause)
    .orderBy(...order);
  return rows.map((row) => ({
    ...row,
    locationX: landingOf(row.locationX),
    locationY: landingOf(row.locationY),
  })) as X01FoldRow[];
}

const DART_FOLD_COLUMNS = {
  sessionId: vStatsDartFacts.sessionId,
  gameTypeKey: vStatsDartFacts.gameTypeKey,
  rulesetVersionKey: vStatsDartFacts.rulesetVersionKey,
  configuration: vStatsSessionFacts.configuration,
  sessionDartCount: vStatsSessionFacts.dartCount,
  turnSequence: vStatsDartFacts.turnSequence,
  dartNumber: vStatsDartFacts.dartNumber,
  hitTargetNumber: vStatsDartFacts.hitTargetNumber,
  hitZoneKey: vStatsDartFacts.hitZoneKey,
  intendedTargetNumber: vStatsDartFacts.intendedTargetNumber,
  intendedZoneKey: vStatsDartFacts.intendedZoneKey,
  locationX: vStatsDartFacts.locationX,
  locationY: vStatsDartFacts.locationY,
};

/**
 * `location_x`/`location_y` are `NUMERIC(6, 2)` and arrive as strings through
 * node-postgres; every other selected column is an integer or text column
 * that arrives already typed, so only these two need parsing.
 */
function mapDartFoldRow(row: {
  sessionId: string | null;
  gameTypeKey: string | null;
  rulesetVersionKey: string | null;
  configuration: unknown;
  sessionDartCount: number | null;
  bucketStart: string | null;
  bucketEnd: string | null;
  turnSequence: number | null;
  dartNumber: number | null;
  hitTargetNumber: number | null;
  hitZoneKey: string | null;
  intendedTargetNumber: number | null;
  intendedZoneKey: string | null;
  locationX: string | number | null;
  locationY: string | number | null;
}): DartFoldRow {
  return {
    sessionId: nonNull(row.sessionId, "session_id"),
    gameTypeKey: nonNull(row.gameTypeKey, "game_type_key") as GameTypeKey,
    rulesetVersionKey: nonNull(row.rulesetVersionKey, "ruleset_version_key"),
    configuration: row.configuration as Record<string, unknown> | null,
    sessionDartCount: nonNull(row.sessionDartCount, "dart_count"),
    bucketStart: nonNull(row.bucketStart, "bucket_start"),
    bucketEnd: nonNull(row.bucketEnd, "bucket_end"),
    turnSequence: nonNull(row.turnSequence, "turn_sequence"),
    dartNumber: nonNull(row.dartNumber, "dart_number"),
    hitTargetNumber: row.hitTargetNumber,
    hitZoneKey: row.hitZoneKey as X01CheckoutDartRow["hitZoneKey"],
    intendedTargetNumber: row.intendedTargetNumber,
    intendedZoneKey: row.intendedZoneKey as DartZoneKey | null,
    locationX: row.locationX === null ? null : Number(row.locationX),
    locationY: row.locationY === null ? null : Number(row.locationY),
  };
}

/**
 * Reads every `v_stats_dart_facts` dart the scope covers, inner-joined to
 * `v_stats_session_facts` under `sessionScopeWhere`, each row carrying its
 * session's dart count and the bucket its `completed_at` falls in.
 * `sessionSteps` (`derived-aims.module.ts`) groups the result by
 * session and folds each one through its own engine reducer. Ordered by
 * session, then `(turn_sequence, dart_number)` -- the order every fold
 * replays a session's darts in.
 */
export async function findDartFoldRows(
  db: Db,
  q: SessionScope & { bucket: Bucket; tz: string | undefined },
): Promise<DartFoldRow[]> {
  const whereClause = sessionScopeWhere(q);
  const order = [
    vStatsDartFacts.sessionId,
    vStatsDartFacts.turnSequence,
    vStatsDartFacts.dartNumber,
  ] as const;
  const window = bucketWindow(vStatsSessionFacts.completedAt, q);

  const rows = await db
    .select({
      ...DART_FOLD_COLUMNS,
      ...window.columns,
    })
    .from(vStatsDartFacts)
    .innerJoin(
      vStatsSessionFacts,
      eq(vStatsDartFacts.sessionId, vStatsSessionFacts.sessionId),
    )
    .where(whereClause)
    .orderBy(...order);
  return rows.map(mapDartFoldRow);
}

function mapVisitScoringRow(row: {
  bucketStart: string | null;
  bucketEnd: string | null;
  points: unknown;
  darts: unknown;
  firstNinePoints: unknown;
  firstNineDarts: unknown;
  ton: unknown;
  tonForty: unknown;
  oneEighty: unknown;
}): VisitScoringRow {
  return {
    bucketStart: nonNull(row.bucketStart, "bucket_start"),
    bucketEnd: nonNull(row.bucketEnd, "bucket_end"),
    points: Number(nonNull(row.points as string | null, "points")),
    darts: Number(nonNull(row.darts as string | null, "darts")),
    firstNinePoints: Number(
      nonNull(row.firstNinePoints as string | null, "first_nine_points"),
    ),
    firstNineDarts: Number(
      nonNull(row.firstNineDarts as string | null, "first_nine_darts"),
    ),
    ton: Number(nonNull(row.ton as string | null, "ton")),
    tonForty: Number(nonNull(row.tonForty as string | null, "ton_forty")),
    oneEighty: Number(nonNull(row.oneEighty as string | null, "one_eighty")),
  };
}

type VisitScoringQuery = {
  from: string;
  to: string;
  bucket: Bucket;
  tz: string | undefined;
  bands: readonly [number, number, number];
};

async function selectVisitScoring(
  db: Db,
  whereClause: SQL | undefined,
  q: VisitScoringQuery,
): Promise<VisitScoringRow[]> {
  const scoped = db
    .select({
      completedAt: vStatsSessionFacts.completedAt,
      totalScore: vPlayerVisitFacts.totalScore,
      dartCount: vPlayerVisitFacts.dartCount,
      stageTypeKey: vPlayerVisitFacts.stageTypeKey,
      visitRank:
        sql<number>`row_number() over (partition by ${vPlayerVisitFacts.stageId} order by ${vPlayerVisitFacts.turnSequence})`.as(
          "visit_rank",
        ),
    })
    .from(vPlayerVisitFacts)
    .innerJoin(
      vStatsSessionFacts,
      eq(vPlayerVisitFacts.sessionId, vStatsSessionFacts.sessionId),
    )
    .where(whereClause)
    .as("scoped_visits");
  const firstNineClause = sql`${scoped.stageTypeKey} in ('LEG', 'EXERCISE_BLOCK') and ${scoped.visitRank} <= 3`;
  const pointsExpr = sql<string>`coalesce(sum(${scoped.totalScore}), 0)`;
  const dartsExpr = sql<string>`coalesce(sum(${scoped.dartCount}), 0)`;
  const firstNinePointsExpr = sql<string>`coalesce(sum(${scoped.totalScore}) filter (where ${firstNineClause}), 0)`;
  const firstNineDartsExpr = sql<string>`coalesce(sum(${scoped.dartCount}) filter (where ${firstNineClause}), 0)`;
  const tonExpr = sql<string>`count(*) filter (where ${scoped.totalScore} >= ${q.bands[0]} and ${scoped.totalScore} < ${q.bands[1]})`;
  const tonFortyExpr = sql<string>`count(*) filter (where ${scoped.totalScore} >= ${q.bands[1]} and ${scoped.totalScore} < ${q.bands[2]})`;
  const oneEightyExpr = sql<string>`count(*) filter (where ${scoped.totalScore} >= ${q.bands[2]})`;
  const sums = {
    points: pointsExpr,
    darts: dartsExpr,
    firstNinePoints: firstNinePointsExpr,
    firstNineDarts: firstNineDartsExpr,
    ton: tonExpr,
    tonForty: tonFortyExpr,
    oneEighty: oneEightyExpr,
  };
  const window = bucketWindow(scoped.completedAt, q);

  const rows = await db
    .select({
      ...window.columns,
      ...sums,
    })
    .from(scoped)
    .groupBy(...window.groupBy);
  return rows.map(mapVisitScoringRow);
}

/**
 * Additive turn-score sums for `scoring-trend` over `v_player_visit_facts`
 * joined to `v_stats_session_facts` under `sessionScopeWhere` (phase-3
 * decision 10). `bands` are the three `SCORE_BANDS` edges, bound as
 * parameters so no band edge ever reaches SQL as a literal. First-nine sums
 * take the owner's first three visits of each LEG or EXERCISE_BLOCK stage,
 * ranked by turn_sequence.
 */
export async function findVisitScoring(
  db: Db,
  q: SessionScope & {
    bucket: Bucket;
    tz: string | undefined;
    bands: readonly [number, number, number];
  },
): Promise<VisitScoringRow[]> {
  return selectVisitScoring(db, sessionScopeWhere(q), q);
}

function mapHitNumberCellRow(row: {
  bucketStart: string | null;
  bucketEnd: string | null;
  hitNumber: string | null;
  darts: unknown;
  trebles: unknown;
}): HitNumberCellRow {
  return {
    bucketStart: nonNull(row.bucketStart, "bucket_start"),
    bucketEnd: nonNull(row.bucketEnd, "bucket_end"),
    hitNumber: nonNull(row.hitNumber, "hit_number"),
    darts: Number(nonNull(row.darts as string | null, "darts")),
    trebles: Number(nonNull(row.trebles as string | null, "trebles")),
  };
}

/**
 * Per-hit-number dart and treble counts over `v_stats_dart_facts` under
 * phase-2's `dartScopeWhere` — feeds `treble-rate` (phase-3 decision 11).
 * `hitNumber` is `hit_target_number` as text, or `'MISS'`.
 */
export async function findHitNumberCells(
  db: Db,
  q: DartScope & { bucket: Bucket; tz: string | undefined },
): Promise<HitNumberCellRow[]> {
  const whereClause = dartScopeWhere(q);
  const hitNumberExpr = sql<string>`coalesce(${vStatsDartFacts.hitTargetNumber}::text, 'MISS')`;
  const trebleExpr = sql<string>`count(*) filter (where ${vStatsDartFacts.hitZoneKey} = 'TREBLE')`;

  const window = bucketWindow(vStatsDartFacts.completedAt, q);

  const rows = await db
    .select({
      ...window.columns,
      hitNumber: hitNumberExpr,
      darts: count(),
      trebles: trebleExpr,
    })
    .from(vStatsDartFacts)
    .where(whereClause)
    .groupBy(...window.groupBy, hitNumberExpr);
  return rows.map(mapHitNumberCellRow);
}

function mapIntentCellRow(row: {
  bucketStart: string | null;
  bucketEnd: string | null;
  intendedTargetNumber: number | null;
  intendedZoneKey: string | null;
  hitTargetNumber: number | null;
  hitZoneKey: string | null;
  darts: unknown;
}): IntentCellRow {
  return {
    bucketStart: nonNull(row.bucketStart, "bucket_start"),
    bucketEnd: nonNull(row.bucketEnd, "bucket_end"),
    intendedTargetNumber: nonNull(
      row.intendedTargetNumber,
      "intended_target_number",
    ),
    intendedZoneKey: nonNull(row.intendedZoneKey, "intended_zone_key"),
    hitTargetNumber: row.hitTargetNumber,
    hitZoneKey: nonNull(row.hitZoneKey, "hit_zone_key"),
    darts: Number(nonNull(row.darts as string | null, "darts")),
  };
}

/**
 * Intended×hit pair counts over `v_stats_dart_facts`, filtered to darts with
 * a stored number-and-zone intent (zone-only intents have no number to
 * compare against) — feeds `target-accuracy`, `confusion` and `loose-darts`
 * (phase-2 decision 2).
 */
export async function findIntentCells(
  db: Db,
  q: DartScope & { bucket: Bucket; tz: string | undefined },
): Promise<IntentCellRow[]> {
  const window = bucketWindow(vStatsDartFacts.completedAt, q);

  const rows = await db
    .select({
      ...window.columns,
      intendedTargetNumber: vStatsDartFacts.intendedTargetNumber,
      intendedZoneKey: vStatsDartFacts.intendedZoneKey,
      hitTargetNumber: vStatsDartFacts.hitTargetNumber,
      hitZoneKey: vStatsDartFacts.hitZoneKey,
      darts: count(),
    })
    .from(vStatsDartFacts)
    .where(intentDartWhere(q))
    .groupBy(
      ...window.groupBy,
      vStatsDartFacts.intendedTargetNumber,
      vStatsDartFacts.intendedZoneKey,
      vStatsDartFacts.hitTargetNumber,
      vStatsDartFacts.hitZoneKey,
    );
  return rows.map(mapIntentCellRow);
}

function intentDartWhere(q: DartScope) {
  return and(
    dartScopeWhere(q),
    isNotNull(vStatsDartFacts.intendedTargetNumber),
    isNotNull(vStatsDartFacts.intendedZoneKey),
  );
}

/**
 * One row per dart with a stored number-and-zone intent, carrying the
 * landing point (`location_x`/`location_y`, null when never recorded) --
 * feeds `loose-darts`, whose near-miss rule needs distance rather than the
 * intended-by-hit counts of `findIntentCells`.
 */
export async function findIntentLandings(
  db: Db,
  q: DartScope & { bucket: Bucket; tz: string | undefined },
): Promise<AimLanding[]> {
  const window = bucketWindow(vStatsDartFacts.completedAt, q);

  const rows = await db
    .select({
      ...window.columns,
      intendedTargetNumber: vStatsDartFacts.intendedTargetNumber,
      intendedZoneKey: vStatsDartFacts.intendedZoneKey,
      hitTargetNumber: vStatsDartFacts.hitTargetNumber,
      hitZoneKey: vStatsDartFacts.hitZoneKey,
      locationX: vStatsDartFacts.locationX,
      locationY: vStatsDartFacts.locationY,
    })
    .from(vStatsDartFacts)
    .where(intentDartWhere(q));
  return rows.map((row) => ({
    ...mapIntentCellRow({ ...row, darts: 1 }),
    x: landingOf(row.locationX),
    y: landingOf(row.locationY),
  }));
}

function mapIntentMomentRow(row: {
  bucketStart: string | null;
  bucketEnd: string | null;
  intendedTargetNumber: number | null;
  intendedZoneKey: string | null;
  n: unknown;
  sumX: unknown;
  sumY: unknown;
  sumXX: unknown;
  sumYY: unknown;
  sumXY: unknown;
}): IntentMomentRow {
  return {
    bucketStart: nonNull(row.bucketStart, "bucket_start"),
    bucketEnd: nonNull(row.bucketEnd, "bucket_end"),
    intendedTargetNumber: nonNull(
      row.intendedTargetNumber,
      "intended_target_number",
    ),
    intendedZoneKey: nonNull(row.intendedZoneKey, "intended_zone_key"),
    n: Number(nonNull(row.n as string | null, "n")),
    sumX: Number(nonNull(row.sumX as string | null, "sum_x")),
    sumY: Number(nonNull(row.sumY as string | null, "sum_y")),
    sumXX: Number(nonNull(row.sumXX as string | null, "sum_xx")),
    sumYY: Number(nonNull(row.sumYY as string | null, "sum_yy")),
    sumXY: Number(nonNull(row.sumXY as string | null, "sum_xy")),
  };
}

/**
 * Additive position moments (Σx, Σy, Σx², Σy², Σxy) per intended pair over
 * `v_stats_dart_facts` — feeds `grouping` (phase-2 decision 3). Sums
 * re-aggregate exactly across buckets; the mean/spread/bias derivation stays
 * in `grouping.module.ts`.
 */
export async function findIntentMoments(
  db: Db,
  q: DartScope & { bucket: Bucket; tz: string | undefined },
): Promise<IntentMomentRow[]> {
  const whereClause = and(
    dartScopeWhere(q),
    isNotNull(vStatsDartFacts.intendedTargetNumber),
    isNotNull(vStatsDartFacts.intendedZoneKey),
  );
  const sumXExpr = sql<string>`sum(${vStatsDartFacts.locationX})`;
  const sumYExpr = sql<string>`sum(${vStatsDartFacts.locationY})`;
  const sumXXExpr = sql<string>`sum(${vStatsDartFacts.locationX} * ${vStatsDartFacts.locationX})`;
  const sumYYExpr = sql<string>`sum(${vStatsDartFacts.locationY} * ${vStatsDartFacts.locationY})`;
  const sumXYExpr = sql<string>`sum(${vStatsDartFacts.locationX} * ${vStatsDartFacts.locationY})`;

  const window = bucketWindow(vStatsDartFacts.completedAt, q);

  const rows = await db
    .select({
      ...window.columns,
      intendedTargetNumber: vStatsDartFacts.intendedTargetNumber,
      intendedZoneKey: vStatsDartFacts.intendedZoneKey,
      n: count(),
      sumX: sumXExpr,
      sumY: sumYExpr,
      sumXX: sumXXExpr,
      sumYY: sumYYExpr,
      sumXY: sumXYExpr,
    })
    .from(vStatsDartFacts)
    .where(whereClause)
    .groupBy(
      ...window.groupBy,
      vStatsDartFacts.intendedTargetNumber,
      vStatsDartFacts.intendedZoneKey,
    );
  return rows.map(mapIntentMomentRow);
}

/**
 * Missed-dart counts by 45°-sector and radial band, joined against a bound
 * `VALUES` table of reference points — feeds `miss-direction` (phase-2
 * decision 4). Only darts that missed the intended pair count. Every bound
 * `VALUES` column is cast: an uncast parameter there types as `text`.
 */
export async function findMissSectors(
  db: Db,
  q: DartScope & { refs: MissReference[] },
): Promise<MissSectorRow[]> {
  const whereClause = dartScopeWhere(q);
  const missedClause = sql`NOT (${vStatsDartFacts.hitTargetNumber} IS NOT DISTINCT FROM ${vStatsDartFacts.intendedTargetNumber} AND ${vStatsDartFacts.hitZoneKey} IS NOT DISTINCT FROM ${vStatsDartFacts.intendedZoneKey})`;
  const valuesRows = sql.join(
    q.refs.map(
      (ref) =>
        sql`(${ref.targetNumber}::smallint, ${ref.zoneKey}::text, ${ref.cx}::numeric, ${ref.cy}::numeric, ${ref.rInner}::numeric, ${ref.rOuter}::numeric)`,
    ),
    sql`, `,
  );
  const sectorExpr = sql`MOD(FLOOR(MOD((DEGREES(ATAN2(${vStatsDartFacts.locationX} - ref.cx, -(${vStatsDartFacts.locationY} - ref.cy))) + 360 + 22.5)::numeric, 360) / 45)::integer, 8)`;
  const radialExpr = sql`CASE WHEN SQRT(${vStatsDartFacts.locationX} * ${vStatsDartFacts.locationX} + ${vStatsDartFacts.locationY} * ${vStatsDartFacts.locationY}) < ref.r_inner THEN 'INSIDE' WHEN SQRT(${vStatsDartFacts.locationX} * ${vStatsDartFacts.locationX} + ${vStatsDartFacts.locationY} * ${vStatsDartFacts.locationY}) >= ref.r_outer THEN 'OUTSIDE' ELSE 'WITHIN' END`;

  const statement = sql`
    SELECT ref.target_number AS target_number, ref.zone_key AS zone_key, ${sectorExpr} AS sector, ${radialExpr} AS radial, count(*)::integer AS darts
    FROM ${vStatsDartFacts}
    JOIN (VALUES ${valuesRows}) AS ref(target_number, zone_key, cx, cy, r_inner, r_outer)
      ON ${vStatsDartFacts.intendedTargetNumber} IS NOT DISTINCT FROM ref.target_number
     AND ${vStatsDartFacts.intendedZoneKey} IS NOT DISTINCT FROM ref.zone_key
    WHERE ${whereClause} AND ${missedClause}
    GROUP BY ref.target_number, ref.zone_key, sector, radial
  `;

  const result = await db.execute(statement);
  const rows = executedRows<{
    target_number: number | null;
    zone_key: string | null;
    sector: number | null;
    radial: string | null;
    darts: number | null;
  }>(result);

  return rows.map((row) => ({
    targetNumber: nonNull(row.target_number, "target_number"),
    zoneKey: nonNull(row.zone_key, "zone_key"),
    sector: Number(nonNull(row.sector, "sector")),
    radial: nonNull(row.radial, "radial") as MissSectorRow["radial"],
    darts: Number(nonNull(row.darts, "darts")),
  }));
}

/**
 * Located-dart counts per `cellMm` grid cell of `v_stats_dart_facts` under
 * `where`. Groups by select position: re-binding `cellMm` in the GROUP BY
 * would not match the SELECT's own parameter (42803).
 */
async function selectHeatmapCells(
  db: Db,
  cellMm: number,
  where: SQL | undefined,
): Promise<HeatmapCellRow[]> {
  const ixExpr = sql<number>`FLOOR(${vStatsDartFacts.locationX} / ${cellMm})::integer`;
  const iyExpr = sql<number>`FLOOR(${vStatsDartFacts.locationY} / ${cellMm})::integer`;

  const rows = await db
    .select({
      ix: ixExpr,
      iy: iyExpr,
      darts: sql<number>`count(*)::integer`,
    })
    .from(vStatsDartFacts)
    .where(where)
    .groupBy(sql`1`, sql`2`);

  return rows.map((row) => ({
    ix: Number(nonNull(row.ix, "ix")),
    iy: Number(nonNull(row.iy, "iy")),
    darts: Number(nonNull(row.darts, "darts")),
  }));
}

/**
 * Non-empty `HEATMAP_CELL_MM` grid cells over `v_stats_dart_facts` — feeds
 * `heatmap` (phase-2 decision 6). `target` narrows to darts aimed at one
 * target when the section's optional `target` parameter is set.
 */
export async function findHeatmapCells(
  db: Db,
  q: DartScope & {
    cellMm: number;
    target: { number: number; zone: string } | null;
  },
): Promise<HeatmapCellRow[]> {
  const conditions = [dartScopeWhere(q)];
  if (q.target !== null) {
    conditions.push(eq(vStatsDartFacts.intendedTargetNumber, q.target.number));
    conditions.push(eq(vStatsDartFacts.intendedZoneKey, q.target.zone));
  }
  return selectHeatmapCells(db, q.cellMm, and(...conditions));
}

function homeSessionWhere(scope: HomeScope) {
  return and(
    eq(vStatsSessionFacts.playerId, scope.playerId),
    inArray(vStatsSessionFacts.gameTypeKey, scope.gameTypeKeys),
    gte(vStatsSessionFacts.completedAt, scope.from),
    lt(vStatsSessionFacts.completedAt, scope.to),
    eq(vStatsSessionFacts.statusKey, "COMPLETED"),
    eq(vStatsSessionFacts.inputModeKey, "VISUAL_BOARD"),
    homePinCondition(),
  );
}

/**
 * Day-bucketed visit-scoring sums for the Home page over the completed board
 * sessions of `scope.gameTypeKeys`; rows are the same shape as
 * `findVisitScoring`'s.
 */
export async function findHomeScoring(
  db: Db,
  q: HomeScope & {
    tz: string;
    bands: readonly [number, number, number];
  },
): Promise<VisitScoringRow[]> {
  return selectVisitScoring(db, homeSessionWhere(q), {
    from: q.from,
    to: q.to,
    bucket: "day",
    tz: q.tz,
    bands: q.bands,
  });
}

/**
 * Located-dart counts per `cellMm` grid cell for the Home landing heatmap,
 * over the completed darts of `scope.gameTypeKeys`.
 */
export async function findHomeHeatmapCells(
  db: Db,
  q: HomeScope & { cellMm: number },
): Promise<HeatmapCellRow[]> {
  return selectHeatmapCells(
    db,
    q.cellMm,
    and(
      eq(vStatsDartFacts.playerId, q.playerId),
      inArray(vStatsDartFacts.gameTypeKey, q.gameTypeKeys),
      gte(vStatsDartFacts.completedAt, q.from),
      lt(vStatsDartFacts.completedAt, q.to),
      eq(vStatsDartFacts.statusKey, "COMPLETED"),
      isNotNull(vStatsDartFacts.locationX),
      isNotNull(vStatsDartFacts.locationY),
      homeDartPinCondition(q.playerId),
    ),
  );
}

/** Newest-first keyset order: `completed_at DESC, session_id DESC`. */
function newestFirst(t: { completedAt: Column; sessionId: Column }): SQL[] {
  return [desc(t.completedAt), desc(t.sessionId)];
}

type SessionTimingsInput = {
  startedAt: string | null;
  completedAt: string | null;
  durationSeconds: number | null;
  turnCount: number | null;
  dartCount: number | null;
};

/** The non-null timing columns every session row carries. */
function mapSessionTimings(row: SessionTimingsInput): {
  startedAt: string;
  completedAt: string;
  durationSeconds: number;
  turnCount: number;
  dartCount: number;
} {
  return {
    startedAt: nonNull(row.startedAt, "started_at"),
    completedAt: nonNull(row.completedAt, "completed_at"),
    durationSeconds: nonNull(row.durationSeconds, "duration_seconds"),
    turnCount: nonNull(row.turnCount, "turn_count"),
    dartCount: nonNull(row.dartCount, "dart_count"),
  };
}

/** The non-null session id, status and timings every session page row leads with. */
function mapSessionHead(
  row: {
    sessionId: string | null;
    statusKey: string | null;
  } & SessionTimingsInput,
): {
  sessionId: string;
  statusKey: string;
  timings: ReturnType<typeof mapSessionTimings>;
} {
  const statusKey = nonNull(row.statusKey, "status_key");
  const timings = mapSessionTimings(row);
  return {
    sessionId: nonNull(row.sessionId, "session_id"),
    statusKey,
    timings,
  };
}

type GameSessionsFilter = {
  playerId: string;
  gameTypeKey: GameTypeKey;
  from: string;
  to: string;
  statuses: string[];
  context: ContextFilter;
  variation?: number;
};

/**
 * One game's terminal `VISUAL_BOARD` sessions of `statuses` completed in
 * `[from, to)`, whatever their rules or variant: the session list shows every
 * one. The aggregates and dart sections add `standardRulesCondition` and
 * `scoringVariantCondition`, so for 501 and Score Training they count fewer
 * sessions than the list when it holds other rules or variants.
 */
function gameWindowConditions(q: {
  playerId: string;
  gameTypeKey: GameTypeKey;
  from: string;
  to: string;
  statuses: string[];
}): SQL[] {
  return [
    eq(vStatsSessionFacts.playerId, q.playerId),
    eq(vStatsSessionFacts.gameTypeKey, q.gameTypeKey),
    gte(vStatsSessionFacts.completedAt, q.from),
    lt(vStatsSessionFacts.completedAt, q.to),
    inArray(vStatsSessionFacts.statusKey, q.statuses),
    eq(vStatsSessionFacts.inputModeKey, "VISUAL_BOARD"),
  ];
}

/** The population a game's session list pages over: terminal sessions with darts, before any cursor. */
function gameSessionConditions(q: GameSessionsFilter) {
  return [
    ...gameWindowConditions(q),
    gt(vStatsSessionFacts.dartCount, 0),
    contextCondition(q.context),
    variationCondition(q.variation),
  ].filter((condition) => condition !== undefined);
}

/** Counts the sessions `findGameSessionsPage` pages over, ignoring any cursor. */
export async function countGameSessions(
  db: Db,
  q: GameSessionsFilter,
): Promise<number> {
  const [row] = await db
    .select({ total: count() })
    .from(vStatsSessionFacts)
    .where(and(...gameSessionConditions(q)));
  return Number(row?.total ?? 0);
}

/**
 * Reads one page of a game's terminal sessions through
 * `v_stats_session_facts`, newest first (`completed_at DESC, session_id
 * DESC` — D367 decision 4), leaving out sessions with no darts. Fetches
 * `limit + 1` rows so the service can detect a further page without a second
 * query.
 */
export async function findGameSessionsPage(
  db: Db,
  q: GameSessionsFilter & {
    limit: number;
    after?: { completedAt: string; sessionId: string };
  },
): Promise<StatsSessionRow[]> {
  const conditions = [
    ...gameSessionConditions(q),
    q.after
      ? sql`(${vStatsSessionFacts.completedAt}, ${vStatsSessionFacts.sessionId}) < (${q.after.completedAt}, ${q.after.sessionId})`
      : undefined,
  ].filter((condition) => condition !== undefined);

  const rows = await db
    .select({
      sessionId: vStatsSessionFacts.sessionId,
      rulesetVersionKey: vStatsSessionFacts.rulesetVersionKey,
      statusKey: vStatsSessionFacts.statusKey,
      contextKey: vStatsSessionFacts.contextKey,
      startedAt: vStatsSessionFacts.startedAt,
      completedAt: vStatsSessionFacts.completedAt,
      durationSeconds: vStatsSessionFacts.durationSeconds,
      turnCount: vStatsSessionFacts.turnCount,
      dartCount: vStatsSessionFacts.dartCount,
      countedScore: vStatsSessionFacts.countedScore,
    })
    .from(vStatsSessionFacts)
    .where(and(...conditions))
    .orderBy(...newestFirst(vStatsSessionFacts))
    .limit(q.limit + 1);

  return rows.map((row) => {
    const { sessionId, statusKey, timings } = mapSessionHead(row);
    return {
      sessionId,
      rulesetVersionKey: nonNull(row.rulesetVersionKey, "ruleset_version_key"),
      statusKey,
      contextKey: nonNull(row.contextKey, "context_key"),
      neverStarted: statusKey === "ABANDONED" && timings.turnCount === 0,
      ...timings,
      countedScore: nonNull(row.countedScore, "counted_score"),
    };
  });
}

/**
 * The owner's completed VISUAL_BOARD sessions of a game, counted per starting
 * score, ascending. Counts 501 under any rules, like the session list a
 * starting score opens.
 */
export async function findGameVariations(
  db: Db,
  playerId: string,
  gameTypeKey: GameTypeKey,
): Promise<{ startingScore: number; sessions: number }[]> {
  const startingScore = variationExpr();
  const rows = await db
    .select({ startingScore: sql<number>`${startingScore}`, sessions: count() })
    .from(vStatsSessionFacts)
    .where(
      and(
        eq(vStatsSessionFacts.playerId, playerId),
        eq(vStatsSessionFacts.gameTypeKey, gameTypeKey),
        eq(vStatsSessionFacts.statusKey, "COMPLETED"),
        eq(vStatsSessionFacts.inputModeKey, "VISUAL_BOARD"),
      ),
    )
    .groupBy(startingScore)
    .orderBy(asc(startingScore));
  return rows.map((row) => ({
    startingScore: Number(row.startingScore),
    sessions: Number(row.sessions),
  }));
}

/** The `dataVersion` inputs (`10-Statistics/00-Overview.md` §7): the population's size and its most recent completion. */
export async function findGameDataVersion(
  db: Db,
  playerId: string,
  gameTypeKey: GameTypeKey,
): Promise<{ count: number; maxCompletedAt: string | null }> {
  const [row] = await db
    .select({
      count: count(),
      maxCompletedAt: max(vStatsSessionFacts.completedAt),
    })
    .from(vStatsSessionFacts)
    .where(
      and(
        eq(vStatsSessionFacts.playerId, playerId),
        eq(vStatsSessionFacts.gameTypeKey, gameTypeKey),
      ),
    );

  return {
    count: Number(nonNull(row?.count ?? null, "count")),
    maxCompletedAt: row?.maxCompletedAt ?? null,
  };
}

const neverStartedExpr = sql<boolean>`(${vStatsSessionFacts.turnCount} = 0)`;
const minSessionIdExpr = sql<string>`(array_agg(${vStatsSessionFacts.sessionId} order by ${vStatsSessionFacts.countedScore} asc, ${vStatsSessionFacts.completedAt} asc))[1]`;
const maxSessionIdExpr = sql<string>`(array_agg(${vStatsSessionFacts.sessionId} order by ${vStatsSessionFacts.countedScore} desc, ${vStatsSessionFacts.completedAt} desc))[1]`;
const bestAvgOrder = sql`${vStatsSessionFacts.countedScore}::numeric / nullif(${vStatsSessionFacts.dartCount}, 0) desc nulls last, ${vStatsSessionFacts.completedAt} desc`;
const bestAvgPick = (column: Column) =>
  sql`(array_agg(${column} order by ${bestAvgOrder}))[1]`;
const bestAvgSessionIdExpr = sql<
  string | null
>`case when max(${vStatsSessionFacts.dartCount}) > 0 then ${bestAvgPick(vStatsSessionFacts.sessionId)} end`;
const bestAvgPointsExpr = sql<
  string | null
>`case when max(${vStatsSessionFacts.dartCount}) > 0 then ${bestAvgPick(vStatsSessionFacts.countedScore)} end`;
const bestAvgDartsExpr = sql<
  string | null
>`case when max(${vStatsSessionFacts.dartCount}) > 0 then ${bestAvgPick(vStatsSessionFacts.dartCount)} end`;
const bestAvgCompletedAtExpr = sql<
  string | null
>`case when max(${vStatsSessionFacts.dartCount}) > 0 then ${isoUtcText(bestAvgPick(vStatsSessionFacts.completedAt))} end`;

/** The grouped columns and aggregates `findBucketedSessionAggregates` selects beside its bucket window. */
const SESSION_AGGREGATE_COLUMNS = {
  statusKey: vStatsSessionFacts.statusKey,
  contextKey: vStatsSessionFacts.contextKey,
  rulesetVersionKey: vStatsSessionFacts.rulesetVersionKey,
  neverStarted: neverStartedExpr,
  sessions: count(),
  turnSum: sql<string>`sum(${vStatsSessionFacts.turnCount})`,
  dartSum: sql<string>`sum(${vStatsSessionFacts.dartCount})`,
  durationSum: sql<string>`sum(${vStatsSessionFacts.durationSeconds})`,
  scoreSum: sql<string>`sum(${vStatsSessionFacts.countedScore})`,
  scoreMin: sql<string>`min(${vStatsSessionFacts.countedScore})`,
  scoreMax: sql<string>`max(${vStatsSessionFacts.countedScore})`,
  minSessionId: minSessionIdExpr,
  maxSessionId: maxSessionIdExpr,
  bestAvgSessionId: bestAvgSessionIdExpr,
  bestAvgPoints: bestAvgPointsExpr,
  bestAvgDarts: bestAvgDartsExpr,
  bestAvgCompletedAt: bestAvgCompletedAtExpr,
};

/**
 * One shared aggregate query for `completion`, `volume` and
 * `session-result`: groups a game's terminal sessions by bucket, status,
 * context, ruleset version and never-started, so every section reads the
 * same index scan and projects only what it needs (`00-Overview.md` §5.2).
 * `bucket = none` groups with no bucket expression at all; the caller's
 * `from`/`to` become the single bucket's bounds. `routineStep`, when set,
 * adds the same sub-select `dartScopeWhere`/`sessionScopeWhere` add (D372
 * decision 5) — this reader builds its own
 * `WHERE` inline rather than through either shared predicate, so it needs
 * its own wiring.
 * The `bestAvg*` columns name the session with the highest per-session
 * average (`counted_score / dart_count`, D390): dartless sessions sort last so
 * they never win while a session with darts exists, and all four picks share
 * one ordering so the id, the ratio pair and the date name the same session.
 */
export async function findBucketedSessionAggregates(
  db: Db,
  q: {
    playerId: string;
    gameTypeKey: GameTypeKey;
    from: string;
    to: string;
    bucket: Bucket;
    tz: string | undefined;
    statuses: string[];
    context: ContextFilter;
    routineStep?: RoutineStepScope;
    variation?: number;
  },
): Promise<StatsBucketRow[]> {
  const conditions = [
    ...gameWindowConditions(q),
    contextCondition(q.context),
    variationCondition(q.variation),
    standardRulesCondition(q.gameTypeKey),
    scoringVariantCondition(q.gameTypeKey),
    q.routineStep === undefined
      ? undefined
      : routineStepCondition(
          vStatsSessionFacts.sessionId,
          q.playerId,
          q.routineStep,
        ),
  ].filter((condition) => condition !== undefined);

  const window = bucketWindow(vStatsSessionFacts.completedAt, q);

  const rows = await db
    .select({
      ...window.columns,
      ...SESSION_AGGREGATE_COLUMNS,
    })
    .from(vStatsSessionFacts)
    .where(and(...conditions))
    .groupBy(
      ...window.groupBy,
      vStatsSessionFacts.statusKey,
      vStatsSessionFacts.contextKey,
      vStatsSessionFacts.rulesetVersionKey,
      neverStartedExpr,
    );

  return rows.map(mapBucketRow);
}

/** A nullable numeric aggregate: Postgres returns it as text, or `null` for an empty pick. */
function optionalNumber(value: unknown): number | null {
  return value === null || value === undefined ? null : Number(value);
}

function mapBucketRow(row: {
  bucketStart: string | null;
  bucketEnd: string | null;
  statusKey: string | null;
  contextKey: string | null;
  rulesetVersionKey: string | null;
  neverStarted: boolean | null;
  sessions: unknown;
  turnSum: unknown;
  dartSum: unknown;
  durationSum: unknown;
  scoreSum: unknown;
  scoreMin: unknown;
  scoreMax: unknown;
  minSessionId: string | null;
  maxSessionId: string | null;
  bestAvgSessionId?: string | null;
  bestAvgPoints?: unknown;
  bestAvgDarts?: unknown;
  bestAvgCompletedAt?: string | null;
}): StatsBucketRow {
  return {
    bucketStart: nonNull(row.bucketStart, "bucket_start"),
    bucketEnd: nonNull(row.bucketEnd, "bucket_end"),
    statusKey: nonNull(row.statusKey, "status_key"),
    contextKey: nonNull(row.contextKey, "context_key"),
    rulesetVersionKey: nonNull(row.rulesetVersionKey, "ruleset_version_key"),
    neverStarted: nonNull(row.neverStarted, "never_started"),
    sessions: Number(nonNull(row.sessions as string | null, "sessions")),
    turnSum: Number(nonNull(row.turnSum as string | null, "turn_sum")),
    dartSum: Number(nonNull(row.dartSum as string | null, "dart_sum")),
    durationSum: Number(
      nonNull(row.durationSum as string | null, "duration_sum"),
    ),
    scoreSum: Number(nonNull(row.scoreSum as string | null, "score_sum")),
    scoreMin: Number(nonNull(row.scoreMin as string | null, "score_min")),
    scoreMax: Number(nonNull(row.scoreMax as string | null, "score_max")),
    minSessionId: nonNull(row.minSessionId, "min_session_id"),
    maxSessionId: nonNull(row.maxSessionId, "max_session_id"),
    bestAvgSessionId: row.bestAvgSessionId ?? null,
    bestAvgPoints: optionalNumber(row.bestAvgPoints),
    bestAvgDarts: optionalNumber(row.bestAvgDarts),
    bestAvgCompletedAt: row.bestAvgCompletedAt ?? null,
  };
}

/**
 * `findReplaySession`'s primary (session-facts-joined-to-step) query row
 * shape. A session-facts row with no `v_stats_routine_step_facts` match
 * is a standalone game (`session.service.ts`'s
 * `findExerciseTypeId(db, "GAME")`), so it defaults `exerciseTypeKey` to
 * `"GAME"`.
 */
function mapReplaySessionJoinRow(row: {
  sessionId: string | null;
  gameTypeKey: string | null;
  rulesetVersionKey: string | null;
  inputModeKey: string | null;
  statusKey: string | null;
  contextKey: string | null;
  activityId: string | null;
  routineStepSequenceNumber: number | null;
  configuration: unknown;
  startedAt: string | null;
  completedAt: string | null;
  durationSeconds: number | null;
  turnCount: number | null;
  dartCount: number | null;
  exerciseTypeKey: string | null;
  exerciseRulesetVersionKey: string | null;
  routineKey: string | null;
  stepKey: string | null;
}): ReplaySessionRow {
  return {
    sessionId: nonNull(row.sessionId, "session_id"),
    gameTypeKey: nonNull(row.gameTypeKey, "game_type_key") as GameTypeKey,
    rulesetVersionKey: nonNull(row.rulesetVersionKey, "ruleset_version_key"),
    inputModeKey: nonNull(row.inputModeKey, "input_mode_key"),
    statusKey: nonNull(row.statusKey, "status_key"),
    contextKey: nonNull(row.contextKey, "context_key"),
    activityId: nonNull(row.activityId, "activity_id"),
    routineStepSequenceNumber: row.routineStepSequenceNumber,
    configuration: row.configuration as Record<string, unknown> | null,
    ...mapSessionTimings(row),
    exerciseTypeKey: row.exerciseTypeKey ?? "GAME",
    exerciseRulesetVersionKey: row.exerciseRulesetVersionKey,
    routineKey: row.routineKey,
    stepKey: row.stepKey,
  };
}

/**
 * `findReplaySession`'s fallback (step-view-only) query row shape.
 * `contextKey` is always `"ROUTINE"`: `0043`'s context rule is `ROUTINE`
 * when the session's activity has an `activity_configurations` snapshot,
 * and `v_stats_routine_step_facts` (`0045`) inner-joins that same table, so
 * every row it can produce already has one -- it does not follow from
 * `routine_step_sequence_number IS NOT NULL` (that condition only rules out
 * a session with no step at all, not its context).
 */
function mapReplayStepFactsRow(row: {
  sessionId: string | null;
  activityId: string | null;
  routineKey: string | null;
  stepKey: string | null;
  sequenceNumber: number | null;
  exerciseTypeKey: string | null;
  exerciseRulesetVersionKey: string | null;
  gameTypeKey: string | null;
  rulesetVersionKey: string | null;
  inputModeKey: string | null;
  statusKey: string | null;
  configuration: unknown;
  startedAt: string | null;
  completedAt: string | null;
  durationSeconds: number | null;
  turnCount: number | null;
  dartCount: number | null;
}): ReplaySessionRow {
  return {
    sessionId: nonNull(row.sessionId, "session_id"),
    gameTypeKey: row.gameTypeKey as GameTypeKey | null,
    rulesetVersionKey: row.rulesetVersionKey,
    inputModeKey: nonNull(row.inputModeKey, "input_mode_key"),
    statusKey: nonNull(row.statusKey, "status_key"),
    contextKey: "ROUTINE",
    activityId: nonNull(row.activityId, "activity_id"),
    routineStepSequenceNumber: nonNull(row.sequenceNumber, "sequence_number"),
    configuration: row.configuration as Record<string, unknown> | null,
    ...mapSessionTimings(row),
    exerciseTypeKey: nonNull(row.exerciseTypeKey, "exercise_type_key"),
    exerciseRulesetVersionKey: row.exerciseRulesetVersionKey,
    routineKey: nonNull(row.routineKey, "routine_key"),
    stepKey: nonNull(row.stepKey, "step_key"),
  };
}

/** The session facts `findReplaySession` reads, joined to the routine step the session played under. */
const REPLAY_SESSION_COLUMNS = {
  sessionId: vStatsSessionFacts.sessionId,
  gameTypeKey: vStatsSessionFacts.gameTypeKey,
  rulesetVersionKey: vStatsSessionFacts.rulesetVersionKey,
  inputModeKey: vStatsSessionFacts.inputModeKey,
  statusKey: vStatsSessionFacts.statusKey,
  contextKey: vStatsSessionFacts.contextKey,
  activityId: vStatsSessionFacts.activityId,
  routineStepSequenceNumber: vStatsSessionFacts.routineStepSequenceNumber,
  configuration: vStatsSessionFacts.configuration,
  startedAt: vStatsSessionFacts.startedAt,
  completedAt: vStatsSessionFacts.completedAt,
  durationSeconds: vStatsSessionFacts.durationSeconds,
  turnCount: vStatsSessionFacts.turnCount,
  dartCount: vStatsSessionFacts.dartCount,
  exerciseTypeKey: vStatsRoutineStepFacts.exerciseTypeKey,
  exerciseRulesetVersionKey: vStatsRoutineStepFacts.exerciseRulesetVersionKey,
  routineKey: vStatsRoutineStepFacts.routineKey,
  stepKey: vStatsRoutineStepFacts.stepKey,
};

/** The step facts `findReplaySession` falls back to when the session has no `v_stats_session_facts` row. */
const REPLAY_STEP_FACTS_COLUMNS = {
  sessionId: vStatsRoutineStepFacts.sessionId,
  activityId: vStatsRoutineStepFacts.activityId,
  routineKey: vStatsRoutineStepFacts.routineKey,
  stepKey: vStatsRoutineStepFacts.stepKey,
  sequenceNumber: vStatsRoutineStepFacts.sequenceNumber,
  exerciseTypeKey: vStatsRoutineStepFacts.exerciseTypeKey,
  exerciseRulesetVersionKey: vStatsRoutineStepFacts.exerciseRulesetVersionKey,
  gameTypeKey: vStatsRoutineStepFacts.gameTypeKey,
  rulesetVersionKey: vStatsRoutineStepFacts.rulesetVersionKey,
  inputModeKey: vStatsRoutineStepFacts.inputModeKey,
  statusKey: vStatsRoutineStepFacts.statusKey,
  configuration: vStatsRoutineStepFacts.configuration,
  startedAt: vStatsRoutineStepFacts.startedAt,
  completedAt: vStatsRoutineStepFacts.completedAt,
  durationSeconds: vStatsRoutineStepFacts.durationSeconds,
  turnCount: vStatsRoutineStepFacts.turnCount,
  dartCount: vStatsRoutineStepFacts.dartCount,
};

/**
 * The replay gate (D371 decision 2, D372 decision 11): one row scoped to
 * `player_id`/`session_id`, carrying the header's decision-5 fields plus
 * the routine step fields that name the step a session ran as. `null` when
 * the session is missing, belongs to another player, is still active, or is
 * a Warm-Up step (which captures no darts and has nothing to replay) — no
 * reader here tells those apart, so a replay page cannot either.
 *
 * `v_stats_session_facts` is left-joined to `v_stats_routine_step_facts` on
 * `session_id` (the player filter runs once, on the outer view, since a
 * matching `session_id` is already scoped to that player): a GAME step's row
 * carries its `routineKey`/`stepKey` this way, and a row with no step match
 * is a standalone game, so it gets `exerciseTypeKey: "GAME"`.
 *
 * When `v_stats_session_facts` has no row for this session — the session is
 * either missing, another player's, still active, or a non-game routine
 * step, since that view's `game_types`/`ruleset_versions` joins are inner —
 * the step view is tried next, restricted to `input_mode_key IS NOT NULL` so
 * a Warm-Up session reads back `null` same as a missing id. `configuration`
 * and `routineStepSequenceNumber` are passed through untouched from
 * whichever view answered.
 */
export async function findReplaySession(
  db: Db,
  playerId: string,
  sessionId: string,
): Promise<ReplaySessionRow | null> {
  const rows = await db
    .select(REPLAY_SESSION_COLUMNS)
    .from(vStatsSessionFacts)
    .leftJoin(
      vStatsRoutineStepFacts,
      eq(vStatsRoutineStepFacts.sessionId, vStatsSessionFacts.sessionId),
    )
    .where(
      and(
        eq(vStatsSessionFacts.playerId, playerId),
        eq(vStatsSessionFacts.sessionId, sessionId),
      ),
    )
    .limit(1);

  const row = rows[0];
  if (row !== undefined) return mapReplaySessionJoinRow(row);

  const stepRows = await db
    .select(REPLAY_STEP_FACTS_COLUMNS)
    .from(vStatsRoutineStepFacts)
    .where(
      and(
        eq(vStatsRoutineStepFacts.playerId, playerId),
        eq(vStatsRoutineStepFacts.sessionId, sessionId),
        isNotNull(vStatsRoutineStepFacts.inputModeKey),
      ),
    )
    .limit(1);

  const stepRow = stepRows[0];
  return stepRow === undefined ? null : mapReplayStepFactsRow(stepRow);
}

/**
 * `exercise_stages` restricted to one session's own play tree, read through
 * `v_replay_stages` (0046): one row per stage, turns or not, so a parent
 * stage with no turns of its own still appears for its children to name
 * (issue #639). Unordered — `stageOrder` (`replay.module.ts`) rebuilds play order from
 * `parentStageId`/`sequence`.
 */
export async function findReplayStages(
  db: Db,
  playerId: string,
  sessionId: string,
): Promise<ReplayStageRow[]> {
  const rows = await db
    .select({
      stageId: vReplayStages.stageId,
      parentStageId: vReplayStages.parentStageId,
      stageTypeKey: vReplayStages.stageTypeKey,
      sequence: vReplayStages.stageSequence,
    })
    .from(vReplayStages)
    .where(
      and(
        eq(vReplayStages.playerId, playerId),
        eq(vReplayStages.sessionId, sessionId),
      ),
    );

  return rows.map((row) => ({
    stageId: nonNull(row.stageId, "stage_id"),
    parentStageId: row.parentStageId,
    stageTypeKey: nonNull(row.stageTypeKey, "stage_type_key"),
    sequence: nonNull(row.sequence, "stage_sequence"),
  }));
}

/**
 * Every SET stage's sequence for the player's sessions, from `v_replay_stages`
 * (0046) — the one ordering fact `v_x01_checkout_darts` lacks for a leg
 * nested under a set (501_V2).
 */
export async function findSetSequences(
  db: Db,
  playerId: string,
): Promise<Map<string, number>> {
  const rows = await db
    .select({
      stageId: vReplayStages.stageId,
      sequence: vReplayStages.stageSequence,
    })
    .from(vReplayStages)
    .where(
      and(
        eq(vReplayStages.playerId, playerId),
        eq(vReplayStages.stageTypeKey, "SET"),
      ),
    );
  return new Map(
    rows.map((row) => [
      nonNull(row.stageId, "stage_id"),
      nonNull(row.sequence, "stage_sequence"),
    ]),
  );
}

/**
 * `v_game_replay`'s distinct participants for one session, ordered by each
 * participant's own first turn in play order (R4): `array_position` locates
 * a dart row's stage within the caller's own `stageIds` play order (the
 * `stageOrder` result), and `DISTINCT ON` keeps only the row with the
 * smallest `(pos, turn_sequence)` per participant. `stageIds` is bound as
 * one `uuid[]` parameter — `array_position` needs the whole ordered array,
 * not a membership test, so it is never unrolled the way `inArray` unrolls a
 * list.
 */
export async function findReplayParticipants(
  db: Db,
  playerId: string,
  sessionId: string,
  stageIds: readonly string[],
): Promise<ReplayParticipantRow[]> {
  const posExpr = sql`array_position(${sql.param(stageIds)}::uuid[], ${vGameReplay.stageId})`;

  const statement = sql`
    SELECT participant_id, participant_name, participant_type_key
    FROM (
      SELECT DISTINCT ON (${vGameReplay.participantId})
        ${vGameReplay.participantId} AS participant_id,
        ${vGameReplay.participantName} AS participant_name,
        ${vGameReplay.participantTypeKey} AS participant_type_key,
        ${posExpr} AS pos,
        ${vGameReplay.turnSequence} AS turn_sequence
      FROM ${vGameReplay}
      WHERE ${vGameReplay.playerId} = ${playerId} AND ${vGameReplay.sessionId} = ${sessionId}
      ORDER BY ${vGameReplay.participantId}, pos, turn_sequence
    ) first_appearance
    ORDER BY pos, turn_sequence
  `;

  const result = await db.execute(statement);
  const rows = executedRows<{
    participant_id: string | null;
    participant_name: string | null;
    participant_type_key: string | null;
  }>(result);

  return rows.map((row) => ({
    participantId: nonNull(row.participant_id, "participant_id"),
    displayName: nonNull(row.participant_name, "participant_name"),
    participantTypeKey: nonNull(
      row.participant_type_key,
      "participant_type_key",
    ),
  }));
}

/** One `v_game_replay` row as the replay query selects it. */
type ReplayDbRow = {
  stage_id: string | null;
  turn_sequence: number | null;
  participant_id: string | null;
  participant_name: string | null;
  participant_type_key: string | null;
  turn_total_score: number | null;
  dart_number: number | null;
  intended_target_number: number | null;
  intended_zone_key: string | null;
  hit_target_number: number | null;
  hit_zone_key: string | null;
  score: number | null;
  location_x: string | number | null;
  location_y: string | number | null;
  kept: boolean | null;
  declared_result_key: string | null;
  picked_numbers: number[] | null;
};

/** A replay row's picks (`picked_numbers`, migration `0058`), only when the dart has any. */
const pickedOf = (picked: number[] | null): { picks?: number[] } =>
  picked?.length ? { picks: picked } : {};

function mapReplayRow(row: ReplayDbRow): ReplayRow {
  return {
    stageId: nonNull(row.stage_id, "stage_id"),
    turnSequence: nonNull(row.turn_sequence, "turn_sequence"),
    participantId: nonNull(row.participant_id, "participant_id"),
    participantName: nonNull(row.participant_name, "participant_name"),
    participantTypeKey: nonNull(
      row.participant_type_key,
      "participant_type_key",
    ),
    turnTotalScore: nonNull(row.turn_total_score, "turn_total_score"),
    dartNumber: row.dart_number,
    intendedTargetNumber: row.intended_target_number,
    intendedZoneKey: row.intended_zone_key as DartZoneKey | null,
    hitTargetNumber: row.hit_target_number,
    hitZoneKey: row.hit_zone_key as DartZoneKey | null,
    score: row.score,
    locationX: row.location_x === null ? null : Number(row.location_x),
    locationY: row.location_y === null ? null : Number(row.location_y),
    kept: nonNull(row.kept, "kept"),
    declaredResultKey: row.declared_result_key as DartDeclarationKey | null,
    ...pickedOf(row.picked_numbers),
  };
}

/**
 * One page of a session's turns, in play order (D371 decision 4): `stageIds`
 * is the caller's own `stageOrder` result, bound as a single `uuid[]`
 * parameter so `array_position` can rank a dart row's stage within it.
 * `dense_rank() OVER (ORDER BY array_position(...), turn_sequence)` assigns
 * one rank per turn — every dart row of a turn shares it, so `turn_rank <=
 * limit + 1` keeps whole turns, never splitting one across the page
 * boundary. The keyset predicate (`after`) is a `WHERE` clause inside this
 * same ranking query, ahead of the window function, so `dense_rank` restarts
 * at 1 for whatever remains after the cursor — a fresh page, not a slice of
 * the first one. `after: null` renders no keyset predicate. `position` is
 * 1-based, matching `array_position`'s own convention.
 */
export async function findReplayTurnPage(
  db: Db,
  q: {
    playerId: string;
    sessionId: string;
    stageIds: readonly string[];
    after: { position: number; turnSequence: number } | null;
    limit: number;
  },
): Promise<ReplayRow[]> {
  const posExpr = sql`array_position(${sql.param(q.stageIds)}::uuid[], ${vGameReplay.stageId})`;
  const keysetClause = q.after
    ? sql`AND (${posExpr}, ${vGameReplay.turnSequence}) > (${q.after.position}, ${q.after.turnSequence})`
    : sql``;

  const statement = sql`
    SELECT stage_id, turn_sequence, participant_id, participant_name, participant_type_key,
      turn_total_score, dart_number, intended_target_number, intended_zone_key,
      hit_target_number, hit_zone_key, score, location_x, location_y, kept,
      declared_result_key, picked_numbers
    FROM (
      SELECT *,
        ${posExpr} AS pos,
        dense_rank() OVER (ORDER BY ${posExpr}, ${vGameReplay.turnSequence}) AS turn_rank
      FROM ${vGameReplay}
      WHERE ${vGameReplay.playerId} = ${q.playerId} AND ${vGameReplay.sessionId} = ${q.sessionId}
      ${keysetClause}
    ) ranked
    WHERE turn_rank <= ${q.limit + 1}
    ORDER BY pos, turn_sequence, dart_number
  `;

  const result = await db.execute(statement);
  const rows = executedRows<ReplayDbRow>(result);

  return rows.map(mapReplayRow);
}

/**
 * The name a routine reads as when its latest run's snapshot carries no
 * `routineName`: `v_stats_routine_run_facts` still keys such a run (by its
 * template id, or the hash of an empty name), so it lists rather than fails.
 */
const UNNAMED_ROUTINE_NAME = "Unnamed routine";

/**
 * Every routine the player has trained, grouped by `routine_key` over
 * `v_stats_routine_run_facts` (D372 decision 9): `routineName` is the latest
 * run's own name (a rename keeps history), ordered newest-first.
 */
export async function findTrainedRoutines(
  db: Db,
  playerId: string,
): Promise<TrainedRoutineRow[]> {
  const routineNameExpr = sql<
    string | null
  >`(array_agg(${vStatsRoutineRunFacts.routineName} order by ${vStatsRoutineRunFacts.completedAt} desc))[1]`;
  const routineTemplateIdExpr = sql<
    string | null
  >`min(${vStatsRoutineRunFacts.routineTemplateId})`;
  const completedRunCountExpr = sql<string>`count(*) filter (where ${vStatsRoutineRunFacts.statusKey} = 'COMPLETED')`;
  const lastRunAtExpr = max(vStatsRoutineRunFacts.completedAt);

  const rows = await db
    .select({
      routineKey: vStatsRoutineRunFacts.routineKey,
      routineTemplateId: routineTemplateIdExpr,
      routineName: routineNameExpr,
      runCount: count(),
      completedRunCount: completedRunCountExpr,
      lastRunAt: lastRunAtExpr,
    })
    .from(vStatsRoutineRunFacts)
    .where(eq(vStatsRoutineRunFacts.playerId, playerId))
    .groupBy(vStatsRoutineRunFacts.routineKey)
    .orderBy(desc(lastRunAtExpr));

  return rows.map((row) => ({
    routineKey: nonNull(row.routineKey, "routine_key"),
    routineTemplateId: row.routineTemplateId,
    routineName: row.routineName ?? UNNAMED_ROUTINE_NAME,
    runCount: Number(nonNull(row.runCount, "run_count")),
    completedRunCount: Number(
      nonNull(row.completedRunCount as string | null, "completed_run_count"),
    ),
    lastRunAt: nonNull(row.lastRunAt, "last_run_at"),
  }));
}

/**
 * One routine's run counts, its earliest and latest run, and the latest
 * run's own `step_count` over `v_stats_routine_run_facts` (D372 decision 9)
 * — `null` when the player has never trained this routine; a latest run
 * with no `routineName` reads as `UNNAMED_ROUTINE_NAME`, the same as in
 * `findTrainedRoutines`. `latestStepCount` is `findRoutineStepDescriptors`'s
 * bound for its `current` flag: an index beyond it no longer exists in the
 * routine's current shape.
 */
export async function findRoutineHeader(
  db: Db,
  playerId: string,
  routineKey: string,
): Promise<RoutineHeaderRow | null> {
  const routineNameExpr = sql<
    string | null
  >`(array_agg(${vStatsRoutineRunFacts.routineName} order by ${vStatsRoutineRunFacts.completedAt} desc))[1]`;
  const latestStepCountExpr = sql<
    number | null
  >`(array_agg(${vStatsRoutineRunFacts.stepCount} order by ${vStatsRoutineRunFacts.completedAt} desc))[1]`;
  const firstRunAtExpr = sql<string>`min(${vStatsRoutineRunFacts.completedAt})`;
  const lastRunAtExpr = sql<string>`max(${vStatsRoutineRunFacts.completedAt})`;

  const rows = await db
    .select({
      routineKey: vStatsRoutineRunFacts.routineKey,
      routineName: routineNameExpr,
      runCount: count(),
      firstRunAt: firstRunAtExpr,
      lastRunAt: lastRunAtExpr,
      latestStepCount: latestStepCountExpr,
    })
    .from(vStatsRoutineRunFacts)
    .where(
      and(
        eq(vStatsRoutineRunFacts.playerId, playerId),
        eq(vStatsRoutineRunFacts.routineKey, routineKey),
      ),
    )
    .groupBy(vStatsRoutineRunFacts.routineKey);

  const row = rows[0];
  if (row === undefined) return null;

  return {
    routineKey: nonNull(row.routineKey, "routine_key"),
    routineName: row.routineName ?? UNNAMED_ROUTINE_NAME,
    runCount: Number(nonNull(row.runCount, "run_count")),
    firstRunAt: nonNull(row.firstRunAt, "first_run_at"),
    lastRunAt: nonNull(row.lastRunAt, "last_run_at"),
    latestStepCount: row.latestStepCount,
  };
}

const exerciseTypeKeyExpr = sql<string>`min(${vStatsRoutineStepFacts.exerciseTypeKey})`;
const exerciseRulesetVersionKeyExpr = sql<
  string | null
>`min(${vStatsRoutineStepFacts.exerciseRulesetVersionKey})`;
const gameTypeKeyExpr = sql<
  string | null
>`min(${vStatsRoutineStepFacts.gameTypeKey})`;
const rulesetVersionKeyExpr = sql<
  string | null
>`min(${vStatsRoutineStepFacts.rulesetVersionKey})`;
const durationSecondsExpr = sql<
  number | null
>`min((${vStatsRoutineStepFacts.step} ->> 'durationSeconds')::integer)`;
const firstSeenAtExpr = sql<string>`min(${vStatsRoutineStepFacts.completedAt})`;
const lastSeenAtExpr = sql<string>`max(${vStatsRoutineStepFacts.completedAt})`;
const isCurrentAtSequenceExpr = sql<boolean>`(max(${vStatsRoutineStepFacts.completedAt}) = max(max(${vStatsRoutineStepFacts.completedAt})) over (partition by ${vStatsRoutineStepFacts.sequenceNumber}))`;

/** The per-step aggregates `findRoutineStepDescriptors` selects. */
const ROUTINE_STEP_DESCRIPTOR_COLUMNS = {
  stepKey: vStatsRoutineStepFacts.stepKey,
  sequenceNumber: vStatsRoutineStepFacts.sequenceNumber,
  exerciseTypeKey: exerciseTypeKeyExpr,
  exerciseRulesetVersionKey: exerciseRulesetVersionKeyExpr,
  gameTypeKey: gameTypeKeyExpr,
  rulesetVersionKey: rulesetVersionKeyExpr,
  durationSeconds: durationSecondsExpr,
  sessionCount: count(),
  firstSeenAt: firstSeenAtExpr,
  lastSeenAt: lastSeenAtExpr,
  isCurrentAtSequence: isCurrentAtSequenceExpr,
};

/**
 * Every step index the routine has ever run, grouped by `step_key` over
 * `v_stats_routine_step_facts` (D372 decisions 2, 9) — a step's
 * identity, exercise/game type are constant within one `step_key` (the
 * fingerprint half of the key is derived from exactly those fields, plus
 * configuration), so `min` picks a group's shared value rather than
 * re-deriving it. `durationSeconds` reads the snapshot element's own
 * configured length (`step ->> 'durationSeconds'`,
 * `TrainingStepResolved.durationSeconds`) — not `v_stats_routine_step_facts`'s
 * own `duration_seconds` column, which is the session's elapsed real time.
 *
 * `current` is set when this step key is the most
 * recently seen key at its `sequenceNumber` — `max(completed_at)` compared
 * against a window `max` of that same aggregate partitioned by
 * `sequenceNumber`, so a superseded key at a reused index reads `false` even
 * though it once ran — *and* `sequenceNumber` is still within
 * `latestStepCount` (the caller's `findRoutineHeader` result): an index the
 * routine no longer has can never be current, however recently its last key
 * ran there. Ordered by `sequenceNumber`, then `lastSeenAt` descending.
 */
export async function findRoutineStepDescriptors(
  db: Db,
  playerId: string,
  routineKey: string,
  latestStepCount: number | null,
): Promise<RoutineStepDescriptorRow[]> {
  const rows = await db
    .select(ROUTINE_STEP_DESCRIPTOR_COLUMNS)
    .from(vStatsRoutineStepFacts)
    .where(
      and(
        eq(vStatsRoutineStepFacts.playerId, playerId),
        eq(vStatsRoutineStepFacts.routineKey, routineKey),
      ),
    )
    .groupBy(
      vStatsRoutineStepFacts.stepKey,
      vStatsRoutineStepFacts.sequenceNumber,
    )
    .orderBy(vStatsRoutineStepFacts.sequenceNumber, desc(lastSeenAtExpr));

  return rows.map((row) => {
    const sequenceNumber = nonNull(row.sequenceNumber, "sequence_number");
    const isCurrentAtSequence = nonNull(
      row.isCurrentAtSequence,
      "is_current_at_sequence",
    );
    return {
      stepKey: nonNull(row.stepKey, "step_key"),
      sequenceNumber,
      exerciseTypeKey: nonNull(row.exerciseTypeKey, "exercise_type_key"),
      exerciseRulesetVersionKey: row.exerciseRulesetVersionKey,
      gameTypeKey: row.gameTypeKey as GameTypeKey | null,
      rulesetVersionKey: row.rulesetVersionKey,
      durationSeconds:
        row.durationSeconds === null ? null : Number(row.durationSeconds),
      sessionCount: Number(nonNull(row.sessionCount, "session_count")),
      firstSeenAt: nonNull(row.firstSeenAt, "first_seen_at"),
      lastSeenAt: nonNull(row.lastSeenAt, "last_seen_at"),
      current:
        isCurrentAtSequence &&
        latestStepCount !== null &&
        sequenceNumber <= latestStepCount,
    };
  });
}

/**
 * The `dataVersion` inputs for one routine (D372 decision 12): the
 * routine's terminal-run population size and its most recent completion,
 * over `v_stats_routine_run_facts` (already terminal runs only, so no status
 * filter is needed here) — mirroring `findGameDataVersion`'s own raw shape.
 * The repository layer never imports `@modules/`; the service
 * (`routineDataVersion`) encodes this the same way it encodes the game
 * `dataVersion`.
 */
export async function findRoutineDataVersion(
  db: Db,
  playerId: string,
  routineKey: string,
): Promise<{ runCount: number; maxCompletedAt: string | null }> {
  const [row] = await db
    .select({
      count: count(),
      maxCompletedAt: max(vStatsRoutineRunFacts.completedAt),
    })
    .from(vStatsRoutineRunFacts)
    .where(
      and(
        eq(vStatsRoutineRunFacts.playerId, playerId),
        eq(vStatsRoutineRunFacts.routineKey, routineKey),
      ),
    );

  return {
    runCount: Number(nonNull(row?.count ?? null, "count")),
    maxCompletedAt: row?.maxCompletedAt ?? null,
  };
}

function mapRoutineRunBucketRow(row: {
  bucket_start: string | null;
  bucket_end: string | null;
  runs: unknown;
  duration_sum: unknown;
  duration_min: unknown;
  duration_max: unknown;
  darts: unknown;
  completed: unknown;
  abandoned: unknown;
  never_started: unknown;
  steps_completed_at_abandon: Record<string, number> | null;
}): RoutineRunBucketRow {
  return {
    bucketStart: nonNull(row.bucket_start, "bucket_start"),
    bucketEnd: nonNull(row.bucket_end, "bucket_end"),
    runs: Number(nonNull(row.runs as string | null, "runs")),
    durationSum: Number(
      nonNull(row.duration_sum as string | null, "duration_sum"),
    ),
    durationMin: Number(
      nonNull(row.duration_min as string | null, "duration_min"),
    ),
    durationMax: Number(
      nonNull(row.duration_max as string | null, "duration_max"),
    ),
    darts: Number(nonNull(row.darts as string | null, "darts")),
    completed: Number(nonNull(row.completed as string | null, "completed")),
    abandoned: Number(nonNull(row.abandoned as string | null, "abandoned")),
    neverStarted: Number(
      nonNull(row.never_started as string | null, "never_started"),
    ),
    stepsCompletedAtAbandon: nonNull(
      row.steps_completed_at_abandon,
      "steps_completed_at_abandon",
    ),
  };
}

/** The one-row statement for an unbucketed range: the whole `[from, to)` window as a single bucket. */
function routineRunRangeStatement(q: RoutineScope): SQL {
  const statusesArray = sql`${sql.param(q.statuses)}::text[]`;
  return sql`
      WITH scoped AS (
        SELECT *
        FROM ${vStatsRoutineRunFacts}
        WHERE ${vStatsRoutineRunFacts.playerId} = ${q.playerId}
          AND ${vStatsRoutineRunFacts.routineKey} = ${q.routineKey}
          AND ${vStatsRoutineRunFacts.completedAt} >= ${q.from}
          AND ${vStatsRoutineRunFacts.completedAt} < ${q.to}
          AND ${vStatsRoutineRunFacts.statusKey} = ANY(${statusesArray})
      )
      SELECT
        ${q.from}::timestamptz AS bucket_start,
        ${q.to}::timestamptz AS bucket_end,
        count(*)::integer AS runs,
        coalesce(sum(duration_seconds), 0)::integer AS duration_sum,
        coalesce(min(duration_seconds), 0)::integer AS duration_min,
        coalesce(max(duration_seconds), 0)::integer AS duration_max,
        coalesce(sum(dart_count), 0)::integer AS darts,
        count(*) filter (where status_key = 'COMPLETED')::integer AS completed,
        count(*) filter (where status_key = 'ABANDONED' AND steps_started > 0)::integer AS abandoned,
        count(*) filter (where status_key = 'ABANDONED' AND steps_started = 0)::integer AS never_started,
        (
          SELECT coalesce(jsonb_object_agg(x.steps_completed::text, x.cnt), '{}'::jsonb)
          FROM (
            SELECT steps_completed, count(*)::integer AS cnt
            FROM scoped
            WHERE status_key = 'ABANDONED' AND steps_started > 0
            GROUP BY steps_completed
          ) x
        ) AS steps_completed_at_abandon
      FROM scoped
    `;
}

/** The statement for a bucketed range: one row per bucket that holds a run, in bucket order. */
function routineRunBucketedStatement(
  q: RoutineScope & { bucket: Exclude<Bucket, "none">; tz: string | undefined },
): SQL {
  const statusesArray = sql`${sql.param(q.statuses)}::text[]`;
  const { bucketStartExpr, bucketEndExpr } = bucketExprs(
    vStatsRoutineRunFacts.completedAt,
    q.bucket,
    nonNull(q.tz ?? null, "tz"),
  );
  return sql`
    WITH scoped AS (
      SELECT *,
        ${bucketStartExpr} AS bucket_start,
        ${bucketEndExpr} AS bucket_end
      FROM ${vStatsRoutineRunFacts}
      WHERE ${vStatsRoutineRunFacts.playerId} = ${q.playerId}
        AND ${vStatsRoutineRunFacts.routineKey} = ${q.routineKey}
        AND ${vStatsRoutineRunFacts.completedAt} >= ${q.from}
        AND ${vStatsRoutineRunFacts.completedAt} < ${q.to}
        AND ${vStatsRoutineRunFacts.statusKey} = ANY(${statusesArray})
    ),
    hist AS (
      SELECT bucket_start, jsonb_object_agg(steps_completed::text, cnt) AS agg
      FROM (
        SELECT bucket_start, steps_completed, count(*)::integer AS cnt
        FROM scoped
        WHERE status_key = 'ABANDONED' AND steps_started > 0
        GROUP BY bucket_start, steps_completed
      ) x
      GROUP BY bucket_start
    )
    SELECT
      scoped.bucket_start AS bucket_start,
      scoped.bucket_end AS bucket_end,
      count(*)::integer AS runs,
      coalesce(sum(duration_seconds), 0)::integer AS duration_sum,
      coalesce(min(duration_seconds), 0)::integer AS duration_min,
      coalesce(max(duration_seconds), 0)::integer AS duration_max,
      coalesce(sum(dart_count), 0)::integer AS darts,
      count(*) filter (where status_key = 'COMPLETED')::integer AS completed,
      count(*) filter (where status_key = 'ABANDONED' AND steps_started > 0)::integer AS abandoned,
      count(*) filter (where status_key = 'ABANDONED' AND steps_started = 0)::integer AS never_started,
      coalesce(hist.agg, '{}'::jsonb) AS steps_completed_at_abandon
    FROM scoped
    LEFT JOIN hist ON hist.bucket_start = scoped.bucket_start
    GROUP BY scoped.bucket_start, scoped.bucket_end, hist.agg
    ORDER BY scoped.bucket_start
  `;
}

/**
 * One shared aggregate query for `routine-volume` and `routine-completion`
 * over `v_stats_routine_run_facts` (D372 decision 6): one row per bucket, with
 * `completed`/`abandoned`/`never_started` as `FILTER`-restricted counts that
 * partition the bucket's runs -- `never_started` is an `ABANDONED` run with
 * zero step sessions, so `abandoned` excludes it the same way
 * `completionBuckets` partitions the game session equivalent (D367 decision
 * 5). `steps_completed_at_abandon` is a grouped sub-select over only the
 * *started* abandons (`steps_started > 0`) -- a never-started run has no
 * step to have completed, so it is excluded from the histogram the same way
 * it is excluded from `abandoned`. `bucket = none` groups the whole scope as
 * one bucket, so the histogram is one plain scalar subquery; that ungrouped
 * aggregate returns a row even over no runs, so a zero-run row is dropped
 * and an empty scope yields no bucket, as the grouped game readers do. The
 * bucketed branch pre-groups the histogram into a `hist` CTE (one row per
 * `bucket_start`) and `LEFT JOIN`s it back -- a per-bucket grouped join, not
 * a per-row correlated `LATERAL`, since the histogram is identical for every
 * row of one bucket. Bucket boundaries come from the shared `bucketExprs`,
 * so `bucketEnd` keeps its DST-safe interval-inside-the-zone ordering.
 */
export async function findRoutineRunBuckets(
  db: Db,
  q: RoutineScope & { bucket: Bucket; tz: string | undefined },
): Promise<RoutineRunBucketRow[]> {
  if (q.bucket === "none") {
    const result = await db.execute(routineRunRangeStatement(q));
    return executedRows<Parameters<typeof mapRoutineRunBucketRow>[0]>(result)
      .map(mapRoutineRunBucketRow)
      .filter((row) => row.runs > 0);
  }

  const result = await db.execute(
    routineRunBucketedStatement({ ...q, bucket: q.bucket }),
  );
  return executedRows<Parameters<typeof mapRoutineRunBucketRow>[0]>(result).map(
    mapRoutineRunBucketRow,
  );
}

/** One step's terminal sessions of `statuses` completed in `[from, to)`. */
function stepScopeConditions(q: StepScope): SQL[] {
  return [
    eq(vStatsRoutineStepFacts.playerId, q.playerId),
    eq(vStatsRoutineStepFacts.routineKey, q.routineKey),
    eq(vStatsRoutineStepFacts.stepKey, q.stepKey),
    gte(vStatsRoutineStepFacts.completedAt, q.from),
    lt(vStatsRoutineStepFacts.completedAt, q.to),
    inArray(vStatsRoutineStepFacts.statusKey, q.statuses),
  ];
}

function mapStepBucketRow(row: {
  bucketStart: string | null;
  bucketEnd: string | null;
  sessions: unknown;
  durationSum: unknown;
  darts: unknown;
}): StepBucketRow {
  return {
    bucketStart: nonNull(row.bucketStart, "bucket_start"),
    bucketEnd: nonNull(row.bucketEnd, "bucket_end"),
    sessions: Number(nonNull(row.sessions as string | null, "sessions")),
    durationSum: Number(
      nonNull(row.durationSum as string | null, "duration_sum"),
    ),
    darts: Number(nonNull(row.darts as string | null, "darts")),
  };
}

/**
 * One bucket's session volume over `v_stats_routine_step_facts` (D372
 * decision 6):
 * `sessions`/`durationSum`/`darts`, using the same whitelisted `bucketExprs`
 * every other bucketed reader shares. `bucket = none`'s ungrouped aggregate
 * returns a row even over no sessions, so a zero-session row is dropped and
 * an empty scope yields no bucket, as the grouped game readers do.
 */
export async function findStepBuckets(
  db: Db,
  q: StepScope & { bucket: Bucket; tz: string | undefined },
): Promise<StepBucketRow[]> {
  const whereClause = and(...stepScopeConditions(q));

  const window = bucketWindow(vStatsRoutineStepFacts.completedAt, q);

  const rows = await db
    .select({
      ...window.columns,
      sessions: count(),
      durationSum: sql<string>`coalesce(sum(${vStatsRoutineStepFacts.durationSeconds}), 0)`,
      darts: sql<string>`coalesce(sum(${vStatsRoutineStepFacts.dartCount}), 0)`,
    })
    .from(vStatsRoutineStepFacts)
    .where(whereClause)
    .groupBy(...window.groupBy);
  const buckets = rows.map(mapStepBucketRow);
  return q.bucket === "none"
    ? buckets.filter((row) => row.sessions > 0)
    : buckets;
}

/**
 * One page of one step's terminal sessions through
 * `v_stats_routine_step_facts`, newest first (D372 decision 10,
 * mirroring `findGameSessionsPage`, D367 decision 4). Fetches `limit + 1`
 * rows so the service can detect a further page without a second query.
 */
export async function findStepSessionPage(
  db: Db,
  q: StepScope & {
    limit: number;
    after?: { completedAt: string; sessionId: string };
  },
): Promise<StepSessionRow[]> {
  const conditions = [
    ...stepScopeConditions(q),
    q.after
      ? sql`(${vStatsRoutineStepFacts.completedAt}, ${vStatsRoutineStepFacts.sessionId}) < (${q.after.completedAt}, ${q.after.sessionId})`
      : undefined,
  ].filter((condition) => condition !== undefined);

  const rows = await db
    .select({
      sessionId: vStatsRoutineStepFacts.sessionId,
      rulesetVersionKey: vStatsRoutineStepFacts.rulesetVersionKey,
      exerciseRulesetVersionKey:
        vStatsRoutineStepFacts.exerciseRulesetVersionKey,
      statusKey: vStatsRoutineStepFacts.statusKey,
      startedAt: vStatsRoutineStepFacts.startedAt,
      completedAt: vStatsRoutineStepFacts.completedAt,
      durationSeconds: vStatsRoutineStepFacts.durationSeconds,
      turnCount: vStatsRoutineStepFacts.turnCount,
      dartCount: vStatsRoutineStepFacts.dartCount,
      countedScore: vStatsRoutineStepFacts.countedScore,
    })
    .from(vStatsRoutineStepFacts)
    .where(and(...conditions))
    .orderBy(...newestFirst(vStatsRoutineStepFacts))
    .limit(q.limit + 1);

  return rows.map((row) => {
    const { sessionId, statusKey, timings } = mapSessionHead(row);
    return {
      sessionId,
      rulesetVersionKey: row.rulesetVersionKey,
      exerciseRulesetVersionKey: row.exerciseRulesetVersionKey,
      statusKey,
      neverStarted:
        row.exerciseRulesetVersionKey === "WARM_UP_V1"
          ? null
          : statusKey === "ABANDONED" && timings.turnCount === 0,
      ...timings,
      countedScore: nonNull(row.countedScore, "counted_score"),
    };
  });
}

/** `v_game_replay`'s stage, turn and dart columns every replay fold read selects. */
const REPLAY_TURN_COLUMNS = {
  stageId: vGameReplay.stageId,
  stageSequence: vGameReplay.stageSequence,
  stageTypeKey: vGameReplay.stageTypeKey,
  parentStageId: vGameReplay.parentStageId,
  turnSequence: vGameReplay.turnSequence,
  participantId: vGameReplay.participantId,
  participantName: vGameReplay.participantName,
  participantTypeKey: vGameReplay.participantTypeKey,
  turnTotalScore: vGameReplay.turnTotalScore,
  dartNumber: vGameReplay.dartNumber,
  intendedTargetNumber: vGameReplay.intendedTargetNumber,
  intendedZoneKey: vGameReplay.intendedZoneKey,
  hitTargetNumber: vGameReplay.hitTargetNumber,
  hitZoneKey: vGameReplay.hitZoneKey,
  score: vGameReplay.score,
  locationX: vGameReplay.locationX,
  locationY: vGameReplay.locationY,
  kept: vGameReplay.kept,
  declaredResultKey: vGameReplay.declaredResultKey,
  pickedNumbers: vGameReplay.pickedNumbers,
};

/** `REPLAY_TURN_COLUMNS` with the session id, keyed as `StagedReplayRow`. */
const REPLAY_FOLD_COLUMNS = {
  sessionId: vGameReplay.sessionId,
  ...REPLAY_TURN_COLUMNS,
};

type ReplayFoldColumns = {
  sessionId: string | null;
  stageId: string | null;
  stageSequence: number | null;
  stageTypeKey: string | null;
  parentStageId: string | null;
  turnSequence: number | null;
  participantId: string | null;
  participantName: string | null;
  participantTypeKey: string | null;
  turnTotalScore: number | null;
  dartNumber: number | null;
  intendedTargetNumber: number | null;
  intendedZoneKey: string | null;
  hitTargetNumber: number | null;
  hitZoneKey: string | null;
  score: number | null;
  locationX: string | number | null;
  locationY: string | number | null;
  kept: boolean | null;
  declaredResultKey: string | null;
  pickedNumbers: number[] | null;
};

type BucketColumns = { bucketStart: string | null; bucketEnd: string | null };

/** `REPLAY_FOLD_COLUMNS` as a typed row; the two `NUMERIC` landing columns are parsed. */
function mapReplayFoldColumns(row: ReplayFoldColumns): StagedReplayRow {
  return {
    sessionId: nonNull(row.sessionId, "session_id"),
    stageId: nonNull(row.stageId, "stage_id"),
    stageSequence: nonNull(row.stageSequence, "stage_sequence"),
    stageTypeKey: nonNull(row.stageTypeKey, "stage_type_key"),
    parentStageId: row.parentStageId,
    turnSequence: nonNull(row.turnSequence, "turn_sequence"),
    participantId: nonNull(row.participantId, "participant_id"),
    participantName: nonNull(row.participantName, "participant_name"),
    participantTypeKey: nonNull(row.participantTypeKey, "participant_type_key"),
    turnTotalScore: nonNull(row.turnTotalScore, "turn_total_score"),
    dartNumber: row.dartNumber,
    intendedTargetNumber: row.intendedTargetNumber,
    intendedZoneKey: row.intendedZoneKey as DartZoneKey | null,
    hitTargetNumber: row.hitTargetNumber,
    hitZoneKey: row.hitZoneKey as DartZoneKey | null,
    score: row.score,
    locationX: row.locationX === null ? null : Number(row.locationX),
    locationY: row.locationY === null ? null : Number(row.locationY),
    kept: nonNull(row.kept, "kept"),
    declaredResultKey: row.declaredResultKey as DartDeclarationKey | null,
    ...pickedOf(row.pickedNumbers),
  };
}

/** The bucket window's two columns as a typed row. */
function mapBucketColumns(row: BucketColumns) {
  return {
    bucketStart: nonNull(row.bucketStart, "bucket_start"),
    bucketEnd: nonNull(row.bucketEnd, "bucket_end"),
  };
}

function mapStepFoldRow(
  row: ReplayFoldColumns & {
    completedAt: string | null;
    exerciseRulesetVersionKey: string | null;
    configuration: unknown;
  },
): StepFoldSession {
  return {
    ...mapReplayFoldColumns(row),
    completedAt: nonNull(row.completedAt, "completed_at"),
    exerciseRulesetVersionKey: row.exerciseRulesetVersionKey,
    configuration: row.configuration as Record<string, unknown> | null,
  };
}

const STEP_FOLD_COLUMNS = {
  sessionId: vGameReplay.sessionId,
  completedAt: vStatsRoutineStepFacts.completedAt,
  exerciseRulesetVersionKey: vStatsRoutineStepFacts.exerciseRulesetVersionKey,
  configuration: vStatsRoutineStepFacts.configuration,
  ...REPLAY_TURN_COLUMNS,
};

/**
 * `v_game_replay` joined to `v_stats_routine_step_facts` on `session_id`,
 * scoped to one step (D372 decision 8) -- the input to the
 * server-side `step-result` fold, which rebuilds each session's exercise
 * engine from these facts (`stageSequence`/`stageTypeKey`/`parentStageId`
 * carry `v_game_replay`'s own stage columns, so the fold replays each
 * session's real stage tree rather than inventing one), each row carrying
 * the bucket its own session's `completed_at` falls in, exactly like
 * `findX01FoldRows`. Ordered by session, stage sequence, turn and dart;
 * `foldStepResult` re-sorts each session into stage pre-order, since a root
 * and its first child share a stage sequence.
 */
export async function findStepFoldRows(
  db: Db,
  q: StepScope & { bucket: Bucket; tz: string | undefined },
): Promise<StepFoldBucketRow[]> {
  const whereClause = and(...stepScopeConditions(q));
  const order = [
    vGameReplay.sessionId,
    vGameReplay.stageSequence,
    vGameReplay.turnSequence,
    vGameReplay.dartNumber,
  ] as const;

  const window = bucketWindow(vStatsRoutineStepFacts.completedAt, q);

  const rows = await db
    .select({
      ...STEP_FOLD_COLUMNS,
      ...window.columns,
    })
    .from(vGameReplay)
    .innerJoin(
      vStatsRoutineStepFacts,
      eq(vGameReplay.sessionId, vStatsRoutineStepFacts.sessionId),
    )
    .where(whereClause)
    .orderBy(...order);
  return rows.map((row) => ({
    ...mapStepFoldRow(row),
    ...mapBucketColumns(row),
  }));
}

/**
 * Every `v_game_replay` dart, every participant's, of the requesting
 * player's own sessions `sessionScopeWhere` selects on
 * `v_stats_session_facts`, each row carrying its session's snapshot and the
 * bucket its `completed_at` falls in. Ordered by session, stage sequence,
 * turn and dart; `sessionFactsOf` re-sorts each session into stage
 * pre-order.
 */
export async function findReplayFoldRows(
  db: Db,
  q: SessionScope & { bucket: Bucket; tz: string | undefined },
): Promise<ReplayFoldRow[]> {
  const window = bucketWindow(vStatsSessionFacts.completedAt, q);
  const rows = await db
    .select({
      ...REPLAY_FOLD_COLUMNS,
      gameTypeKey: vStatsSessionFacts.gameTypeKey,
      rulesetVersionKey: vStatsSessionFacts.rulesetVersionKey,
      configuration: vStatsSessionFacts.configuration,
      ...window.columns,
    })
    .from(vGameReplay)
    .innerJoin(
      vStatsSessionFacts,
      eq(vGameReplay.sessionId, vStatsSessionFacts.sessionId),
    )
    .where(and(sessionScopeWhere(q), eq(vGameReplay.playerId, q.playerId)))
    .orderBy(
      vGameReplay.sessionId,
      vGameReplay.stageSequence,
      vGameReplay.turnSequence,
      vGameReplay.dartNumber,
    );
  return rows.map((row) => ({
    ...mapReplayFoldColumns(row),
    ...mapBucketColumns(row),
    gameTypeKey: nonNull(row.gameTypeKey, "game_type_key"),
    rulesetVersionKey: nonNull(row.rulesetVersionKey, "ruleset_version_key"),
    configuration: row.configuration as Record<string, unknown> | null,
  }));
}

/**
 * The `dart_count` sum over `v_stats_routine_step_facts` for one step scope
 * (D372 decision 8, mirroring `findScopeDartCount`): the fold bound
 * `MAX_FOLD_DARTS` gates against this before the `step-result` section reads
 * `findStepFoldRows`.
 */
export async function findStepScopeDartCount(
  db: Db,
  q: StepScope,
): Promise<number> {
  const [row] = await db
    .select({
      dartCount: sql<string>`coalesce(sum(${vStatsRoutineStepFacts.dartCount}), 0)::integer`,
    })
    .from(vStatsRoutineStepFacts)
    .where(and(...stepScopeConditions(q)));

  return Number(nonNull(row?.dartCount ?? null, "dart_count"));
}

/** The game steps whose checkouts feed the preferred double. */
const CHECKOUT_GAME_TYPES = [
  "501",
  "TUOD",
  "ONE_TWENTY_ONE",
] as const satisfies readonly GameTypeKey[];

/** The player's finished, board-entered routine steps. */
function routineBoardStepConditions(playerId: string): SQL[] {
  return [
    eq(vStatsRoutineStepFacts.playerId, playerId),
    eq(vStatsRoutineStepFacts.inputModeKey, "VISUAL_BOARD"),
    inArray(vStatsRoutineStepFacts.statusKey, ["COMPLETED", "ABANDONED"]),
  ];
}

/** Darts the player aimed at a double inside a routine; Halve-It stores a double without its number, which no double can be read from. */
function routineDoubleWhere(playerId: string): SQL | undefined {
  return and(
    ...routineBoardStepConditions(playerId),
    eq(vGameReplay.playerId, playerId),
    eq(vGameReplay.intendedZoneKey, "DOUBLE"),
    isNotNull(vGameReplay.intendedTargetNumber),
    isNotNull(vGameReplay.dartNumber),
  );
}

/** Whether a dart hit the double it was aimed at. */
const doubleHitExpr = sql<boolean>`coalesce(${vGameReplay.hitZoneKey} = 'DOUBLE' and ${vGameReplay.hitTargetNumber} = ${vGameReplay.intendedTargetNumber}, false)`;

/**
 * Routine darts at doubles counted per double, dart in the visit and
 * outcome; `radii` are the double ring's edges in millimetres. Groups by
 * select position: re-binding the radii in the GROUP BY would not match the
 * SELECT's own parameters (42803).
 */
export async function findRoutineDoubleCounts(
  db: Db,
  playerId: string,
  radii: { inner: number; outer: number },
): Promise<DoubleCountRow[]> {
  const distance = sql`sqrt(${vGameReplay.locationX} * ${vGameReplay.locationX} + ${vGameReplay.locationY} * ${vGameReplay.locationY})`;
  const outcome = sql<DoubleOutcome>`case when ${doubleHitExpr} then 'HIT' when ${distance} < ${radii.inner}::numeric then 'INSIDE' when ${distance} > ${radii.outer}::numeric then 'OUTSIDE' else 'OTHER' end`;
  const rows = await db
    .select({
      intendedTargetNumber: vGameReplay.intendedTargetNumber,
      dartNumber: vGameReplay.dartNumber,
      outcome,
      darts: count(),
    })
    .from(vGameReplay)
    .innerJoin(
      vStatsRoutineStepFacts,
      eq(vGameReplay.sessionId, vStatsRoutineStepFacts.sessionId),
    )
    .where(routineDoubleWhere(playerId))
    .groupBy(sql`1`, sql`2`, sql`3`);
  return rows.map((row) => ({
    intendedTargetNumber: nonNull(
      row.intendedTargetNumber,
      "intended_target_number",
    ),
    dartNumber: nonNull(row.dartNumber, "dart_number"),
    outcome: row.outcome,
    darts: Number(row.darts),
  }));
}

/** Routine darts from the last one thrown to the first. */
const NEWEST_ROUTINE_DARTS = [
  desc(vStatsRoutineStepFacts.completedAt),
  desc(vGameReplay.sessionId),
  desc(vGameReplay.stageSequence),
  desc(vGameReplay.turnSequence),
  desc(vGameReplay.dartNumber),
];

/** The player's latest `limit` routine darts at doubles, newest first. */
export async function findLatestRoutineDoubleDarts(
  db: Db,
  playerId: string,
  limit: number,
): Promise<DoubleDartRow[]> {
  const rows = await db
    .select({
      intendedTargetNumber: vGameReplay.intendedTargetNumber,
      hit: doubleHitExpr,
      locationX: vGameReplay.locationX,
      locationY: vGameReplay.locationY,
    })
    .from(vGameReplay)
    .innerJoin(
      vStatsRoutineStepFacts,
      eq(vGameReplay.sessionId, vStatsRoutineStepFacts.sessionId),
    )
    .where(routineDoubleWhere(playerId))
    .orderBy(...NEWEST_ROUTINE_DARTS)
    .limit(limit);
  return rows.map((row) => ({
    intendedTargetNumber: nonNull(
      row.intendedTargetNumber,
      "intended_target_number",
    ),
    hit: row.hit,
    locationX: landingOf(row.locationX),
    locationY: landingOf(row.locationY),
  }));
}

/** The player's latest `limit` darts in routine steps of the `exercises`, newest first; a dart without an aimed number is left out. */
export async function findRoutineSwitchingDarts(
  db: Db,
  playerId: string,
  exercises: readonly SwitchingExerciseKey[],
  limit: number,
): Promise<SwitchingDartRow[]> {
  const rows = await db
    .select({
      exerciseTypeKey: vStatsRoutineStepFacts.exerciseTypeKey,
      visitKey: sql<string>`concat_ws(':', ${vGameReplay.stageId}, ${vGameReplay.turnSequence})`,
      dartNumber: vGameReplay.dartNumber,
      intendedTargetNumber: vGameReplay.intendedTargetNumber,
      intendedZoneKey: vGameReplay.intendedZoneKey,
      hitTargetNumber: vGameReplay.hitTargetNumber,
      hitZoneKey: vGameReplay.hitZoneKey,
      locationX: vGameReplay.locationX,
      locationY: vGameReplay.locationY,
    })
    .from(vGameReplay)
    .innerJoin(
      vStatsRoutineStepFacts,
      eq(vGameReplay.sessionId, vStatsRoutineStepFacts.sessionId),
    )
    .where(
      and(
        ...routineBoardStepConditions(playerId),
        eq(vGameReplay.playerId, playerId),
        inArray(vStatsRoutineStepFacts.exerciseTypeKey, [...exercises]),
        isNotNull(vGameReplay.intendedTargetNumber),
        isNotNull(vGameReplay.dartNumber),
      ),
    )
    .orderBy(...NEWEST_ROUTINE_DARTS)
    .limit(limit);
  return rows.map((row) => ({
    exerciseTypeKey: row.exerciseTypeKey as SwitchingExerciseKey,
    visitKey: row.visitKey,
    dartNumber: nonNull(row.dartNumber, "dart_number"),
    intendedTargetNumber: nonNull(
      row.intendedTargetNumber,
      "intended_target_number",
    ),
    intendedZoneKey: row.intendedZoneKey as DartZoneKey | null,
    hitTargetNumber: row.hitTargetNumber,
    hitZoneKey: nonNull(row.hitZoneKey, "hit_zone_key") as DartZoneKey,
    locationX: landingOf(row.locationX),
    locationY: landingOf(row.locationY),
  }));
}

/**
 * The player's latest routine steps that play checkouts, 501, 121 and Ten
 * Up One Down apart from the exercises of `exerciseRulesets`, as long as
 * their darts together stay within `maxDarts`.
 */
export async function findRoutineCheckoutSessionIds(
  db: Db,
  playerId: string,
  exerciseRulesets: readonly ExerciseRulesetVersionKey[],
  maxDarts: number,
): Promise<RoutineCheckoutSessions> {
  const running = db
    .select({
      sessionId: vStatsRoutineStepFacts.sessionId,
      gameTypeKey: vStatsRoutineStepFacts.gameTypeKey,
      runningDarts:
        sql<number>`sum(${vStatsRoutineStepFacts.dartCount}) over (order by ${vStatsRoutineStepFacts.completedAt} desc, ${vStatsRoutineStepFacts.sessionId} desc)`.as(
          "running_darts",
        ),
    })
    .from(vStatsRoutineStepFacts)
    .where(
      and(
        ...routineBoardStepConditions(playerId),
        or(
          inArray(vStatsRoutineStepFacts.gameTypeKey, [...CHECKOUT_GAME_TYPES]),
          inArray(vStatsRoutineStepFacts.exerciseRulesetVersionKey, [
            ...exerciseRulesets,
          ]),
        ),
      ),
    )
    .as("checkout_steps");
  const rows = await db
    .select({
      sessionId: running.sessionId,
      gameTypeKey: running.gameTypeKey,
    })
    .from(running)
    .where(lte(running.runningDarts, maxDarts));
  const idsOf = (steps: typeof rows) =>
    steps.map((step) => nonNull(step.sessionId, "session_id"));
  return {
    x01: idsOf(rows.filter((row) => row.gameTypeKey !== null)),
    exercise: idsOf(rows.filter((row) => row.gameTypeKey === null)),
  };
}

/** The named routine steps' darts as `findStepFoldRows` reads them, without a bucket; no ids, no query. */
export async function findStepRowsOfSessions(
  db: Db,
  playerId: string,
  sessionIds: readonly string[],
): Promise<StepFoldSession[]> {
  if (sessionIds.length === 0) return [];
  const rows = await db
    .select(STEP_FOLD_COLUMNS)
    .from(vGameReplay)
    .innerJoin(
      vStatsRoutineStepFacts,
      eq(vGameReplay.sessionId, vStatsRoutineStepFacts.sessionId),
    )
    .where(
      and(
        eq(vStatsRoutineStepFacts.playerId, playerId),
        eq(vGameReplay.playerId, playerId),
        inArray(vGameReplay.sessionId, [...sessionIds]),
      ),
    )
    .orderBy(
      vGameReplay.sessionId,
      vGameReplay.stageSequence,
      vGameReplay.turnSequence,
      vGameReplay.dartNumber,
    );
  return rows.map(mapStepFoldRow);
}
