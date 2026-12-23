import { scoredStandings } from "@lib/game/last-standing-play";
import type { BowlsDartsSeatResult, BowlsDartsStanding } from "@lib/types";
import type { BowlsDartsSeatState } from "@modules/types";

/** Guests Bowls Darts seats beside the owner: exactly one (two sides, `bowls-darts.md` §Config & presets). */
export const BOWLS_DARTS_MIN_GUESTS = 1;
export const BOWLS_DARTS_MAX_GUESTS = 1;

/** Projects one folded Bowls Darts seat to its stored result row. */
export function bowlsDartsSeatResult(
  seat: BowlsDartsSeatState,
): BowlsDartsSeatResult {
  const { participantRef, sideKey, won, score, endsWon, bestEnd } = seat;
  return { participantRef, sideKey, won, score, endsWon, bestEnd };
}

/** Stored result rows as standings: the higher score first (the winner reached the target). `names` follow the stored seat order. */
export function bowlsDartsStandings(
  rows: readonly BowlsDartsSeatResult[],
  names: readonly string[],
): BowlsDartsStanding[] {
  return scoredStandings(rows, names, (row) => row.score);
}
