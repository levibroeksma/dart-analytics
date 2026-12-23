import { scoredStandings } from "@lib/game/last-standing-play";
import type { NeighboursSeatResult, NeighboursStanding } from "@lib/types";
import { targetsMarked } from "@modules/game/neighbours.engine.module";
import type { NeighboursSeatState } from "@modules/types";

/** Stored result rows as standings: more targets marked first (the winner marked all 23). `names` follow the stored seat order. */
export const neighboursStandings = (
  rows: readonly NeighboursSeatResult[],
  names: readonly string[],
): NeighboursStanding[] => scoredStandings(rows, names, (row) => row.targets);

/** Projects one folded Neighbours seat to its stored result row (`neighbours.md` §Result): targets marked out of 23 and darts thrown. */
export const neighboursSeatResult = (
  seat: NeighboursSeatState,
): NeighboursSeatResult => ({
  participantRef: seat.participantRef,
  sideKey: seat.sideKey,
  won: seat.won,
  targets: targetsMarked(seat),
  darts: seat.darts,
});

/** Guests Neighbours seats beside the owner: none (solo, fewest darts) to three (`neighbours.md` §Config & presets). */
export const NEIGHBOURS_MIN_GUESTS = 0;
export const NEIGHBOURS_MAX_GUESTS = 3;
