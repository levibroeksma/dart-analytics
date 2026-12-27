import { scoredStandings } from "@lib/game/last-standing-play";
import type { LawnDartsSeatResult, LawnDartsStanding } from "@lib/types";
import type { LawnDartsSeatState } from "@modules/types";

/** Stored result rows as standings: the higher total first (the winner stands on the winning total). `names` follow the stored seat order. */
export const lawnDartsStandings = (
  rows: readonly LawnDartsSeatResult[],
  names: readonly string[],
): LawnDartsStanding[] => scoredStandings(rows, names, (row) => row.score);

/** Projects one folded Lawn Darts seat to its stored result row. */
export const lawnDartsSeatResult = ({
  participantRef,
  sideKey,
  won,
  score,
  ringers,
  busts,
}: LawnDartsSeatState): LawnDartsSeatResult => ({
  participantRef,
  sideKey,
  won,
  score,
  ringers,
  busts,
});

/** Guests Lawn Darts seats beside the owner: exactly one (two sides, `lawn-darts-indoor.md` §Features). */
export const LAWN_DARTS_MIN_GUESTS = 1;
export const LAWN_DARTS_MAX_GUESTS = 1;
