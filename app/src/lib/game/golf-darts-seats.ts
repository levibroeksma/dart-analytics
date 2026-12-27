import { holeLines } from "@lib/game/hole-lines";
import type { GolfDartsSeatResult } from "@lib/types";
import type { GolfDartsSeatState } from "@modules/types";

/** Projects one folded Golf Darts seat to its stored result row: the round's holes, one by one and in lines of five, then any playoff counts. */
export function golfDartsSeatResult(
  seat: GolfDartsSeatState,
): GolfDartsSeatResult {
  const holeStrokes = seat.holeStrokes.slice(0, seat.holes);
  const playoff = seat.holeStrokes.slice(seat.holes);
  return {
    participantRef: seat.participantRef,
    sideKey: seat.sideKey,
    strokes: seat.strokes,
    holeStrokes,
    holeLines: holeLines(holeStrokes, 1, String),
    playoff: playoff.length > 0 ? playoff.join(" · ") : "—",
  };
}
