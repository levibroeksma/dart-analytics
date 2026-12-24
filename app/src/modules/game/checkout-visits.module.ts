import type {
  OneTwentyOneSnapshot,
  OneTwentyOneV2Snapshot,
  OneTwentyOneV3Snapshot,
  Seated,
  TuodSnapshot,
} from "@lib/types";
import { foldOneTwentyOneState } from "./one-twenty-one.engine.module";
import { foldTuodState } from "./tuod.engine.module";
import { turnsBeforeVisit } from "./turn-log.module";
import { dartsFromOpening } from "./x01-rules.module";
import type { X01Rules } from "./types";
import type {
  CheckoutVisitTotals,
  EngineFacts,
  StageFact,
  TurnFact,
} from "./types";

type OneTwentyOneLadderConfig =
  | Seated<OneTwentyOneSnapshot>
  | Seated<OneTwentyOneV2Snapshot>
  | Seated<OneTwentyOneV3Snapshot>;

/**
 * One seat's checkout visits, each carrying the remaining score it opened
 * against -- `startingScore` at the start of a leg, or the running total of
 * that seat's own earlier visits in the same leg subtracted from it, since a
 * leg's remaining score never carries across a leg boundary.
 *
 * Reads `totalScore`, the visit's *counted* score, which the engine zeroes on
 * a bust while the visit keeps its darts' real board scores. Summing the
 * darts instead would move every later dart in the leg onto a remaining the
 * player was never on.
 *
 * Under a double or master in rule, a leg's darts before the opening dart are
 * left out: they aimed at opening the leg, not at a checkout.
 */
export function fiveOhOneCheckoutVisits(
  seatTurns: readonly TurnFact[],
  startingScore: number,
  inRule: X01Rules["inRule"] = "STRAIGHT_IN",
): CheckoutVisitTotals[] {
  const remainingByStage = new Map<string, number>();
  return seatTurns.map((turn) => {
    const startingRemaining =
      remainingByStage.get(turn.stageClientKey) ?? startingScore;
    remainingByStage.set(
      turn.stageClientKey,
      startingRemaining - turn.totalScore,
    );
    return {
      startingRemaining,
      countedTotal: turn.totalScore,
      darts:
        startingRemaining === startingScore
          ? dartsFromOpening(turn.darts, inRule)
          : turn.darts,
    };
  });
}

/**
 * One seat's checkout visits, each carrying the target it opened against --
 * folded via `foldTuodState` over every turn strictly before it, as the game
 * shell folds `turnsBeforeVisit` for `closedVisitTotal`. `timerExpired` is always
 * `false` here: every visit folded this way is already closed, and a closed
 * visit's own `currentTarget` never depends on the live timer flag.
 */
export function tuodCheckoutVisits(
  seatTurns: readonly TurnFact[],
  facts: EngineFacts,
  config: Seated<TuodSnapshot>,
  participantRef: string,
): CheckoutVisitTotals[] {
  return seatTurns.map((visit) => ({
    startingRemaining: foldTuodState(
      { stages: facts.stages, turns: turnsBeforeVisit(facts.turns, visit) },
      config,
      false,
    ).seats.find((seat) => seat.participantRef === participantRef)!
      .currentTarget,
    countedTotal: visit.totalScore,
    darts: visit.darts,
  }));
}

/**
 * One seat's checkout visits, each carrying the remaining score it opened
 * against -- folded via `foldOneTwentyOneState` over every turn strictly
 * before it, as the game shell folds `turnsBeforeVisit` for
 * `closedVisitTotal`. `timerExpired` is always `false` here, for the same
 * reason it is in `tuodCheckoutVisits`.
 */
export function oneTwentyOneCheckoutVisits(
  seatTurns: readonly TurnFact[],
  stages: readonly StageFact[],
  turns: readonly TurnFact[],
  config: OneTwentyOneLadderConfig,
  participantRef: string,
): CheckoutVisitTotals[] {
  return seatTurns.map((visit) => ({
    startingRemaining: foldOneTwentyOneState(
      { stages: [...stages], turns: turnsBeforeVisit(turns, visit) },
      config,
      false,
    ).seats.find((seat) => seat.participantRef === participantRef)!
      .remainingInAttempt,
    countedTotal: visit.totalScore,
    darts: visit.darts,
  }));
}
