import { scoredStandings } from "@lib/game/last-standing-play";
import {
  MARKS_TO_CLOSE_BED,
  closedBeds,
} from "@modules/game/shove-hapenny.engine.module";
import type { ShoveHapennySeatResult, ShoveHapennyStanding } from "@lib/types";
import type { ShoveHapennySeatState } from "@modules/types";

/** Guests Shove Ha'penny seats beside the owner: exactly one (two seats, `shove-hapenny.md` §Config & presets). */
export const SHOVE_HAPENNY_MIN_GUESTS = 1;
export const SHOVE_HAPENNY_MAX_GUESTS = 1;

/** Marks on a seat's beds, its own and the ones gifted to it. */
export const bedMarks = (seat: Pick<ShoveHapennySeatState, "marks">): number =>
  seat.marks.reduce((sum, marks) => sum + marks, 0);

/** Projects one folded Shove Ha'penny seat to its stored result row. */
export function shoveHapennySeatResult(
  seat: ShoveHapennySeatState,
): ShoveHapennySeatResult {
  return {
    participantRef: seat.participantRef,
    sideKey: seat.sideKey,
    closed: closedBeds(seat),
    marks: bedMarks(seat),
    gifted: seat.gifted,
    lost: seat.lost,
    darts: seat.darts,
    beds: seat.marks.length,
  };
}

/**
 * Stored result rows as standings, furthest first: beds closed, then marks;
 * the seat that closed them all wins. `names` follow the stored seat order.
 */
export function shoveHapennyStandings(
  rows: readonly ShoveHapennySeatResult[],
  names: readonly string[],
): ShoveHapennyStanding[] {
  return scoredStandings(
    rows,
    names,
    (row) => row.closed * (row.beds * MARKS_TO_CLOSE_BED + 1) + row.marks,
  ).map((row) => ({
    ...row,
    closedLabel: `${row.closed}/${row.beds}`,
    marksLabel: `${row.marks}/${row.beds * MARKS_TO_CLOSE_BED}`,
  }));
}
