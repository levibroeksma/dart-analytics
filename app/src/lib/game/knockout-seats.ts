import { judgementLabel, visitAverageLabel } from "@lib/game/play-screen.data";
import type { KnockoutSeatResult } from "@lib/types";
import type { KnockoutJudgement, KnockoutSeatState } from "@modules/types";

/** Guests Knockout seats beside the owner: two or three (three or four seats, `knockout.md` §Objective). */
export const KNOCKOUT_MIN_GUESTS = 2;
export const KNOCKOUT_MAX_GUESTS = 3;

/** How a visit went: `Set` (the opening visit), `Survived`, `Strike`; `—` before one. */
export const knockoutResultLabel = (last: KnockoutJudgement | null): string =>
  judgementLabel({ OPEN: "Set", SURVIVE: "Survived", STRIKE: "Strike" }, last);

/** A finishing place as an ordinal (`1st`, `2nd`, `3rd`, `4th`); the seat still in is 1st. */
export function knockoutPlace(seat: KnockoutSeatState): string {
  const place = seat.outPlace ?? 1;
  return `${place}${["st", "nd", "rd"][place - 1] ?? "th"}`;
}

/** Projects one folded Knockout seat to its stored result row. */
export function knockoutSeatResult(
  seat: KnockoutSeatState,
): KnockoutSeatResult {
  return {
    participantRef: seat.participantRef,
    sideKey: seat.sideKey,
    place: knockoutPlace(seat),
    strikes: seat.strikes,
    visits: seat.visits,
    average: visitAverageLabel(seat),
    highest: seat.highest,
  };
}
