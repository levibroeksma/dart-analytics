import {
  firstNineAverageDisplay,
  highestVisitScore,
  perVisitAverageDisplay,
  visitScoreBandCounts,
} from "@lib/game/play-visit-stats";
import {
  scoreTrainingPointTurns,
  scoreTrainingSeatPoints,
} from "@modules/game/score-training-rules.module";
import type { ScoreTrainingSeatResult, ScoreTrainingVariant } from "@lib/types";
import type { ScoreTrainingSeatState, TurnFact } from "@modules/types";

/**
 * One seat's own results stats, replayed from its own completed visits in
 * `turns`. The total, averages and highest visit are in the variant's game
 * points (a Streak total is the best streak); the score bands count board
 * totals.
 */
export function statsFor(
  seat: ScoreTrainingSeatState,
  turns: readonly TurnFact[],
  variant: ScoreTrainingVariant,
): ScoreTrainingSeatResult {
  const seatTurns = turns.filter(
    (turn) => turn.participantRef === seat.participantRef,
  );
  const pointTurns = scoreTrainingPointTurns(seatTurns, variant);
  const closed = seatTurns.filter((turn) => turn.completedAt !== null);
  return {
    participantRef: seat.participantRef,
    sideKey: seat.sideKey,
    total: scoreTrainingSeatPoints(closed, variant).result,
    threeDartAverage: perVisitAverageDisplay(pointTurns),
    firstNineAverage: firstNineAverageDisplay(pointTurns),
    highestScore: highestVisitScore(pointTurns),
    ...visitScoreBandCounts(seatTurns),
  };
}
