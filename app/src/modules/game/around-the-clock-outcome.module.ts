import {
  endsAtFirstFinish,
  targetsCleared,
} from "./around-the-clock-rules.module";
import { livesOutcome, scoreCompareOutcome } from "./match-outcome.module";
import { dartsThrownBy } from "./turn-log.module";
import type {
  AroundTheClockRules,
  AroundTheClockSeatState,
  MatchOutcome,
  TurnFact,
} from "./types";

/** Whether every seat has closed the same number of visits, at least one each. */
export function isRoundClosed(
  turns: readonly TurnFact[],
  seatCount: number,
): boolean {
  const last = turns.at(-1);
  return (
    last !== undefined &&
    last.completedAt !== null &&
    turns.length % seatCount === 0
  );
}

/** The match's outcome under the ending `rules` selects; a solo run reports its seat's own status. */
export function clockOutcome(
  rules: AroundTheClockRules,
  seats: readonly AroundTheClockSeatState[],
  turns: readonly TurnFact[],
): MatchOutcome {
  const soloStatus = seats[0].status === "OUT" ? "COMPLETE" : seats[0].status;
  if (rules.bedRule !== undefined && seats.length > 1)
    return bedOutcome(seats, isRoundClosed(turns, seats.length));
  if (endsAtFirstFinish(rules))
    return livesOutcome(
      seats.map((seat) => ({
        sideKey: seat.sideKey,
        finished: seat.status === "COMPLETE",
        out: seat.status === "OUT",
      })),
      soloStatus,
    );
  return scoreCompareOutcome(
    seats.map((seat) => ({
      sideKey: seat.sideKey,
      completed: seat.status === "COMPLETE",
      metric: rules.sharedClock
        ? targetsCleared(rules, seat)
        : dartsThrownBy(seat.participantRef, turns),
    })),
    rules.sharedClock ? "HIGHEST" : "LOWEST",
    soloStatus,
  );
}

const OPEN_MATCH: MatchOutcome = {
  status: "IN_PROGRESS",
  winningSideKey: null,
};

/**
 * Three in a Bed between seats, decided on a full round only: a lone seat
 * that cleared the path wins; when all cleared in the same round, the most
 * tiebreak darts in one bed win and an equal count is a tie.
 */
export function bedOutcome(
  seats: readonly AroundTheClockSeatState[],
  roundClosed: boolean,
): MatchOutcome {
  const cleared = seats.filter((seat) => seat.status === "COMPLETE");
  if (!roundClosed || cleared.length === 0) return OPEN_MATCH;
  if (cleared.length === 1)
    return { status: "COMPLETE", winningSideKey: cleared[0].sideKey };
  return scoreCompareOutcome(
    cleared.map((seat) => ({
      sideKey: seat.sideKey,
      completed: (seat.bed?.tiebreak ?? null) !== null,
      metric: seat.bed?.tiebreak ?? 0,
    })),
    "HIGHEST",
    "COMPLETE",
  );
}
