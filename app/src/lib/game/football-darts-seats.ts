import type { FootballDartsSeatResult } from "@lib/types";
import type { FootballDartsSeatState } from "@modules/types";

/** Projects one folded Football Darts seat to its stored result row. */
export function footballDartsSeatResult(
  seat: FootballDartsSeatState,
): FootballDartsSeatResult {
  return {
    participantRef: seat.participantRef,
    sideKey: seat.sideKey,
    goals: seat.goals,
    possessions: seat.possessions,
    visits: seat.visits,
  };
}
