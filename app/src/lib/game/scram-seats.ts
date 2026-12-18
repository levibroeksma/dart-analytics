import { totalStandings } from "@lib/game/last-standing-play";
import type { ScramSeatResult } from "@lib/types";
import type { ScramSeatState } from "@modules/types";

/** Projects one folded Scram seat to its stored result row. */
export function scramSeatResult(seat: ScramSeatState): ScramSeatResult {
  return {
    participantRef: seat.participantRef,
    sideKey: seat.sideKey,
    total: seat.total,
    best: seat.best,
    stopDarts: seat.stopDarts,
  };
}

/** Stored result rows as standings, higher Scorer total first; equal totals share first place and neither wins (`totalStandings`). */
export const scramStandings = totalStandings<ScramSeatResult>;
