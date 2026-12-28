import {
  checkoutPercentageDisplay,
  threeDartAverageDisplay,
  visitScoreBandCounts,
} from "@lib/game/play-visit-stats";
import { fiveOhOneCheckoutVisits } from "@modules/game/checkout-visits.module";
import { classifyDoubleAttempts } from "@modules/game/double-attempt.module";
import type { FiveOhOneSeatResult, SeatFact } from "@lib/types";
import type { LegResult, TurnFact, X01Rules } from "@modules/types";

/** Average darts per completed leg, 1 decimal; "—" before the first one. */
function averageDartsPerLegFor(
  participantRef: string,
  legResults: readonly LegResult[],
): string {
  const own = legResults.filter(
    (result) => result.participantRef === participantRef,
  );
  if (own.length === 0) return "—";
  const darts = own.reduce((sum, result) => sum + result.darts, 0);
  return (darts / own.length).toFixed(1);
}

function bestLegFor(
  participantRef: string,
  legResults: readonly LegResult[],
): string {
  const darts = legResults
    .filter((result) => result.participantRef === participantRef)
    .map((result) => result.darts);
  return darts.length > 0 ? String(Math.min(...darts)) : "—";
}

/**
 * One seat's own results stats, replayed from its own completed visits in
 * `turns`. `legsWon` is read off `state().sides` by the caller — never
 * counted from `turns` directly (a stage exists per leg *played*, not per
 * leg *won*). `checkoutPercentage` is `null` outside VISUAL_BOARD capture,
 * since QUICK_SCORE carries no dart rows to classify, and under any out rule
 * but double out. Darts thrown before the opening dart aimed at no checkout.
 */
export function fiveOhOneSeatResult(
  seat: SeatFact,
  turns: readonly TurnFact[],
  legsWon: number,
  maxDartsPerTurn: number,
  inputModeKey: string | null,
  legResults: readonly LegResult[],
  startingScore: number,
  rules: X01Rules,
): FiveOhOneSeatResult {
  const seatTurns = turns.filter(
    (turn) => turn.participantRef === seat.participantRef,
  );
  const checkoutPercentage = (() => {
    if (inputModeKey !== "VISUAL_BOARD") return null;
    if (rules.outRule !== "DOUBLE_OUT") return null;
    const { hits, misses } = classifyDoubleAttempts(
      fiveOhOneCheckoutVisits(seatTurns, startingScore, rules.inRule),
    );
    return checkoutPercentageDisplay(hits, hits + misses);
  })();
  return {
    participantRef: seat.participantRef,
    sideKey: seat.sideKey,
    legsWon,
    threeDartAverage: threeDartAverageDisplay(seatTurns, maxDartsPerTurn),
    checkoutPercentage,
    ...visitScoreBandCounts(seatTurns),
    bestLeg: bestLegFor(seat.participantRef, legResults),
    averageDartsPerLeg: averageDartsPerLegFor(seat.participantRef, legResults),
  };
}
