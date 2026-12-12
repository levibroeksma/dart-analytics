import type { BowlingDartsSeatResult } from "@lib/types";
import type { BowlingDartsSeatState, BowlingFrame } from "@modules/types";

/** One frame's result line: its marks, then its score (`X · 30`, `7 / · 15`, `3 - · 3`). */
export function bowlingFrameLabel(frame: BowlingFrame): string {
  return `${frame.marks.join(" ")} · ${frame.score ?? "—"}`;
}

/** Projects one folded Bowling Darts seat to its stored result row: the ten frames, then any tie-break pins. */
export function bowlingDartsSeatResult(
  seat: BowlingDartsSeatState,
): BowlingDartsSeatResult {
  return {
    participantRef: seat.participantRef,
    sideKey: seat.sideKey,
    total: seat.total,
    frames: seat.frames.map(bowlingFrameLabel),
    tieBreak: seat.tieBreaks.length > 0 ? seat.tieBreaks.join(" · ") : "—",
  };
}
