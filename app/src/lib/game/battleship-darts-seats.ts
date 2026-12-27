import { scoredStandings } from "@lib/game/last-standing-play";
import type {
  BattleshipDartsSeatResult,
  BattleshipDartsStanding,
} from "@lib/types";
import type { BattleshipDartsSeatState } from "@modules/types";

/** Stored result rows as standings: more ships sunk first (the winner sank the whole fleet). `names` follow the stored seat order. */
export const battleshipDartsStandings = (
  rows: readonly BattleshipDartsSeatResult[],
  names: readonly string[],
): BattleshipDartsStanding[] => scoredStandings(rows, names, (row) => row.sunk);

/** Projects one folded Battleship Darts seat to its stored result row (`battleship-darts.md` §Result). */
export const battleshipDartsSeatResult = ({
  participantRef,
  sideKey,
  won,
  sunk,
  hits,
  darts,
}: BattleshipDartsSeatState): BattleshipDartsSeatResult => ({
  participantRef,
  sideKey,
  won,
  sunk,
  hits,
  darts,
});

/** A seat's hit rate as a whole percentage of its darts; a dash before its first dart. */
export const hitRateLabel = (row: { hits: number; darts: number }): string =>
  row.darts === 0 ? "–" : `${Math.round((row.hits / row.darts) * 100)}%`;

/** Guests Battleship Darts seats beside the owner: exactly one (head to head, `battleship-darts.md` §Config & presets). */
export const BATTLESHIP_DARTS_MIN_GUESTS = 1;
export const BATTLESHIP_DARTS_MAX_GUESTS = 1;
