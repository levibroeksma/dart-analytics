import { totalStandings } from "@lib/game/last-standing-play";
import type { ShootOutSeatResult } from "@lib/types";
import type { ShootOutSeatState } from "@modules/types";

/** Guests Shoot Out seats beside the owner: one to three (two to four seats, `shoot-out.md` §Config & presets). */
export const SHOOT_OUT_MIN_GUESTS = 1;
export const SHOOT_OUT_MAX_GUESTS = 3;

/** Projects one folded Shoot Out seat to its stored result row. */
export function shootOutSeatResult(
  seat: ShootOutSeatState,
): ShootOutSeatResult {
  return {
    participantRef: seat.participantRef,
    sideKey: seat.sideKey,
    total: seat.total,
    closed: seat.closed.length,
    visits: seat.visits,
    best: seat.best,
  };
}

/** Stored result rows as standings, highest total first; equal totals share a place (`totalStandings`). */
export const shootOutStandings = totalStandings<ShootOutSeatResult>;
