import type { OversSeatResult } from "@lib/types";
import type { OversJudgement, OversSeatState } from "@modules/types";

const RESULT_LABELS: Record<OversJudgement, string> = {
  OPEN: "Set",
  BEAT: "Beat",
  FAIL: "Fail",
};

/** How a visit went: `Set` (the opening visit), `Beat`, `Fail`; `—` before one. */
export function oversResultLabel(last: OversJudgement | null): string {
  return last === null ? "—" : RESULT_LABELS[last];
}

/** A seat's visit average to one decimal (`54.3`), `—` before a visit. */
export function oversAverage(seat: OversSeatState): string {
  return seat.visits > 0 ? (seat.total / seat.visits).toFixed(1) : "—";
}

/** Projects one folded Overs seat to its stored result row. */
export function oversSeatResult(seat: OversSeatState): OversSeatResult {
  return {
    participantRef: seat.participantRef,
    sideKey: seat.sideKey,
    lives: seat.lives,
    out: seat.outRound === null ? "—" : `Round ${seat.outRound}`,
    visits: seat.visits,
    average: oversAverage(seat),
    highest: seat.highest,
  };
}
