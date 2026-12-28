import { matchWinnerName } from "@lib/game/match-result-text";
import { accuracyDisplay } from "@lib/game/play-visit-stats";
import {
  BASEBALL_INNINGS,
  bestGameOf,
  sessionRunsOf,
} from "@modules/game/baseball.engine.module";
import type { SeatFact } from "@lib/types";
import type { BaseballSeatState, TurnFact } from "@modules/types";
import type { BaseballResultsSnapshot, BaseballSeatResult } from "./types";

/** The 0-indexed inning of a seat's `visitIndex`th visit; a timed session's next game starts over. */
export function inningIndexOf(visitIndex: number): number {
  return visitIndex % BASEBALL_INNINGS;
}

/** One seat's results, its accuracy replayed from its own darts: dart i was thrown in the inning of visit floor(i / 3). */
export function baseballSeatResult(
  seat: BaseballSeatState,
  turns: readonly TurnFact[],
): BaseballSeatResult {
  const darts = turns
    .filter((turn) => turn.participantRef === seat.participantRef)
    .flatMap((turn) => turn.darts);
  const hits = darts.filter(
    (dart, index) =>
      dart.hitTargetNumber === inningIndexOf(Math.floor(index / 3)) + 1,
  ).length;
  const best = Math.max(...seat.runsPerInning);
  return {
    participantRef: seat.participantRef,
    sideKey: seat.sideKey,
    runs: seat.runs,
    accuracy: accuracyDisplay(hits, darts.length),
    bestInning: best > 0 ? seat.runsPerInning.indexOf(best) + 1 : null,
    runsPerInning: [...seat.runsPerInning],
    ...(seat.games
      ? {
          gamesCompleted: seat.games.completed,
          bestGame: bestGameOf(seat),
          totalRuns: sessionRunsOf(seat),
          totalDarts: darts.length,
        }
      : {}),
  };
}

/** The results title: time or nine innings for a solo game, else the winner or a tie. */
export function baseballResultsTitle(
  snapshot: BaseballResultsSnapshot | null,
  seats: readonly SeatFact[],
  timed: boolean,
): string {
  if (timed) return "Time's up";
  if (!snapshot || snapshot.seats.length === 1) return "Nine innings played";
  if (snapshot.status === "TIE") return "Tie — same runs!";
  const winner = matchWinnerName(seats, snapshot.winningSideKey);
  return winner ? `${winner} wins!` : "Session complete";
}
