import { checkoutPercentageDisplay } from "@lib/game/play-visit-stats";
import { oneTwentyOneCheckoutVisits } from "@modules/game/checkout-visits.module";
import { classifyDoubleAttempts } from "@modules/game/double-attempt.module";
import type {
  OneTwentyOneSessionConfig,
  OneTwentyOneResultsSnapshot,
  OneTwentyOneSeatResult,
} from "@lib/types";
import type {
  OneTwentyOneSeatState,
  OneTwentyOneState,
  StageFact,
  TurnFact,
} from "@modules/types";

function statsFor(
  seat: OneTwentyOneSeatState,
  stages: StageFact[],
  turns: readonly TurnFact[],
  config: OneTwentyOneSessionConfig,
  inputModeKey: string | null,
): OneTwentyOneSeatResult {
  const seatTurns = turns.filter(
    (turn) => turn.participantRef === seat.participantRef,
  );
  const total = seatTurns.reduce((sum, turn) => sum + turn.totalScore, 0);
  const checkoutPercentage = (() => {
    if (inputModeKey !== "VISUAL_BOARD") return null;
    const { hits, misses } = classifyDoubleAttempts(
      oneTwentyOneCheckoutVisits(
        seatTurns,
        stages,
        turns,
        config,
        seat.participantRef,
      ),
    );
    return checkoutPercentageDisplay(hits, hits + misses);
  })();
  return {
    participantRef: seat.participantRef,
    sideKey: seat.sideKey,
    target: seat.highestTarget,
    visits: seatTurns.length,
    average: seatTurns.length === 0 ? 0 : total / seatTurns.length,
    checkoutPercentage,
  };
}

export function computeStats(
  state: OneTwentyOneState,
  stages: StageFact[],
  turns: readonly TurnFact[],
  config: OneTwentyOneSessionConfig,
  inputModeKey: string | null,
): OneTwentyOneResultsSnapshot {
  return {
    target: state.seats[0].highestTarget,
    winningSideKey: state.winningSideKey,
    status: state.status === "WON" ? "WON" : "COMPLETE",
    seats: state.seats.map((seat) =>
      statsFor(seat, stages, turns, config, inputModeKey),
    ),
  };
}
