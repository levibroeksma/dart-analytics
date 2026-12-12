import type { GoldHuntSeatResult } from "@lib/types";
import type { GoldHuntSeatState } from "@modules/types";

/** Projects one folded Gold Hunt seat to its stored result row. */
export function goldHuntSeatResult(
  seat: GoldHuntSeatState,
): GoldHuntSeatResult {
  return {
    participantRef: seat.participantRef,
    sideKey: seat.sideKey,
    gold: seat.gold,
    hits: seat.hits,
    running: seat.running,
    wraps: seat.wraps,
  };
}
