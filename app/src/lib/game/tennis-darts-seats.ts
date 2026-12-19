import { scoredStandings } from "@lib/game/last-standing-play";
import type { TennisDartsSeatResult, TennisDartsStanding } from "@lib/types";
import type { TennisDartsSeatState } from "@modules/types";

/** Guests Tennis Darts seats beside the owner: exactly one (`tennis-darts.md` §Objective). */
export const TENNIS_DARTS_MIN_GUESTS = 1;
export const TENNIS_DARTS_MAX_GUESTS = 1;

/** Projects one folded Tennis Darts seat to its stored result row. */
export function tennisDartsSeatResult(
  seat: TennisDartsSeatState,
): TennisDartsSeatResult {
  return {
    participantRef: seat.participantRef,
    sideKey: seat.sideKey,
    won: seat.won,
    sets: seat.sets,
    setGames: [...seat.setGames],
    gamesWon: seat.gamesWon,
    pointsWon: seat.pointsWon,
    aces: seat.aces,
  };
}

/** Stored result rows as standings: the match winner first. `names` follow the stored seat order. */
export function tennisDartsStandings(
  rows: readonly TennisDartsSeatResult[],
  names: readonly string[],
): TennisDartsStanding[] {
  return scoredStandings(rows, names, (row) => (row.won ? 1 : 0));
}
