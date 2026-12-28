import { getDb } from "@db/client";
import { generateId } from "@lib/id";
import { composeSeatFacts } from "@services/session-seats.service";
import {
  insertSessionWithActiveGuard,
  rejectActiveSession,
} from "@services/session/active-guard";
import { loadCreateSessionLookups } from "@services/session/create-lookups";
import {
  resolveCreateSessionRuleset,
  resolveSessionConfiguration,
} from "@services/session/create-rules";
import { buildSeatPlan } from "@services/session/seat-plan";
import type { CreateSessionRequestInput } from "@routes/types";
import type { CreateSessionResult, ServiceResult } from "@services/types";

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
