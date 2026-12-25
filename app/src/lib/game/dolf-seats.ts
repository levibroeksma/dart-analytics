import { DOLF_HOLES } from "@modules/game/dolf.engine.module";
import type { DolfSeatResult } from "@lib/types";
import type { DolfSeatState } from "@modules/types";

const HOLES_PER_LINE = 5;
const LINE_STARTS = Array.from(
  { length: DOLF_HOLES / HOLES_PER_LINE },
  (_, line) => line * HOLES_PER_LINE,
);

/** A score against par: `+3` over, `E` level, `-2` under. */
export function dolfParLabel(score: number): string {
  if (score === 0) return "E";
  return score > 0 ? `+${score}` : String(score);
}

const holeLine = (scores: readonly number[]) =>
  scores.length > 0 ? scores.map(dolfParLabel).join(" ") : "—";

/** Projects one folded DOLF seat to its stored result row: total against par, named-dart counts, bonus darts and the hole scores in four lines of five. */
export function dolfSeatResult(seat: DolfSeatState): DolfSeatResult {
  return {
    participantRef: seat.participantRef,
    sideKey: seat.sideKey,
    total: dolfParLabel(seat.total),
    eagles: seat.names.EAGLE,
    birdies: seat.names.BIRDIE,
    pars: seat.names.PAR,
    bogeys: seat.names.BOGEY,
    bonusDarts: seat.bonusDarts,
    holes: LINE_STARTS.map((start) =>
      holeLine(seat.holeScores.slice(start, start + HOLES_PER_LINE)),
    ),
  };
}
