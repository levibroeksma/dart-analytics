import type { CastleSeatResult } from "@lib/types";
import type { CastleSeatState } from "@modules/types";

/** Projects one folded Castle seat to its stored result row. */
export function castleSeatResult(seat: CastleSeatState): CastleSeatResult {
  return {
    participantRef: seat.participantRef,
    sideKey: seat.sideKey,
    number: seat.number,
    bricks: seat.bricks,
    built: seat.built,
    removed: seat.removed,
    visits: seat.visits,
  };
}
