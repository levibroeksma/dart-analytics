import { generateDrawSeed, generateId } from "@lib/id";
import { getDb, withTransaction } from "@db/client";
import {
  findActiveSessionForExerciseType,
  findActiveSessionForGameType,
  findCaptureModeId,
  findExerciseRulesetVersionId,
  findExerciseTypeId,
  findGameStatusId,
  findGameTypeAndRuleset,
  findInputModeId,
  findParticipantTypeId,
  findPlayerDisplayName,
  insertExerciseSessionRecord,
} from "@repositories/session.repository";
import {
  closeOpenStepSessions,
  findActivityConfiguration,
  findActivityStatus,
  findCompletedStepSequenceNumbers,
  findOpenTrainingActivity,
  findRoutineTemplateSteps,
  findTrainingCompletions,
  insertTrainingActivity,
  updateActivityStatusRecord,
} from "@repositories/training-session.repository";
import type { RoutineStepTemplateRow } from "@repositories/interfaces";
import { isActiveSessionConflict } from "@services/session/active-guard";
import { getExerciseRulesetValidator } from "./exercise-rulesets/registry";
import { getRulesetValidator } from "./rulesets/registry";
import {
  GAME_NOT_ROUTINE_ELIGIBLE,
  ROUTINE_CAPTURE_MODE_KEY,
  ROUTINE_INPUT_MODE_KEY,
  routineGameStepHook,
} from "./routines/game-step";
import type {
  RoutineGameStepHook,
  ResumeTrainingResult,
  ServiceResult,
  StartTrainingResult,
  StartTrainingStepResult,
  TrainingCompletion,
  TrainingStepResolved,
} from "./types";

/**
 * The exercise type whose steps run a game engine. Such a step pins a game
 * ruleset version on its session and has no exercise ruleset at all, so it is
 * the one step kind `stepConfigurationIssues` has no validator to apply.
 */
const GAME_EXERCISE_TYPE_KEY = "GAME";
/** Exercise types whose scores or targets are drawn from a seed the server mints per run. */
const SEEDED_EXERCISE_TYPE_KEYS: ReadonlySet<string> = new Set([
  "RANDOM_CHECKOUT",
  "DOUBLE_DOWN",
  "RANDOM_TARGETS",
]);

function durationSecondsFor(
  durationTypeKey: string,
  durationValue: number,
): number {
  return durationTypeKey === "MINUTES" ? durationValue * 60 : durationValue;
}

/**
 * The template's `default_configuration` under the step's own overrides — what
 * the step's exercise ruleset validates, before any derived field is added to
 * it.
 */
function mergedConfiguration(
  row: RoutineStepTemplateRow,
): Record<string, unknown> {
  return {
    ...(row.defaultConfiguration as Record<string, unknown> | null),
    ...(row.stepConfiguration as Record<string, unknown> | null),
  };
}

/**
 * A GAME step reads its timed length from `duration_type`/`duration_value`,
 * each ruleset's own way; a routine step's own minutes win over the template
 * default (D321 §3.5).
 */
function injectGameStepDuration(
  row: RoutineStepTemplateRow,
  configuration: Record<string, unknown>,
): void {
  if (row.durationTypeKey !== "MINUTES") return;
  routineGameStepHook(row.gameRulesetVersionKey)?.applyStepDuration(
    configuration,
    row.durationValue,
  );
}

/**
 * A seeded step's draw seed (Random Checkout, Double Down) is minted per run and overwrites any
 * template or step value, so no saved routine can fix the draws (D424).
 */
function injectDrawSeed(
  row: RoutineStepTemplateRow,
  configuration: Record<string, unknown>,
): void {
  if (!SEEDED_EXERCISE_TYPE_KEYS.has(row.exerciseTypeKey)) return;
  configuration.drawSeed = generateDrawSeed();
}

/**
 * The step's configuration issues, or undefined when it validates. A GAME
 * step validates against its own pinned, routine-eligible ruleset under the
 * routine capture pair (issue #392); a ruleset with no timed mode is not
 * eligible at all, whatever the template says.
 *
 * A non-game step that resolves no validator is itself an issue. That is the
 * assertion migration `0035` deliberately left out of the schema: a template
 * whose `exercise_ruleset_version_id` was never backfilled fails here, loudly,
 * instead of reaching the snapshot with an unvalidatable configuration.
 */
function stepConfigurationIssues(
  row: RoutineStepTemplateRow,
  configuration: Record<string, unknown>,
): unknown[] | undefined {
  if (row.exerciseTypeKey === GAME_EXERCISE_TYPE_KEY) {
    const hook = routineGameStepHook(row.gameRulesetVersionKey);
    if (!hook) return [GAME_NOT_ROUTINE_ELIGIBLE];
    const validator = getRulesetValidator(hook.rulesetVersionKey);
    if (!validator) {
      return [`no ruleset validator for ${hook.rulesetVersionKey}`];
    }
    const result = validator.validateConfig({
      config: configuration,
      captureModeKey: ROUTINE_CAPTURE_MODE_KEY,
      inputModeKey: ROUTINE_INPUT_MODE_KEY,
    });
    return result.valid ? undefined : (result.issues as unknown[]);
  }

  const validator = row.exerciseRulesetVersionKey
    ? getExerciseRulesetValidator(row.exerciseRulesetVersionKey)
    : undefined;
  if (!validator) {
    return [
      `no exercise ruleset validator for ${row.exerciseRulesetVersionKey ?? "an unpinned ruleset version"}`,
    ];
  }

  const result = validator.validateConfig({ config: configuration });
  return result.ok ? undefined : result.issues;
}

function resolveStep(
  row: RoutineStepTemplateRow,
  configuration: Record<string, unknown>,
): TrainingStepResolved {
  const durationSeconds = durationSecondsFor(
    row.durationTypeKey,
    row.durationValue,
  );
  if (row.exerciseTypeKey === "WARM_UP") {
    configuration.stepDurationSeconds = durationSeconds;
  }
  return {
    sequenceNumber: row.sequenceNumber,
    exerciseTypeKey:
      row.exerciseTypeKey as TrainingStepResolved["exerciseTypeKey"],
    exerciseRulesetVersionKey: row.exerciseRulesetVersionKey,
    gameTypeKey: row.gameTypeKey,
    gameRulesetVersionKey: row.gameRulesetVersionKey,
    durationSeconds,
    configuration,
  };
}

/**
 * `"game not routine-eligible"` only when every collected step failed for
 * that single reason — a batch mixing it with any other issue still reads as
 * ordinary invalid configuration.
 */
function invalidReason(
  invalid: { sequenceNumber: number; issues: unknown[] }[],
): string {
  const allIneligible = invalid.every(
    (entry) =>
      entry.issues.length === 1 &&
      entry.issues[0] === GAME_NOT_ROUTINE_ELIGIBLE,
  );
  return allIneligible
    ? GAME_NOT_ROUTINE_ELIGIBLE
    : "invalid step configuration";
}

/** The `INTERNAL_ERROR` result for a lookup row the seeds should have provided. */
function referenceDataMissing() {
  return {
    ok: false as const,
    code: "INTERNAL_ERROR" as const,
    details: { reason: "reference data missing" },
  };
}

/** The `SESSION_ALREADY_ACTIVE` result naming the player's open training activity. */
function openActivityFailure(open: {
  activityId: string;
  startedAt: string;
  routineName: string;
}) {
  return {
    ok: false as const,
    code: "SESSION_ALREADY_ACTIVE" as const,
    details: {
      activityId: open.activityId,
      startedAt: open.startedAt,
      routineName: open.routineName,
    },
  };
}

/** Resolves every template step to its merged configuration and collects the steps whose configuration is invalid. */
function resolveTrainingSteps(rows: RoutineStepTemplateRow[]) {
  const steps: TrainingStepResolved[] = [];
  const invalid: { sequenceNumber: number; issues: unknown[] }[] = [];
  for (const row of rows) {
    const configuration = mergedConfiguration(row);
    injectGameStepDuration(row, configuration);
    injectDrawSeed(row, configuration);
    const issues = stepConfigurationIssues(row, configuration);
    if (issues) invalid.push({ sequenceNumber: row.sequenceNumber, issues });
    steps.push(resolveStep(row, configuration));
  }
  return { steps, invalid };
}

/**
 * Inserts the training activity unless the player already has an open one,
 * in one transaction; returns the open activity when there is one.
 */
function insertActivityUnlessOpen(
  activity: Omit<
    Parameters<typeof insertTrainingActivity>[1],
    "configurationId"
  >,
) {
  return withTransaction(async (tx) => {
    const existing = await findOpenTrainingActivity(tx, activity.playerId);
    if (existing) return existing;
    await insertTrainingActivity(tx, {
      ...activity,
      configurationId: generateId(),
    });
    return undefined;
  });
}

/**
 * Starts a routine unless the player already has one open, in which case the
 * answer is `SESSION_ALREADY_ACTIVE` naming it so the player can resume or
 * abandon it. The check and the insert share a transaction, but nothing at
 * the database enforces the rule, so two simultaneous starts can still both
 * pass.
 */
export async function startTraining(
  playerId: string,
  routineTemplateId: string,
): Promise<ServiceResult<StartTrainingResult>> {
  const db = getDb();
  const resolved = await findRoutineTemplateSteps(
    db,
    routineTemplateId,
    playerId,
  );
  if (!resolved) {
    return {
      ok: false,
      code: "VALIDATION_FAILED",
      details: { reason: "unknown routineTemplateId" },
    };
  }

  const activeStatusId = await findGameStatusId(db, "ACTIVE");
  if (!activeStatusId) {
    return referenceDataMissing();
  }

  const { steps, invalid } = resolveTrainingSteps(resolved.steps);
  if (invalid.length > 0) {
    return {
      ok: false,
      code: "VALIDATION_FAILED",
      details: { reason: invalidReason(invalid), steps: invalid },
    };
  }

  const activityId = generateId();
  const open = await insertActivityUnlessOpen({
    activityId,
    playerId,
    activeStatusId,
    configuration: {
      routineTemplateId: resolved.routineTemplateId,
      routineName: resolved.routineName,
      steps,
    },
  });
  if (open) return openActivityFailure(open);

  return {
    ok: true,
    data: {
      activityId,
      routineTemplateId: resolved.routineTemplateId,
      routineName: resolved.routineName,
      steps,
    },
  };
}

type Db = ReturnType<typeof getDb>;

type StepStartContext = {
  db: Db;
  playerId: string;
  activityId: string;
  sequenceNumber: number;
  step: TrainingStepResolved;
  activeStatusId: number;
  sessionId: string;
  participantId: string;
  displayName: string;
  participants: {
    id: string;
    participantTypeId: number;
    playerId: string;
    displayName: string;
  }[];
};

type GameStepStart = {
  hook: RoutineGameStepHook;
  gameTypeKey: string;
  exerciseTypeId: string;
  gameTypeId: string;
  rulesetVersionId: string;
  captureModeId: number;
  inputModeId: number;
};

/**
 * Everything a GAME step's session row is written from, resolved in one pass:
 * the hook the step's pinned ruleset version maps to, and the reference-data
 * ids the insert takes. A step whose ruleset resolves no hook, or that names
 * no game at all, is not routine-eligible and fails here rather than at the
 * insert.
 */
async function resolveGameStepStart(
  db: Db,
  step: TrainingStepResolved,
): Promise<ServiceResult<GameStepStart>> {
  const hook = routineGameStepHook(step.gameRulesetVersionKey ?? null);
  if (!hook || !step.gameTypeKey) {
    return {
      ok: false,
      code: "VALIDATION_FAILED",
      details: { reason: GAME_NOT_ROUTINE_ELIGIBLE },
    };
  }
  const exerciseTypeId = await findExerciseTypeId(db, GAME_EXERCISE_TYPE_KEY);
  const gameLookup = await findGameTypeAndRuleset(
    db,
    step.gameTypeKey,
    hook.rulesetVersionKey,
  );
  const captureModeId = await findCaptureModeId(db, ROUTINE_CAPTURE_MODE_KEY);
  const inputModeId = await findInputModeId(db, ROUTINE_INPUT_MODE_KEY);
  if (!exerciseTypeId || !gameLookup || !captureModeId || !inputModeId) {
    return referenceDataMissing();
  }
  return {
    ok: true,
    data: {
      hook,
      gameTypeKey: step.gameTypeKey,
      exerciseTypeId,
      gameTypeId: gameLookup.gameTypeId,
      rulesetVersionId: gameLookup.rulesetVersionId,
      captureModeId,
      inputModeId,
    },
  };
}

async function startGameStep(
  ctx: StepStartContext,
): Promise<ServiceResult<StartTrainingStepResult>> {
  const { db, playerId, activityId, sequenceNumber, step } = ctx;
  const resolved = await resolveGameStepStart(db, step);
  if (!resolved.ok) return resolved;
  const { hook, gameTypeKey, ...refs } = resolved.data;
  try {
    await withTransaction((tx) =>
      insertExerciseSessionRecord(tx, {
        activityId,
        sessionId: ctx.sessionId,
        configurationId: generateId(),
        participants: ctx.participants,
        playerId,
        gameTypeId: refs.gameTypeId,
        rulesetVersionId: refs.rulesetVersionId,
        captureModeId: refs.captureModeId,
        inputModeId: refs.inputModeId,
        activeStatusId: ctx.activeStatusId,
        exerciseTypeId: refs.exerciseTypeId,
        routineStepSequenceNumber: sequenceNumber,
        configuration: step.configuration,
      }),
    );
  } catch (error) {
    if (!isActiveSessionConflict(error)) throw error;
    return resolveActiveSessionConflict(db, playerId, refs.gameTypeId);
  }
  return {
    ok: true,
    data: {
      sessionId: ctx.sessionId,
      exerciseTypeKey: GAME_EXERCISE_TYPE_KEY,
      configuration: step.configuration,
      participant: { ref: ctx.participantId, displayName: ctx.displayName },
      gameTypeKey,
      rulesetVersionKey: hook.rulesetVersionKey,
      captureModeKey: ROUTINE_CAPTURE_MODE_KEY,
      inputModeKey: ROUTINE_INPUT_MODE_KEY,
    },
  };
}

async function resolveActiveSessionConflict(
  db: Db,
  playerId: string,
  gameTypeId: string,
): Promise<ServiceResult<StartTrainingStepResult>> {
  const active = await findActiveSessionForGameType(db, playerId, gameTypeId);
  return active
    ? {
        ok: false,
        code: "SESSION_ALREADY_ACTIVE",
        details: { sessionId: active.sessionId, startedAt: active.startedAt },
      }
    : {
        ok: false,
        code: "INTERNAL_ERROR",
        details: { reason: "conflict with no active row" },
      };
}

async function resolveActiveExerciseConflict(
  db: Db,
  playerId: string,
  exerciseTypeId: string,
): Promise<ServiceResult<StartTrainingStepResult>> {
  const active = await findActiveSessionForExerciseType(
    db,
    playerId,
    exerciseTypeId,
  );
  return active
    ? {
        ok: false,
        code: "SESSION_ALREADY_ACTIVE",
        details: { sessionId: active.sessionId, startedAt: active.startedAt },
      }
    : {
        ok: false,
        code: "INTERNAL_ERROR",
        details: { reason: "conflict with no active row" },
      };
}

/**
 * The capture pair a dart-throwing exercise step records under. Every
 * exercise in `DART_EXERCISE_TYPE_KEYS` captures every dart on the visual
 * board, exactly as an `ANALYTICS` + `VISUAL_BOARD` game does, and
 * `exercise_sessions` stores the pair as both-or-neither (`chk_exercise_sessions_capture_pair`, migration
 * `0029`). Warm-Up throws no recorded dart, so it keeps the NULL pair.
 */
const DART_EXERCISE_CAPTURE_MODE_KEY = "ANALYTICS";
const DART_EXERCISE_INPUT_MODE_KEY = "VISUAL_BOARD";

const DART_EXERCISE_TYPE_KEYS = new Set([
  "SWITCHING",
  "DOUBLE_PATTERN",
  "TARGET_SCORING",
  "SCORE_THRESHOLD",
  "BULLSEYE_CHECKOUT",
  "BULL_UP",
  "CHECKOUT_SEQUENCE",
  "RANDOM_CHECKOUT",
  "HIT_COUNT",
  "SWITCHBLADE",
  "DOUBLES_LOCK",
  "HALVE_IT",
  "DOUBLES_SNAKES_LADDERS",
  "VISIT_PATH",
  "DOUBLES_COUNTDOWN",
  "MARKS_TO_CLOSE",
  "BULL_RUN",
  "CHECKOUT_PYRAMID",
  "SETUP_FINISH",
  "HALVING_DOUBLES",
  "CHECKOUT_TIERS",
  "JDC_CHALLENGE",
  "CLOSE_SEQUENCE",
  "EXACT_TOTAL",
  "CRICKET_NUMBERS",
  "DOUBLE_DOWN",
  "RANDOM_TARGETS",
]);

type NonGameReferences = {
  exerciseTypeId: string;
  exerciseRulesetVersionId?: string;
  captureModeId?: number;
  inputModeId?: number;
};

/**
 * Reference ids a non-game step's session row needs. Returns undefined when any
 * required id is missing: the capture pair is required exactly for the exercise
 * types that record darts (`chk_exercise_sessions_capture_pair`, migration
 * `0029`).
 */
async function resolveNonGameReferences(
  db: Db,
  step: TrainingStepResolved,
): Promise<NonGameReferences | undefined> {
  const exerciseTypeId = await findExerciseTypeId(db, step.exerciseTypeKey);
  if (!exerciseTypeId) return undefined;

  const exerciseRulesetVersionId = step.exerciseRulesetVersionKey
    ? await findExerciseRulesetVersionId(db, step.exerciseRulesetVersionKey)
    : undefined;
  if (!DART_EXERCISE_TYPE_KEYS.has(step.exerciseTypeKey)) {
    return { exerciseTypeId, exerciseRulesetVersionId };
  }

  const captureModeId = await findCaptureModeId(
    db,
    DART_EXERCISE_CAPTURE_MODE_KEY,
  );
  const inputModeId = await findInputModeId(db, DART_EXERCISE_INPUT_MODE_KEY);
  if (!captureModeId || !inputModeId) return undefined;
  return {
    exerciseTypeId,
    exerciseRulesetVersionId,
    captureModeId,
    inputModeId,
  };
}

async function startNonGameStep(
  ctx: StepStartContext,
): Promise<ServiceResult<StartTrainingStepResult>> {
  const { db, step } = ctx;
  const refs = await resolveNonGameReferences(db, step);
  if (!refs) {
    return referenceDataMissing();
  }
  try {
    await withTransaction((tx) =>
      insertExerciseSessionRecord(tx, {
        activityId: ctx.activityId,
        sessionId: ctx.sessionId,
        configurationId: generateId(),
        participants: ctx.participants,
        playerId: ctx.playerId,
        activeStatusId: ctx.activeStatusId,
        captureModeId: refs.captureModeId,
        inputModeId: refs.inputModeId,
        exerciseTypeId: refs.exerciseTypeId,
        exerciseRulesetVersionId: refs.exerciseRulesetVersionId,
        routineStepSequenceNumber: ctx.sequenceNumber,
        configuration: step.configuration,
      }),
    );
  } catch (error) {
    if (!isActiveSessionConflict(error)) throw error;
    return resolveActiveExerciseConflict(db, ctx.playerId, refs.exerciseTypeId);
  }

  return {
    ok: true,
    data: {
      sessionId: ctx.sessionId,
      exerciseTypeKey: step.exerciseTypeKey,
      configuration: step.configuration,
      participant: { ref: ctx.participantId, displayName: ctx.displayName },
    },
  };
}

/** The step-start context: fresh participant and session ids and the player's one seat. */
function buildStepStartContext(
  base: Pick<
    StepStartContext,
    | "db"
    | "playerId"
    | "activityId"
    | "sequenceNumber"
    | "step"
    | "activeStatusId"
  >,
  player: { playerParticipantTypeId: number; displayName: string },
): StepStartContext {
  const participantId = generateId();
  return {
    ...base,
    sessionId: generateId(),
    participantId,
    displayName: player.displayName,
    participants: [
      {
        id: participantId,
        participantTypeId: player.playerParticipantTypeId,
        playerId: base.playerId,
        displayName: player.displayName,
      },
    ],
  };
}

export async function startTrainingStep(
  playerId: string,
  activityId: string,
  sequenceNumber: number,
): Promise<ServiceResult<StartTrainingStepResult>> {
  const db = getDb();
  const snapshot = await findActivityConfiguration(db, activityId, playerId);
  if (!snapshot) {
    return {
      ok: false,
      code: "SESSION_OWNERSHIP_MISMATCH",
      details: { activityId },
    };
  }

  const step = (snapshot.steps as TrainingStepResolved[] | undefined)?.find(
    (candidate) => candidate.sequenceNumber === sequenceNumber,
  );
  if (!step) {
    return {
      ok: false,
      code: "VALIDATION_FAILED",
      details: { reason: "unknown sequenceNumber" },
    };
  }

  const activeStatusId = await findGameStatusId(db, "ACTIVE");
  const playerParticipantTypeId = await findParticipantTypeId(db, "PLAYER");
  const displayName = await findPlayerDisplayName(db, playerId);
  if (!activeStatusId || !playerParticipantTypeId || !displayName) {
    return referenceDataMissing();
  }

  const ctx = buildStepStartContext(
    { db, playerId, activityId, sequenceNumber, step, activeStatusId },
    { playerParticipantTypeId, displayName },
  );

  return step.exerciseTypeKey === GAME_EXERCISE_TYPE_KEY
    ? startGameStep(ctx)
    : startNonGameStep(ctx);
}

/**
 * Terminal transition for a training activity. The UPDATE itself carries the
 * "still ACTIVE" predicate, so a completed routine can never be re-transitioned
 * and lose its original `completed_at` (root `CLAUDE.md` § Hard Invariants).
 * Abandoning also closes the step sessions still open under the activity, in
 * the same transaction, so none is left to block the player's next start.
 */
async function transitionTrainingActivity(
  playerId: string,
  activityId: string,
  statusKey: "COMPLETED" | "ABANDONED",
): Promise<ServiceResult<{ activityId: string; completedAt: string }>> {
  const db = getDb();
  const statusId = await findGameStatusId(db, statusKey);
  const activeStatusId = await findGameStatusId(db, "ACTIVE");
  if (!statusId || !activeStatusId) {
    return referenceDataMissing();
  }
  const updated = await withTransaction(async (tx) => {
    const row = await updateActivityStatusRecord(tx, {
      activityId,
      playerId,
      statusId,
      expectedStatusId: activeStatusId,
    });
    if (row && statusKey === "ABANDONED") {
      await closeOpenStepSessions(tx, {
        activityId,
        abandonedStatusId: statusId,
      });
    }
    return row;
  });
  if (updated) return { ok: true, data: updated };

  const current = await findActivityStatus(db, activityId, playerId);
  if (!current) {
    return { ok: false, code: "NOT_FOUND", details: { activityId } };
  }
  return {
    ok: false,
    code: "SESSION_ALREADY_COMPLETED",
    details: { activityId },
  };
}

export async function completeTraining(
  playerId: string,
  activityId: string,
): Promise<ServiceResult<{ activityId: string; completedAt: string }>> {
  return transitionTrainingActivity(playerId, activityId, "COMPLETED");
}

export async function abandonTraining(
  playerId: string,
  activityId: string,
): Promise<ServiceResult<{ activityId: string; completedAt: string }>> {
  return transitionTrainingActivity(playerId, activityId, "ABANDONED");
}

/** How many steps, from the first, are finished before the first unfinished one. */
function countLeadingCompletedSteps(
  steps: TrainingStepResolved[],
  completedSequenceNumbers: number[],
): number {
  const finished = new Set(completedSequenceNumbers);
  const firstUnfinished = steps.findIndex(
    (step) => !finished.has(step.sequenceNumber),
  );
  return firstUnfinished === -1 ? steps.length : firstUnfinished;
}

/**
 * Reopens the caller's open routine at its first unfinished step. The step
 * session left half-played is abandoned, so that step starts fresh; the
 * steps already finished stay recorded. A routine whose every step already
 * finished is completed instead and reported fully done.
 */
export async function resumeTraining(
  playerId: string,
  activityId: string,
): Promise<ServiceResult<ResumeTrainingResult>> {
  const db = getDb();
  const snapshot = await findActivityConfiguration(db, activityId, playerId);
  if (!snapshot) {
    return {
      ok: false,
      code: "SESSION_OWNERSHIP_MISMATCH",
      details: { activityId },
    };
  }

  const activeStatusId = await findGameStatusId(db, "ACTIVE");
  const completedStatusId = await findGameStatusId(db, "COMPLETED");
  const abandonedStatusId = await findGameStatusId(db, "ABANDONED");
  if (!activeStatusId || !completedStatusId || !abandonedStatusId) {
    return referenceDataMissing();
  }

  const current = await findActivityStatus(db, activityId, playerId);
  if (current?.statusId !== activeStatusId) {
    return {
      ok: false,
      code: "SESSION_ALREADY_COMPLETED",
      details: { activityId },
    };
  }

  await withTransaction((tx) =>
    closeOpenStepSessions(tx, { activityId, abandonedStatusId }),
  );
  const steps = snapshot.steps as TrainingStepResolved[];
  const completedStepCount = countLeadingCompletedSteps(
    steps,
    await findCompletedStepSequenceNumbers(db, {
      activityId,
      completedStatusId,
    }),
  );
  if (completedStepCount === steps.length) {
    await transitionTrainingActivity(playerId, activityId, "COMPLETED");
  }

  return {
    ok: true,
    data: {
      activityId,
      routineTemplateId: snapshot.routineTemplateId,
      routineName: snapshot.routineName,
      steps,
      completedStepCount,
    },
  };
}

/**
 * The caller's completed trainings since `since`, newest first. The caller
 * picks the instant (e.g. its local midnight) — the server has no notion of
 * the player's day.
 */
export async function listTrainingCompletions(
  playerId: string,
  since: string,
): Promise<ServiceResult<{ items: TrainingCompletion[]; nextCursor: null }>> {
  const items = await findTrainingCompletions(getDb(), playerId, since);
  return { ok: true, data: { items, nextCursor: null } };
}
