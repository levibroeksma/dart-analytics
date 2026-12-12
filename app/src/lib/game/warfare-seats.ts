import type { WarfareSeatResult } from "@lib/types";
import type { WarfareSeatState } from "@modules/types";

/** Projects one folded Warfare seat to its stored result row: soldiers left, not which. */
export function warfareSeatResult(seat: WarfareSeatState): WarfareSeatResult {
  return {
    participantRef: seat.participantRef,
    sideKey: seat.sideKey,
    army: seat.army,
    soldiers: seat.alive.length,
    taken: seat.taken,
    friendlyFire: seat.friendlyFire,
    darts: seat.darts,
  };
}
