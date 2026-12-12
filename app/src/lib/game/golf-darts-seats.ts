import { GOLF_DARTS_HOLES } from "@modules/game/golf-darts.engine.module";
import type { GolfDartsSeatResult } from "@lib/types";
import type { GolfDartsSeatState } from "@modules/types";

/** Projects one folded Golf Darts seat to its stored result row: the nine holes, then any playoff counts. */
export function golfDartsSeatResult(
  seat: GolfDartsSeatState,
): GolfDartsSeatResult {
  const playoff = seat.holeStrokes.slice(GOLF_DARTS_HOLES);
  return {
    participantRef: seat.participantRef,
    sideKey: seat.sideKey,
    strokes: seat.strokes,
    holeStrokes: seat.holeStrokes.slice(0, GOLF_DARTS_HOLES),
    playoff: playoff.length > 0 ? playoff.join(" · ") : "—",
  };
}
