import { judgementLabel } from "@lib/game/play-screen.data";
import { placedSeatResult } from "@lib/game/last-standing-play";
import type { KnockoutSeatResult } from "@lib/types";
import type { KnockoutJudgement, KnockoutSeatState } from "@modules/types";

/** Guests Knockout seats beside the owner: two or three (three or four seats, `knockout.md` §Objective). */
export const KNOCKOUT_MIN_GUESTS = 2;
export const KNOCKOUT_MAX_GUESTS = 3;

/** How a visit went: `Set` (the opening visit), `Survived`, `Strike`; `—` before one. */
export const knockoutResultLabel = (last: KnockoutJudgement | null): string =>
  judgementLabel({ OPEN: "Set", SURVIVE: "Survived", STRIKE: "Strike" }, last);

/** Projects one folded Knockout seat to its stored result row. */
export function knockoutSeatResult(
  seat: KnockoutSeatState,
): KnockoutSeatResult {
  return { ...placedSeatResult(seat), strikes: seat.strikes };
}
