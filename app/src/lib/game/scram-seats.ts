import { placeOrdinal } from "@lib/game/last-standing-play";
import type { ScramSeatResult, ScramStanding } from "@lib/types";
import type { ScramSeatState } from "@modules/types";

/** Projects one folded Scram seat to its stored result row. */
export function scramSeatResult(seat: ScramSeatState): ScramSeatResult {
  return {
    participantRef: seat.participantRef,
    sideKey: seat.sideKey,
    total: seat.total,
    best: seat.best,
    stopDarts: seat.stopDarts,
  };
}

/**
 * Stored result rows as standings, higher Scorer total first: equal totals
 * share first place and neither row is the winner; `names` follow the
 * stored seat order.
 */
export function scramStandings(
  rows: readonly ScramSeatResult[],
  names: readonly string[],
): ScramStanding[] {
  const ranked = rows
    .map((row, index) => ({ ...row, name: names[index] ?? "" }))
    .sort((a, b) => b.total - a.total);
  const tied = ranked.length > 1 && ranked[0].total === ranked[1].total;
  return ranked.map((row, index) => ({
    ...row,
    place: placeOrdinal(tied ? 1 : index + 1),
    winner: index === 0 && !tied,
  }));
}
