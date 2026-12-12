import type { HareAndHoundsSeatResult } from "@lib/types";
import type { HareAndHoundsSeatState } from "@modules/types";

/** Projects one folded Hare and Hounds seat to its stored result row. */
export function hareAndHoundsSeatResult(
  seat: HareAndHoundsSeatState,
): HareAndHoundsSeatResult {
  return {
    participantRef: seat.participantRef,
    sideKey: seat.sideKey,
    role: seat.role,
    steps: seat.steps,
    number: seat.number,
    visits: seat.visits,
  };
}
