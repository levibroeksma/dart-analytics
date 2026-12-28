import type { LoadedReplayHeader, LoadedReplayStage } from "@lib/types";
import type { StageTypeKey } from "@modules/types";

/** The word each stage type's heading reads as. */
const STAGE_LABELS: Record<StageTypeKey, string> = {
  MATCH: "Match",
  SET: "Set",
  LEG: "Leg",
  ROUND: "Round",
  EXERCISE_BLOCK: "Block",
  EXERCISE_SECTION: "Section",
};

function stageLabel(stage: LoadedReplayStage): string {
  const word =
    STAGE_LABELS[stage.stageTypeKey as StageTypeKey] ?? stage.stageTypeKey;
  return `${word} ${stage.sequence}`;
}

/**
 * A stage's heading: its ancestors' labels, then its own (`Set 1 · Leg 2`).
 * The walk is bounded by the stage count, so a malformed parent loop cannot
 * spin.
 */
function stageHeading(
  stage: LoadedReplayStage,
  stages: readonly LoadedReplayStage[],
): string {
  const labels: string[] = [];
  let current: LoadedReplayStage | undefined = stage;
  while (current && labels.length < stages.length) {
    labels.unshift(stageLabel(current));
    const parentId: string | null = current.parentStageId;
    current =
      parentId === null
        ? undefined
        : stages.find((candidate) => candidate.stageId === parentId);
  }
  return labels.join(" · ");
}

/** The heading of the stage `stageId` names: its ancestry joined (`Set 1 · Leg 2`); `null` for a session's lone `EXERCISE_BLOCK` or an unknown stage. */
export function turnHeading(
  stages: readonly LoadedReplayStage[],
  stageId: string,
): string | null {
  const loneBlock =
    stages.length === 1 && stages[0]!.stageTypeKey === "EXERCISE_BLOCK";
  const stage = stages.find((candidate) => candidate.stageId === stageId);
  return loneBlock || stage === undefined ? null : stageHeading(stage, stages);
}

/** The display name of the seat `participantId` holds; empty when the session has no such seat. */
export function seatNameIn(
  header: LoadedReplayHeader | null,
  participantId: string,
): string {
  const seat = header?.participants.find(
    (participant) => participant.participantId === participantId,
  );
  return seat?.displayName ?? "";
}
