import { playPreviewSegments } from "@lib/game/play-lifecycle";
import {
  replayVisits,
  targetHitCategory,
} from "@lib/game/singles-training-hits";
import { numbersPath, targetAt } from "@modules/game/board-progression.module";
import type { BoardTarget, DartFact, TurnFact } from "@modules/types";
import type { SinglesConfigSnapshot, SinglesPreviewSegment } from "./types";

const POINTS_OF_RING = {
  SINGLE: "pointsSingle",
  DOUBLE: "pointsDouble",
  TREBLE: "pointsTreble",
} as const;

const EMPTY_SEGMENTS: readonly SinglesPreviewSegment[] = [
  { status: "empty" },
  { status: "empty" },
  { status: "empty" },
];

/** Whether `dart` scores a training point. Under `ONE_EIGHTY` every ring of the target does. */
function scoresOn(
  target: BoardTarget,
  config: SinglesConfigSnapshot,
  dart: DartFact,
): boolean {
  const category = targetHitCategory(target, dart);
  if (!category) return false;
  const mode = "scoringMode" in config ? config.scoringMode : "STANDARD";
  if (mode === "ONE_EIGHTY") return true;
  if (mode === "ACCURACY")
    return target.kind === "BULL" || dart.hitZoneKey === "OUTER_SINGLE";
  return config[POINTS_OF_RING[category]] > 0;
}

/**
 * The open (or last) visit's darts, a hit for each that scored on its target.
 * The target comes from the throwing seat's own turns, not the combined
 * turns of a 1v1 session, whose seats each walk the path on their own.
 */
export function singlesPreviewSegments(
  turns: readonly TurnFact[],
  config: SinglesConfigSnapshot | null,
  hiddenTurnKey: string | null,
): SinglesPreviewSegment[] {
  if (!config) return [...EMPTY_SEGMENTS];
  const seatRef = turns.at(-1)?.participantRef;
  const seatTurns = turns.filter((turn) => turn.participantRef === seatRef);
  const target =
    replayVisits(seatTurns, config).at(-1)?.target ??
    targetAt(numbersPath(config.targetOrder), 0);
  return playPreviewSegments(turns, hiddenTurnKey, (dart) =>
    scoresOn(target, config, dart) ? "hit" : "miss",
  );
}
