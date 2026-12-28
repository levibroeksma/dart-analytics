import { checkoutPercentageDisplay } from "@lib/game/play-visit-stats";
import { tuodCheckoutVisits } from "@modules/game/checkout-visits.module";
import { classifyDoubleAttempts } from "@modules/game/double-attempt.module";
import type {
  Seated,
  TuodResultsSnapshot,
  TuodSeatResult,
  TuodSnapshot,
} from "@lib/types";
import type { EngineFacts, TuodSeatState, TuodState } from "@modules/types";

function statsFor(
  seat: TuodSeatState,
  facts: EngineFacts,
  config: Seated<TuodSnapshot>,
  inputModeKey: string | null,
): TuodSeatResult {
  const seatTurns = facts.turns.filter(
    (turn) => turn.participantRef === seat.participantRef,
  );
  const checkoutPercentage = (() => {
    if (inputModeKey !== "VISUAL_BOARD") return null;
    const { hits, misses } = classifyDoubleAttempts(
      tuodCheckoutVisits(seatTurns, facts, config, seat.participantRef),
    );
    return checkoutPercentageDisplay(hits, hits + misses);
  })();
  return {
    participantRef: seat.participantRef,
    sideKey: seat.sideKey,
    target: seat.currentTarget,
    checkoutPercentage,
  };
}

/**
 * `status` collapses the engine's own three-way `status` to the two
 * outcomes a finished session can report, so a genuine TIE (both seats
 * reach the same target) stays distinguishable from a solo session even
 * though both leave `winningSideKey` `null`: solo sessions never see `TIE`
 * from the engine (score-compare only runs seats.length >= 2), so this
 * collapse is safe.
 */
export function computeStats(
  state: TuodState,
  facts: EngineFacts,
  config: Seated<TuodSnapshot>,
  inputModeKey: string | null,
): TuodResultsSnapshot {
  return {
    winningSideKey: state.winningSideKey,
    status: state.status === "TIE" ? "TIE" : "COMPLETE",
    seats: state.seats.map((seat) =>
      statsFor(seat, facts, config, inputModeKey),
    ),
  };
}
