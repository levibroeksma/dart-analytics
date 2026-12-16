import { judgementLabel } from "@lib/game/play-screen.data";
import { placedSeatResult } from "@lib/game/last-standing-play";
import type { HighAndLowSeatResult } from "@lib/types";
import type { HighAndLowJudgement, HighAndLowSeatState } from "@modules/types";

/** Guests High and Low seats beside the owner: one to three (two to four seats, `high-and-low.md` §Config & presets). */
export const HIGH_AND_LOW_MIN_GUESTS = 1;
export const HIGH_AND_LOW_MAX_GUESTS = 3;

/** How a visit went: `Set` (opening visit or re-throw), `Beat`, `Miss`; `—` before one. */
export const highAndLowResultLabel = (last: HighAndLowJudgement | null) =>
  judgementLabel({ SET: "Set", BEAT: "Beat", MISS: "Miss" }, last);

/** Projects one folded High and Low seat to its stored result row. */
export function highAndLowSeatResult(
  seat: HighAndLowSeatState,
): HighAndLowSeatResult {
  return { ...placedSeatResult(seat), lives: seat.lives };
}
