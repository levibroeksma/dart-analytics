import { placeOrdinal } from "@lib/game/last-standing-play";
import { rankMulliganSeats } from "@modules/game/mulligan.engine.module";
import type { MulliganSeatResult, MulliganStanding } from "@lib/types";
import type { MulliganSeatState } from "@modules/types";

/** Guests Mulligan seats beside the owner: one to three (two to four seats, `mulligan.md` §Config & presets). */
export const MULLIGAN_MIN_GUESTS = 1;
export const MULLIGAN_MAX_GUESTS = 3;

/** The preset list, closing order (`mulligan.md` §Config & presets). */
export const MULLIGAN_DEFAULT_NUMBERS: readonly number[] = [
  20, 19, 18, 17, 16, 15,
];

/** Whether `numbers` is a playable list: six different numbers from 1 to 20. */
export function isMulliganNumberList(numbers: readonly number[]): boolean {
  return (
    numbers.length === 6 &&
    new Set(numbers).size === 6 &&
    numbers.every((n) => Number.isInteger(n) && n >= 1 && n <= 20)
  );
}

/** A seat's current target as the play and result screens read it: `Won`, `Bull` or the board number. */
export function mulliganReachedLabel(
  seat: Pick<MulliganSeatState, "status" | "target">,
): string {
  if (seat.status === "FINISHED") return "Won";
  return seat.target === 25 ? "Bull" : String(seat.target);
}

/** Projects one folded Mulligan seat to its stored result row. */
export function mulliganSeatResult(
  seat: MulliganSeatState,
): MulliganSeatResult {
  return {
    participantRef: seat.participantRef,
    sideKey: seat.sideKey,
    reached: mulliganReachedLabel(seat),
    closed: seat.closed,
    marks: seat.marks,
    status: seat.status,
    darts: seat.darts,
    hits: seat.hits,
  };
}

/** Marks among darts thrown, as a whole percent; `–` before a dart. */
export function mulliganMarkRate(hits: number, darts: number): string {
  return darts === 0 ? "–" : `${Math.round((hits / darts) * 100)}%`;
}

/**
 * Stored result rows as standings, furthest first (`rankMulliganSeats`):
 * seats still in with equal numbers closed and marks share a place; `names`
 * follow the stored seat order. The first row is the winner.
 */
export function mulliganStandings(
  rows: readonly MulliganSeatResult[],
  names: readonly string[],
): MulliganStanding[] {
  const ranked = rankMulliganSeats(
    rows.map((row, index) => ({ ...row, name: names[index] ?? "" })),
  );
  const sharesWith = (a: MulliganSeatResult, b: MulliganSeatResult) =>
    a.status === "IN_PROGRESS" &&
    b.status === "IN_PROGRESS" &&
    a.closed === b.closed &&
    a.marks === b.marks;
  return ranked.map((row, index) => ({
    ...row,
    place: placeOrdinal(
      ranked.findIndex((other) => other === row || sharesWith(other, row)) + 1,
    ),
    closedLabel: `${row.closed}/6`,
    marksLabel: row.status === "FINISHED" ? "Bull" : `${row.marks}/3`,
    rate: mulliganMarkRate(row.hits, row.darts),
    winner: index === 0 && row.status === "FINISHED",
  }));
}
