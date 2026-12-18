import { placeOrdinal } from "@lib/game/last-standing-play";
import type { ShootOutSeatResult, ShootOutStanding } from "@lib/types";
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

/**
 * Stored result rows as standings, highest total first: equal totals share
 * a place (`1st`, `1st`, `3rd`); `names` follow the stored seat order.
 */
export function shootOutStandings(
  rows: readonly ShootOutSeatResult[],
  names: readonly string[],
): ShootOutStanding[] {
  const ranked = rows
    .map((row, index) => ({ ...row, name: names[index] ?? "" }))
    .sort((a, b) => b.total - a.total);
  const top = ranked[0]?.total;
  const tied = ranked.filter((row) => row.total === top).length > 1;
  return ranked.map((row) => {
    const place = ranked.findIndex((other) => other.total === row.total) + 1;
    return {
      ...row,
      place: placeOrdinal(place),
      winner: place === 1 && !tied,
    };
  });
}
