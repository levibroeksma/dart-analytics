import type { EnglishCricketSeatResult } from "@lib/types";
import type { EnglishCricketSeatState } from "@modules/types";

/** Projects one folded English Cricket seat to its stored result row. */
export function englishCricketSeatResult(
  seat: EnglishCricketSeatState,
): EnglishCricketSeatResult {
  return {
    participantRef: seat.participantRef,
    sideKey: seat.sideKey,
    runs: seat.runs,
    battingVisits: seat.battingVisits,
    bestVisit: seat.bestVisit,
    wickets: seat.wickets,
  };
}
