import { judgementLabel, visitAverageLabel } from "@lib/game/play-screen.data";
import type { OversSeatResult } from "@lib/types";
import type { OversJudgement, OversSeatState } from "@modules/types";

const RESULT_LABELS: Record<OversJudgement, string> = {
  OPEN: "Set",
  BEAT: "Beat",
  FAIL: "Fail",
};

/** How a visit went: `Set` (the opening visit), `Beat`, `Fail`; `—` before one. */
export function oversResultLabel(last: OversJudgement | null): string {
  return judgementLabel(RESULT_LABELS, last);
}

/** Projects one folded Overs seat to its stored result row. */
export function oversSeatResult(seat: OversSeatState): OversSeatResult {
  return {
    participantRef: seat.participantRef,
    sideKey: seat.sideKey,
    lives: seat.lives,
    out: seat.outRound === null ? "—" : `Round ${seat.outRound}`,
    visits: seat.visits,
    average: visitAverageLabel(seat),
    highest: seat.highest,
  };
}
