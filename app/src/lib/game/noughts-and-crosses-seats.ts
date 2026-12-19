import { scoredStandings } from "@lib/game/last-standing-play";
import type {
  NoughtsAndCrossesSeatResult,
  NoughtsAndCrossesStanding,
} from "@lib/types";
import type { NoughtsAndCrossesSeatState } from "@modules/types";

/** Guests Noughts and Crosses seats beside the owner: exactly one (two sides, `noughts-and-crosses.md` §Config & presets). */
export const NOUGHTS_AND_CROSSES_MIN_GUESTS = 1;
export const NOUGHTS_AND_CROSSES_MAX_GUESTS = 1;

/** A mark as drawn on screen: the cross as X, the nought as a ring (the mono font's letter O reads as a zero). */
export function markGlyph(mark: "X" | "O"): string {
  return mark === "O" ? "◯" : "X";
}

/** Projects one folded Noughts and Crosses seat to its stored result row. */
export function noughtsAndCrossesSeatResult(
  seat: NoughtsAndCrossesSeatState,
): NoughtsAndCrossesSeatResult {
  return {
    participantRef: seat.participantRef,
    sideKey: seat.sideKey,
    mark: seat.mark,
    won: seat.won,
    claimed: seat.claimed,
    darts: seat.darts,
  };
}

/** Stored result rows as standings: the line's maker first; a draw shares first place and names no winner; marks as drawn on screen. `names` follow the stored seat order. */
export function noughtsAndCrossesStandings(
  rows: readonly NoughtsAndCrossesSeatResult[],
  names: readonly string[],
): NoughtsAndCrossesStanding[] {
  return scoredStandings(rows, names, (row) => (row.won ? 1 : 0)).map(
    (row) => ({ ...row, mark: markGlyph(row.mark) }),
  );
}
