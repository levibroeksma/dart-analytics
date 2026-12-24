import { getDb } from "@db/client";
import { generateBotSeed, generateId } from "@lib/id";
import {
  DEFAULT_BOT_LEVEL,
  supportsMode,
} from "@lib/game/rulesets/capabilities";
import { getRulesetValidator } from "./rulesets/registry";
import { exerciseRulesetWritesDarts } from "./exercise-rulesets/registry";
import {
  EMPTY_FACTS,
  summarizeProgress,
} from "@modules/game/session-progress.module";
import { snapshotOf } from "@modules/stats/x01-checkout-sessions.module";
import { matchesConstraintError } from "./db-errors";
import {
  composeSeatFacts,
  rejectSeatRequest,
  rejectSpeedSeats,
} from "./session-seats.service";
import {
  countTurnsForSession,
  findActiveSessions,
  findActiveSessionForGameType,
  findCaptureModeId,
  findConfigurationPresets,
  findConfigurationTemplate,
  findDartDeclarationIdMap,
  findDartZoneIdMap,
  findExerciseTypeId,
  findGameStatusId,
  findGameTypeAndRuleset,
  findIdempotencyRecord,
  findInputModeId,
  findParticipantTypeId,
  findPlayerDisplayName,
  findSessionConfiguration,
  findSessionParticipantIds,
  findSessionRow,
  findStageTypeIdMap,
  insertBatchRecords,
  insertSessionRecords,
  finishSessionRecords,
} from "@repositories/session.repository";
import type {
  CreateSessionRequestInput,
  EventsBatchRequestInput,
  UpdateSessionRequestInput,
} from "@routes/types";
import type { RulesetVersionKey } from "@lib/types";
import type {
  CreateSessionRecordsInput,
  SessionRow,
} from "@repositories/interfaces";
import type {
  AppendBatchResult,
  CreateSessionResult,
  SeatPlan,
  ServiceResult,
} from "./types";

/**
 * True when the error is the uq_sessions_single_active unique violation
 * (Postgres 23505 on that partial index), i.e. an active session for this
 * (player, game type) already exists.
 *
 * Walks the `cause` chain: drizzle wraps every query error in a
 * `DrizzleQueryError` whose own message is `Failed query: ...` and whose
 * `code`/`constraint` are undefined — the Postgres fields survive only on
 * `cause`. Reading the top-level error alone made a conflict look like an
 * unrelated throw, so it escaped to the middleware boundary as a 500
 * instead of SESSION_ALREADY_ACTIVE (issue #355).
 */
export function isActiveSessionConflict(error: unknown): boolean {
  return matchesConstraintError(error, {
    code: "23505",
    constraint: "uq_sessions_single_active",
  });
}

type CreateSessionLookups = {
  captureModeId: number;
  inputModeId: number;
  activeStatusId: number;
  playerParticipantTypeId: number;
  guestParticipantTypeId: number;
  dartbotParticipantTypeId: number;
  displayName: string;
  exerciseTypeId: string;
};

/** A `VALIDATION_FAILED` result carrying one reason. */
function validationFailed(reason: string) {
  return {
    ok: false as const,
    code: "VALIDATION_FAILED" as const,
    details: { reason },
  };
}

/** Loads lookup ids and player display metadata required to create a session. */
async function loadCreateSessionLookups(
  db: ReturnType<typeof getDb>,
  playerId: string,
  input: CreateSessionRequestInput,
): Promise<ServiceResult<CreateSessionLookups>> {
  const [
    captureModeId,
    inputModeId,
    activeStatusId,
    playerParticipantTypeId,
    guestParticipantTypeId,
    dartbotParticipantTypeId,
    displayName,
    exerciseTypeId,
  ] = await Promise.all([
    findCaptureModeId(db, input.captureModeKey),
    findInputModeId(db, input.inputModeKey),
    findGameStatusId(db, "ACTIVE"),
    findParticipantTypeId(db, "PLAYER"),
    findParticipantTypeId(db, "GUEST"),
    findParticipantTypeId(db, "DARTBOT"),
    findPlayerDisplayName(db, playerId),
    findExerciseTypeId(db, "GAME"),
  ]);
  if (!captureModeId) return validationFailed("unknown captureModeKey");
  if (!inputModeId) return validationFailed("unknown inputModeKey");
  if (
    !activeStatusId ||
    !playerParticipantTypeId ||
    !guestParticipantTypeId ||
    !dartbotParticipantTypeId ||
    !displayName ||
    !exerciseTypeId
  ) {
    return {
      ok: false,
      code: "INTERNAL_ERROR",
      details: { reason: "reference data missing" },
    };
  }

  return {
    ok: true,
    data: {
      captureModeId,
      inputModeId,
      activeStatusId,
      playerParticipantTypeId,
      guestParticipantTypeId,
      dartbotParticipantTypeId,
      displayName,
      exerciseTypeId,
    },
  };
}

/**
 * Resolves session configuration from a template ref or inline payload and
 * validates it against the ruleset.
 */
async function resolveSessionConfiguration(
  db: ReturnType<typeof getDb>,
  input: CreateSessionRequestInput,
  gameTypeId: string,
  playerId: string,
  validator: NonNullable<ReturnType<typeof getRulesetValidator>>,
): Promise<ServiceResult<{ config: Record<string, unknown> }>> {
  let rawConfig: unknown;
  if (input.config.source === "template") {
    const template = await findConfigurationTemplate(
      db,
      input.config.templateRef,
      gameTypeId,
      playerId,
    );
    if (!template)
      return {
        ok: false,
        code: "VALIDATION_FAILED",
        details: { reason: "unknown templateRef" },
      };
    rawConfig = {
      ...(template.configuration as Record<string, unknown>),
      ...(input.config.overrides ?? {}),
    };
  } else {
    rawConfig = input.config.config;
  }

  const validated = validator.validateConfig({
    config: rawConfig,
    captureModeKey: input.captureModeKey,
    inputModeKey: input.inputModeKey,
  });
  if (!validated.valid) {
    return {
      ok: false,
      code: "VALIDATION_FAILED",
      details: { issues: validated.issues },
    };
  }

  return { ok: true, data: { config: validated.config } };
}

/**
 * Inserts a new session row set, translating a unique-index race on
 * uq_sessions_single_active into SESSION_ALREADY_ACTIVE when another writer wins.
 */
async function insertSessionWithActiveGuard(
  db: ReturnType<typeof getDb>,
  params: Pick<
    Required<CreateSessionRecordsInput>,
    | "sessionId"
    | "participants"
    | "playerId"
    | "gameTypeId"
    | "rulesetVersionId"
    | "captureModeId"
    | "inputModeId"
    | "activeStatusId"
    | "exerciseTypeId"
  > & { configuration: Record<string, unknown> },
): Promise<ServiceResult<{ sessionId: string }>> {
  try {
    await insertSessionRecords({
      activityId: generateId(),
      sessionId: params.sessionId,
      configurationId: generateId(),
      participants: params.participants,
      playerId: params.playerId,
      gameTypeId: params.gameTypeId,
      rulesetVersionId: params.rulesetVersionId,
      captureModeId: params.captureModeId,
      inputModeId: params.inputModeId,
      activeStatusId: params.activeStatusId,
      exerciseTypeId: params.exerciseTypeId,
      configuration: params.configuration,
    });
  } catch (error) {
    if (!isActiveSessionConflict(error)) throw error;
    const active = await findActiveSessionForGameType(
      db,
      params.playerId,
      params.gameTypeId,
    );
    return active
      ? {
          ok: false,
          code: "SESSION_ALREADY_ACTIVE",
          details: {
            sessionId: active.sessionId,
            startedAt: active.startedAt,
          },
        }
      : { ok: false, code: "INTERNAL_ERROR" };
  }

  return { ok: true, data: { sessionId: params.sessionId } };
}

/**
 * The participant rows this session will own, in seat order. An omitted
 * `participants` field produces exactly one PLAYER seat — today's behaviour,
 * which is what keeps D61's "additive participants[]" promise literal and
 * leaves every un-wired engine working untouched.
 *
 * The PLAYER seat's display name is always the player's own row, and the
 * DARTBOT seat's is always the literal `"DartBot"` — never the request's:
 * migration `0005`'s CHECKs require exactly that for both. A DARTBOT seat
 * mints its own `seed` (`generateBotSeed`) and defaults its `level` to
 * `DEFAULT_BOT_LEVEL` when the request omits one.
 */
function buildSeatPlan(
  input: CreateSessionRequestInput,
  playerId: string,
  lookups: {
    playerParticipantTypeId: number;
    guestParticipantTypeId: number;
    dartbotParticipantTypeId: number;
    displayName: string;
  },
): SeatPlan[] {
  const requested = input.participants ?? [
    { participantTypeKey: "PLAYER" as const, sideKey: "A" },
  ];

  return requested.map((participant, index) => {
    const sideKey = participant.sideKey || String.fromCharCode(65 + index);
    const participantId = generateId();

    if (participant.participantTypeKey === "PLAYER") {
      return {
        participantId,
        participantTypeId: lookups.playerParticipantTypeId,
        playerId,
        displayName: lookups.displayName,
        sideKey,
      };
    }

    if (participant.participantTypeKey === "DARTBOT") {
      return {
        participantId,
        participantTypeId: lookups.dartbotParticipantTypeId,
        playerId: null,
        displayName: "DartBot",
        sideKey,
        dartbot: {
          level: participant.level ?? DEFAULT_BOT_LEVEL,
          seed: generateBotSeed(),
          levelSource: "MANUAL" as const,
        },
      };
    }

    return {
      participantId,
      participantTypeId: lookups.guestParticipantTypeId,
      playerId: null,
      displayName: (participant.displayName ?? "").trim(),
      sideKey,
    };
  });
}

/**
 * Resolves the game type, ruleset and validator a create request names and
 * checks its mode pair and seats, reporting the first failure.
 */
async function resolveCreateSessionRuleset(
  db: ReturnType<typeof getDb>,
  input: CreateSessionRequestInput,
) {
  const gameTypeRuleset = await findGameTypeAndRuleset(
    db,
    input.gameTypeKey,
    input.rulesetVersionKey,
  );
  if (!gameTypeRuleset) {
    return validationFailed(
      "unknown gameTypeKey/rulesetVersionKey combination",
    );
  }

  const validator = getRulesetValidator(input.rulesetVersionKey);
  if (!validator) {
    return validationFailed("no validator registered for rulesetVersionKey");
  }

  if (
    !supportsMode(
      input.rulesetVersionKey as RulesetVersionKey,
      input.captureModeKey,
      input.inputModeKey,
    )
  ) {
    return validationFailed(
      `${input.rulesetVersionKey} does not declare captureModeKey ${input.captureModeKey} + inputModeKey ${input.inputModeKey}`,
    );
  }

  const seatRejection = rejectSeatRequest(
    input.participants,
    input.rulesetVersionKey,
  );
  if (seatRejection) return validationFailed(seatRejection);

  return { ok: true as const, data: { gameTypeRuleset, validator } };
}

/** The `SESSION_ALREADY_ACTIVE` failure when the player has an active session of the game type, else null. */
async function rejectActiveSession(
  db: ReturnType<typeof getDb>,
  playerId: string,
  gameTypeId: string,
) {
  const existingActive = await findActiveSessionForGameType(
    db,
    playerId,
    gameTypeId,
  );
  if (!existingActive) return null;
  return {
    ok: false as const,
    code: "SESSION_ALREADY_ACTIVE" as const,
    details: {
      sessionId: existingActive.sessionId,
      startedAt: existingActive.startedAt,
    },
  };
}

/** The create response: the session id and each seat as the client sees it. */
function toCreateSessionResult(
  sessionId: string,
  seats: ReturnType<typeof composeSeatFacts>,
): CreateSessionResult {
  return {
    sessionId,
    participants: seats.map((seat) => ({
      ref: seat.participantRef,
      participantTypeKey: seat.participantTypeKey,
      displayName: seat.displayName,
      ...(seat.participantTypeKey === "DARTBOT"
        ? { dartbot: seat.dartbot }
        : {}),
    })),
  };
}

export async function createSession(
  playerId: string,
  input: CreateSessionRequestInput,
): Promise<ServiceResult<CreateSessionResult>> {
  const db = getDb();

  const ruleset = await resolveCreateSessionRuleset(db, input);
  if (!ruleset.ok) return ruleset;
  const { gameTypeRuleset, validator } = ruleset.data;

  const lookups = await loadCreateSessionLookups(db, playerId, input);
  if (!lookups.ok) return lookups;

  const configuration = await resolveSessionConfiguration(
    db,
    input,
    gameTypeRuleset.gameTypeId,
    playerId,
    validator,
  );
  if (!configuration.ok) return configuration;

  const speedRejection = rejectSpeedSeats(
    input.rulesetVersionKey,
    configuration.data.config,
    input.participants,
  );
  if (speedRejection) return validationFailed(speedRejection);

  const activeRejection = await rejectActiveSession(
    db,
    playerId,
    gameTypeRuleset.gameTypeId,
  );
  if (activeRejection) return activeRejection;

  const sessionId = generateId();
  const seatPlan = buildSeatPlan(input, playerId, lookups.data);
  const seats = composeSeatFacts(seatPlan);

  const inserted = await insertSessionWithActiveGuard(db, {
    sessionId,
    participants: seatPlan.map((seat) => ({
      id: seat.participantId,
      participantTypeId: seat.participantTypeId,
      playerId: seat.playerId,
      displayName: seat.displayName,
    })),
    playerId,
    gameTypeId: gameTypeRuleset.gameTypeId,
    rulesetVersionId: gameTypeRuleset.rulesetVersionId,
    captureModeId: lookups.data.captureModeId,
    inputModeId: lookups.data.inputModeId,
    activeStatusId: lookups.data.activeStatusId,
    exerciseTypeId: lookups.data.exerciseTypeId,
    configuration: { ...configuration.data.config, seats },
  });
  if (!inserted.ok) return inserted;

  return {
    ok: true,
    data: toCreateSessionResult(inserted.data.sessionId, seats),
  };
}

export function canonicalize(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value !== null && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([k, v]) => [k, canonicalize(v)]),
    );
  }
  return value;
}

async function sha256Hex(value: unknown): Promise<string> {
  const bytes = new TextEncoder().encode(JSON.stringify(canonicalize(value)));
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

/**
 * Hash of the parsed batch exactly as parsed, schema defaults included. This
 * is what a record stored after migration `0051` and before the defaults were
 * left out of `hashBatchPayload` holds.
 */
export function hashBatchPayloadWithDefaults(
  batch: EventsBatchRequestInput,
): Promise<string> {
  return sha256Hex(batch);
}

/**
 * Hash of the batch as a client would send it: a turn's defaulted
 * `kept: false` is left out, so a batch hashes the same whether or not the
 * client sends the field.
 */
export function hashBatchPayload(
  batch: EventsBatchRequestInput,
): Promise<string> {
  return sha256Hex({
    ...batch,
    stages: batch.stages.map((stage) => ({
      ...stage,
      turns: stage.turns.map(({ kept, ...turn }) =>
        kept ? { ...turn, kept } : turn,
      ),
    })),
  });
}

function collectDartZoneKeys(batch: EventsBatchRequestInput): string[] {
  const keys = new Set<string>();
  for (const stage of batch.stages) {
    for (const turn of stage.turns) {
      for (const dart of turn.darts) {
        if (dart.intendedZoneKey) keys.add(dart.intendedZoneKey);
        keys.add(dart.hitZoneKey);
      }
    }
  }
  return [...keys];
}

function collectDeclaredResultKeys(batch: EventsBatchRequestInput): string[] {
  const keys = new Set<string>();
  for (const stage of batch.stages)
    for (const turn of stage.turns)
      for (const dart of turn.darts)
        if (dart.declaredResultKey) keys.add(dart.declaredResultKey);
  return [...keys];
}

/**
 * Validates that every stage's parentClientKey and every turn's participantRef
 * resolve to something present in the batch/session.
 */
function validateBatchReferences(
  batch: EventsBatchRequestInput,
  stageIds: Map<string, string>,
  participantIds: string[],
): ServiceResult<void> {
  for (const stage of batch.stages) {
    if (stage.parentClientKey && !stageIds.has(stage.parentClientKey)) {
      return {
        ok: false,
        code: "BATCH_REFERENCE_MISSING",
        details: { clientKey: stage.parentClientKey },
      };
    }
    for (const turn of stage.turns) {
      if (!participantIds.includes(turn.participantRef)) {
        return {
          ok: false,
          code: "BATCH_REFERENCE_MISSING",
          details: { participantRef: turn.participantRef },
        };
      }
    }
  }
  return { ok: true, data: undefined };
}

/** Validates that each stage's turn sequence numbers are positive and unique within the stage. */
function validateBatchOrdering(
  batch: EventsBatchRequestInput,
): ServiceResult<void> {
  for (const stage of batch.stages) {
    const seen = new Set<number>();
    for (const turn of stage.turns) {
      if (turn.sequence <= 0 || seen.has(turn.sequence)) {
        return {
          ok: false,
          code: "BATCH_INCONSISTENT_ORDERING",
          details: { clientKey: turn.clientKey },
        };
      }
      seen.add(turn.sequence);
    }
  }
  return { ok: true, data: undefined };
}

/**
 * Validates structural references and ordering within a batch (parentClientKey
 * resolution, participantRef membership, turn sequence positivity/uniqueness)
 * and resolves each stage's clientKey to a freshly generated stage id.
 */
function resolveBatchStructure(
  batch: EventsBatchRequestInput,
  participantIds: string[],
): ServiceResult<Map<string, string>> {
  const stageIds = new Map<string, string>();
  for (const stage of batch.stages) stageIds.set(stage.clientKey, generateId());

  const references = validateBatchReferences(batch, stageIds, participantIds);
  if (!references.ok) return references;

  const ordering = validateBatchOrdering(batch);
  if (!ordering.ok) return ordering;

  return { ok: true, data: stageIds };
}

/** Resolves stage-type, dart-zone and declared-result keys referenced by a batch to their lookup ids. */
async function resolveBatchIdMaps(
  db: ReturnType<typeof getDb>,
  batch: EventsBatchRequestInput,
): Promise<
  ServiceResult<{
    stageTypeIdMap: Map<string, number>;
    zoneIdMap: Map<string, number>;
    declarationIdMap: Map<string, number>;
  }>
> {
  const stageTypeIdMap = await findStageTypeIdMap(db);
  const zoneKeys = collectDartZoneKeys(batch);
  const zoneIdMap =
    zoneKeys.length > 0
      ? await findDartZoneIdMap(db)
      : new Map<string, number>();
  const unresolvedZoneKey = zoneKeys.find((k) => !zoneIdMap.has(k));
  if (unresolvedZoneKey) {
    return {
      ok: false,
      code: "VALIDATION_FAILED",
      details: { reason: `unknown dart zone key: ${unresolvedZoneKey}` },
    };
  }

  const declaredKeys = collectDeclaredResultKeys(batch);
  const declarationIdMap =
    declaredKeys.length > 0
      ? await findDartDeclarationIdMap(db)
      : new Map<string, number>();
  const unresolvedDeclaredKey = declaredKeys.find(
    (k) => !declarationIdMap.has(k),
  );
  if (unresolvedDeclaredKey) {
    return {
      ok: false,
      code: "VALIDATION_FAILED",
      details: {
        reason: `unknown declared result key: ${unresolvedDeclaredKey}`,
      },
    };
  }

  const unresolvedStageTypeKey = batch.stages.find(
    (stage) => !stageTypeIdMap.has(stage.stageTypeKey),
  )?.stageTypeKey;
  if (unresolvedStageTypeKey) {
    return {
      ok: false,
      code: "VALIDATION_FAILED",
      details: { reason: `unknown stageTypeKey: ${unresolvedStageTypeKey}` },
    };
  }

  return { ok: true, data: { stageTypeIdMap, zoneIdMap, declarationIdMap } };
}

/** Assembles the stage/turn/dart insert-payload arrays from a batch and its resolved id maps. */
function buildBatchInsertPayload(
  batch: EventsBatchRequestInput,
  stageIds: Map<string, string>,
  stageTypeIdMap: Map<string, number>,
  zoneIdMap: Map<string, number>,
  declarationIdMap: Map<string, number>,
) {
  const insertStages = batch.stages.map((stage) => ({
    id: stageIds.get(stage.clientKey)!,
    parentStageId: stage.parentClientKey
      ? stageIds.get(stage.parentClientKey)!
      : null,
    stageTypeId: stageTypeIdMap.get(stage.stageTypeKey)!,
    sequenceNumber: stage.sequence,
  }));

  const insertTurns = batch.stages.flatMap((stage) =>
    stage.turns.map((turn) => ({
      id: generateId(),
      stageId: stageIds.get(stage.clientKey)!,
      participantId: turn.participantRef,
      sequenceNumber: turn.sequence,
      totalScore: turn.totalScore,
      kept: turn.kept,
      completedAt: turn.completedAt,
      darts: turn.darts.map((dart) => ({
        id: generateId(),
        dartNumber: dart.sequence,
        intendedTargetNumber: dart.intendedTargetNumber,
        intendedZoneId: dart.intendedZoneKey
          ? zoneIdMap.get(dart.intendedZoneKey)!
          : null,
        hitTargetNumber: dart.hitTargetNumber,
        hitZoneId: zoneIdMap.get(dart.hitZoneKey)!,
        score: dart.score,
        locationX: dart.locationX,
        locationY: dart.locationY,
        declaredResultId: dart.declaredResultKey
          ? declarationIdMap.get(dart.declaredResultKey)!
          : null,
        picks: dart.picks?.map((targetNumber, index) => ({
          id: generateId(),
          pickNumber: index + 1,
          targetNumber,
        })),
      })),
    })),
  );

  return { insertStages, insertTurns };
}

/**
 * Runs the session's own ruleset rules over one batch. A game session is
 * validated by its `RulesetValidator` (the registry's only kind); a training
 * routine's dart-exercise step carries an exercise ruleset instead, which
 * validates configuration only, so its batch is admitted on `appendBatch`'s
 * structural checks alone (D277). A capture pair is required only once a
 * batch actually carries a turn — a dart-less batch (Warm-Up's
 * `EXERCISE_SECTION` stages) needs no capture pair and no ruleset check,
 * since there is no dart to validate (D281).
 */
async function validateBatchAgainstRuleset(
  db: ReturnType<typeof getDb>,
  session: SessionRow,
  batch: EventsBatchRequestInput,
): Promise<ServiceResult<null>> {
  const hasTurns = batch.stages.some((stage) => stage.turns.length > 0);
  if (!hasTurns) return { ok: true, data: null };

  if (!session.captureModeKey || !session.inputModeKey) {
    return { ok: false, code: "INTERNAL_ERROR" };
  }
  const config = await findSessionConfiguration(db, session.id);
  if (!config) return { ok: false, code: "INTERNAL_ERROR" };

  if (!session.rulesetVersionKey) {
    return exerciseRulesetWritesDarts(session.exerciseRulesetVersionKey)
      ? { ok: true, data: null }
      : { ok: false, code: "INTERNAL_ERROR" };
  }

  const validator = getRulesetValidator(session.rulesetVersionKey);
  if (!validator) return { ok: false, code: "INTERNAL_ERROR" };

  const validation = validator.validateBatch({
    config,
    batch,
    existingTurnCounts: await countTurnsForSession(db, session.id),
    captureModeKey: session.captureModeKey,
    inputModeKey: session.inputModeKey,
  });
  return validation.valid
    ? { ok: true, data: null }
    : {
        ok: false,
        code: validation.code,
        details: { issues: validation.issues },
      };
}

/**
 * The stored result of a batch already written under this idempotency key,
 * or a failure when the key is reused with a different payload.
 */
async function replayIdempotentBatch(
  existing: { normalizedPayloadHash: string; result: unknown },
  hash: string,
  batch: EventsBatchRequestInput,
): Promise<ServiceResult<AppendBatchResult>> {
  const stored = existing.normalizedPayloadHash;
  if (
    stored !== hash &&
    stored !== (await hashBatchPayloadWithDefaults(batch))
  ) {
    return {
      ok: false,
      code: "IDEMPOTENCY_KEY_REUSED_WITH_DIFFERENT_PAYLOAD",
    };
  }
  return { ok: true, data: existing.result as AppendBatchResult };
}

export async function appendBatch(
  playerId: string,
  sessionId: string,
  idempotencyKey: string,
  batch: EventsBatchRequestInput,
): Promise<ServiceResult<AppendBatchResult>> {
  const db = getDb();

  const session = await findSessionRow(db, sessionId);
  if (!session) return { ok: false, code: "NOT_FOUND" };
  if (session.playerId !== playerId)
    return { ok: false, code: "SESSION_OWNERSHIP_MISMATCH" };

  const activeStatusId = await findGameStatusId(db, "ACTIVE");
  if (session.statusId !== activeStatusId)
    return { ok: false, code: "SESSION_ALREADY_COMPLETED" };

  const hash = await hashBatchPayload(batch);
  const existingIdempotency = await findIdempotencyRecord(
    db,
    sessionId,
    idempotencyKey,
  );
  if (existingIdempotency) {
    return replayIdempotentBatch(existingIdempotency, hash, batch);
  }

  const participantIds = await findSessionParticipantIds(db, sessionId);
  const structure = resolveBatchStructure(batch, participantIds);
  if (!structure.ok) return structure;
  const stageIds = structure.data;

  const rulesetCheck = await validateBatchAgainstRuleset(db, session, batch);
  if (!rulesetCheck.ok) return rulesetCheck;

  const idMaps = await resolveBatchIdMaps(db, batch);
  if (!idMaps.ok) return idMaps;
  const { stageTypeIdMap, zoneIdMap, declarationIdMap } = idMaps.data;

  const { insertStages, insertTurns } = buildBatchInsertPayload(
    batch,
    stageIds,
    stageTypeIdMap,
    zoneIdMap,
    declarationIdMap,
  );

  const result = await insertBatchRecords({
    sessionId,
    idempotencyRecordId: generateId(),
    idempotencyKey,
    normalizedPayloadHash: hash,
    stages: insertStages,
    turns: insertTurns,
  });

  return { ok: true, data: { created: result } };
}

const TERMINAL_TARGETS = new Set(["COMPLETED", "ABANDONED"]);

export async function updateSessionStatus(
  playerId: string,
  sessionId: string,
  input: UpdateSessionRequestInput,
): Promise<
  ServiceResult<{ sessionId: string; statusKey: string; completedAt: string }>
> {
  const db = getDb();
  const session = await findSessionRow(db, sessionId);
  if (!session) return { ok: false, code: "NOT_FOUND" };
  if (session.playerId !== playerId)
    return { ok: false, code: "SESSION_OWNERSHIP_MISMATCH" };

  if (!TERMINAL_TARGETS.has(input.status)) {
    return {
      ok: false,
      code: "INVALID_STATUS_TRANSITION",
      details: { reason: `unsupported target status ${input.status}` },
    };
  }

  const activeStatusId = await findGameStatusId(db, "ACTIVE");
  if (session.statusId !== activeStatusId) {
    return { ok: false, code: "SESSION_ALREADY_COMPLETED" };
  }

  const targetStatusId = await findGameStatusId(db, input.status);
  if (!targetStatusId) return { ok: false, code: "INTERNAL_ERROR" };

  const completedAt = input.completedAt ?? new Date().toISOString();
  await finishSessionRecords(sessionId, targetStatusId, completedAt);

  return {
    ok: true,
    data: { sessionId, statusKey: input.status, completedAt },
  };
}

/**
 * The player's active sessions for the resume deck: each repository row keeps
 * its view columns and routine flag and gains a `progress` summary derived
 * from the stored configuration with no turn facts (a fresh-start snapshot).
 * The raw `configuration` is dropped so it never reaches the client; `progress`
 * is `null` when the session has no ruleset version or its snapshot is absent
 * or no longer decodes.
 */
export async function listActiveSessions(playerId: string) {
  const db = getDb();
  const rows = await findActiveSessions(db, playerId);
  return rows.map(({ configuration, ...row }) => ({
    ...row,
    progress:
      row.rulesetVersionKey === null
        ? null
        : summarizeProgress(
            row.rulesetVersionKey,
            snapshotOf(row.rulesetVersionKey, configuration),
            EMPTY_FACTS,
          ),
  }));
}

export async function listConfigurationPresets(
  playerId: string,
  gameTypeKey: string,
) {
  const db = getDb();
  return findConfigurationPresets(db, gameTypeKey, playerId);
}
