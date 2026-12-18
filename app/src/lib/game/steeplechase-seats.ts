import { placeOrdinal } from "@lib/game/last-standing-play";
import { rankSteeplechaseSeats } from "@modules/game/steeplechase.engine.module";
import type { SteeplechaseSeatResult, SteeplechaseStanding } from "@lib/types";
import type { SteeplechaseSeatState } from "@modules/types";

/** Guests Steeplechase seats beside the owner: one to three (two to four seats, `steeplechase.md` §Config & presets). */
export const STEEPLECHASE_MIN_GUESTS = 1;
export const STEEPLECHASE_MAX_GUESTS = 3;

/** The segment a seat reached, as the results read it: `Finished`, `Bull` or the board number. */
export function steeplechaseReachedLabel(
  seat: Pick<SteeplechaseSeatState, "status" | "target">,
): string {
  if (seat.status === "FINISHED") return "Finished";
  return seat.target === 25 ? "Bull" : String(seat.target);
}

/** Projects one folded Steeplechase seat to its stored result row. */
export function steeplechaseSeatResult(
  seat: SteeplechaseSeatState,
): SteeplechaseSeatResult {
  return {
    participantRef: seat.participantRef,
    sideKey: seat.sideKey,
    reached: steeplechaseReachedLabel(seat),
    cleared: seat.cleared,
    status: seat.status,
    outOrder: seat.outOrder,
    visits: seat.visits,
  };
}

const STATUS_LABEL = { FINISHED: "Won", OUT: "Out", IN_PROGRESS: "In" };

/**
 * Stored result rows as standings, furthest first (`rankSteeplechaseSeats`):
 * only seats still in at an equal position share a place; `names` follow the
 * stored seat order. The first row is the winner.
 */
export function steeplechaseStandings(
  rows: readonly SteeplechaseSeatResult[],
  names: readonly string[],
): SteeplechaseStanding[] {
  const ranked = rankSteeplechaseSeats(
    rows.map((row, index) => ({ ...row, name: names[index] ?? "" })),
  );
  const sharesWith = (a: SteeplechaseSeatResult, b: SteeplechaseSeatResult) =>
    a.status === "IN_PROGRESS" &&
    b.status === "IN_PROGRESS" &&
    a.cleared === b.cleared;
  return ranked.map((row, index) => {
    const place =
      ranked.findIndex((other) => other === row || sharesWith(other, row)) + 1;
    return {
      ...row,
      state: STATUS_LABEL[row.status],
      place: placeOrdinal(place),
      winner: index === 0,
    };
  });
}
