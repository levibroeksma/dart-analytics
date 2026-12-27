import { holeLines } from "@lib/game/hole-lines";
import type { DolfSeatResult } from "@lib/types";
import type { DolfSeatState } from "@modules/types";

/** A score against par: `+3` over, `E` level, `-2` under. */
export function dolfParLabel(score: number): string {
  if (score === 0) return "E";
  return score > 0 ? `+${score}` : String(score);
}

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
    holes: holeLines(seat.holeScores, seat.firstHole, dolfParLabel),
  };
}
