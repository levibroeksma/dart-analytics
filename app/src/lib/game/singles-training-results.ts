import { joinSubtitle, orderModeLabel } from "@lib/game/play-subtitle";
import { accuracyDisplay } from "@lib/game/play-visit-stats";
import { targetHitCounts } from "@lib/game/singles-training-hits";
import { boardTargetLabel } from "@modules/game/board-progression.module";
import {
  activeTargetOf,
  bestRunOf,
} from "@modules/game/singles-training.engine.module";
import type { Seated } from "@lib/types";
import type {
  SinglesTrainingSeatState,
  SinglesTrainingState,
  TurnFact,
} from "@modules/types";
import type {
  SinglesConfigSnapshot,
  SinglesTimedResult,
  SinglesTrainingSeatResult,
} from "./types";

const NO_HITS = { singles: 0, doubles: 0, trebles: 0, misses: 0 };

/** The seat's number as its tile reads it (`14`, `BULL`). */
export function singlesTargetLabel(
  seat: SinglesTrainingSeatState,
  config: SinglesConfigSnapshot,
): string {
  return boardTargetLabel(
    activeTargetOf(seat, config as Seated<SinglesConfigSnapshot>),
  );
}

/**
 * A seat's own outcome label for the results screen. `LOST` covers both a
 * solo failed mandatory hit and the failing seat itself in 1v1; `WON` is
 * the surviving seat when elimination (not score-compare) decided the
 * match. Both are new terminal outcomes alongside the existing
 * score-compare-only `COMPLETE`/`TIE`.
 */
function statusFor(
  finalState: SinglesTrainingState,
  seat: SinglesTrainingSeatState,
): "COMPLETE" | "TIE" | "WON" | "LOST" {
  if (seat.status === "LOST") return "LOST";
  if (finalState.seats.some((candidate) => candidate.status === "LOST"))
    return "WON";
  return finalState.status === "TIE" ? "TIE" : "COMPLETE";
}

/** A timed seat's runs and where time stopped it; null when untimed. */
function timedResult(
  seat: SinglesTrainingSeatState,
  config: SinglesConfigSnapshot | null,
): SinglesTimedResult | null {
  if (!seat.runs || !config) return null;
  return {
    runsCompleted: seat.runs.completed,
    bestRun: bestRunOf(seat),
    runNumber: seat.runs.ended + 1,
    targetAtEnd: singlesTargetLabel(seat, config),
  };
}

/** One seat's results: its points, its hits by ring and its outcome. */
export function singlesTrainingSeatResult(
  seat: SinglesTrainingSeatState,
  finalState: SinglesTrainingState,
  turns: readonly TurnFact[],
  config: SinglesConfigSnapshot | null,
): SinglesTrainingSeatResult {
  const seatTurns = turns.filter(
    (turn) => turn.participantRef === seat.participantRef,
  );
  const counts = config ? targetHitCounts(seatTurns, config) : NO_HITS;
  const hits = counts.singles + counts.doubles + counts.trebles;
  return {
    participantRef: seat.participantRef,
    sideKey: seat.sideKey,
    points: seat.totalPoints,
    ...counts,
    accuracy: accuracyDisplay(hits, hits + counts.misses),
    timed: timedResult(seat, config),
    status: statusFor(finalState, seat),
  };
}

/** The play subtitle: a timed seat's run (`RUN 2`), then the target order in setup wording, `RANDOM ORDER` for Random. */
export function singlesSubtitle(
  { orderMode }: Pick<SinglesConfigSnapshot, "orderMode">,
  seat: SinglesTrainingSeatState | undefined,
): string {
  const label = orderModeLabel(orderMode);
  return joinSubtitle([
    seat?.runs ? `RUN ${seat.runs.ended + 1}` : "",
    orderMode === "RANDOM" ? `${label} ORDER` : label,
  ]);
}
