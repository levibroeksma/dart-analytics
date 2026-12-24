import type { ScoreTrainingVariant } from "@lib/types";
import {
  applyVisitPointsTurn,
  foldVisitPoints,
} from "./visit-points-kernel.module";
import type { VisitPointsRules } from "./interfaces";
import type { DartFact, ScoreTrainingSeatPoints, TurnFact } from "./types";

/** The darts of every Score Training visit. */
export const SCORE_TRAINING_DARTS_PER_VISIT = 3;

/** The consecutive visits a Streak result is taken over. */
const STREAK_WINDOW = 5;

const BIG_BULL_POINTS: Partial<Record<DartFact["hitZoneKey"], number>> = {
  INNER_SINGLE: 50,
  OUTER_BULL: 50,
  INNER_BULL: 70,
};

function dartPoints(
  dart: DartFact,
  dartIndex: number,
  variant: ScoreTrainingVariant,
): number {
  switch (variant) {
    case "BIG_BULL":
      return BIG_BULL_POINTS[dart.hitZoneKey] ?? dart.score;
    case "MULTIPLE_COUNT_UP":
      return dart.score * (dartIndex + 1);
    case "EAGLES_EYE":
      return dart.hitZoneKey === "OUTER_BULL" ||
        dart.hitZoneKey === "INNER_BULL"
        ? dart.score
        : 0;
    default:
      return dart.score;
  }
}

/** One visit's game points; Up Down subtracts every second visit of the seat. */
function visitPoints(
  turn: TurnFact,
  visitIndex: number,
  variant: ScoreTrainingVariant,
): number {
  const points =
    turn.darts.length === 0
      ? turn.totalScore
      : turn.darts.reduce(
          (sum, dart, index) => sum + dartPoints(dart, index, variant),
          0,
        );
  return isMinusVisit(variant, visitIndex) ? 0 - points : points;
}

/** Whether a seat's zero-based visit subtracts its points. */
export function isMinusVisit(
  variant: ScoreTrainingVariant,
  visitIndex: number,
): boolean {
  return variant === "UP_DOWN" && visitIndex % 2 === 1;
}

const sumOf = (points: readonly number[]): number =>
  points.reduce((sum, value) => sum + value, 0);

/** The best sum of `STREAK_WINDOW` visits in a row, or the sum of all while there are fewer. */
function bestStreak(points: readonly number[]): number {
  const windows = Math.max(1, points.length - STREAK_WINDOW + 1);
  return Math.max(
    ...Array.from({ length: windows }, (_, start) =>
      sumOf(points.slice(start, start + STREAK_WINDOW)),
    ),
  );
}

/**
 * Folds one seat's turns, in write order, into game points. `visits` and
 * `lastVisitPoints` count closed visits; `result` also counts the darts of a
 * still-open one.
 */
export function scoreTrainingSeatPoints(
  turns: readonly TurnFact[],
  variant: ScoreTrainingVariant,
): ScoreTrainingSeatPoints {
  const rulesFor = (points: number): VisitPointsRules => ({
    dartsPerVisit: SCORE_TRAINING_DARTS_PER_VISIT,
    points: () => points,
  });
  let seat = foldVisitPoints([], rulesFor(0));
  let open: number[] = [];
  const closed: number[] = [];
  for (const turn of turns) {
    const points = visitPoints(turn, seat.visits, variant);
    const next = applyVisitPointsTurn(seat, turn, rulesFor(points));
    if (next.visits > seat.visits) {
      closed.push(points);
      open = [];
    } else {
      open = [points];
    }
    seat = next;
  }
  const all = [...closed, ...open];
  return {
    visits: seat.visits,
    result: variant === "STREAK" ? bestStreak(all) : sumOf(all),
    lastVisitPoints: closed.at(-1) ?? null,
  };
}

/**
 * One seat's turns, in write order, with each `totalScore` in game points
 * instead of the stored board total. For display only; the facts are not
 * changed.
 */
export function scoreTrainingPointTurns(
  turns: readonly TurnFact[],
  variant: ScoreTrainingVariant,
): TurnFact[] {
  return turns.map((turn, visitIndex) => ({
    ...turn,
    totalScore: visitPoints(turn, visitIndex, variant),
  }));
}
