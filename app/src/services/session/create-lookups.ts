import { getDb } from "@db/client";
import {
  findCaptureModeId,
  findExerciseTypeId,
  findGameStatusId,
  findInputModeId,
  findParticipantTypeId,
  findPlayerDisplayName,
} from "@repositories/session.repository";
import { validationFailed } from "@services/session/validation-failed";
import type { CreateSessionRequestInput } from "@routes/types";
import type { ServiceResult } from "@services/types";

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

/** Loads lookup ids and player display metadata required to create a session. */
export async function loadCreateSessionLookups(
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
