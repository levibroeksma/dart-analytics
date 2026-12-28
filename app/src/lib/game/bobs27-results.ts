import {
  doublesPathTargetLabel,
  isIntendedHit,
} from "@lib/game/doubles-path-play";
import { matchWinnerName } from "@lib/game/match-result-text";
import { accuracyDisplay } from "@lib/game/play-visit-stats";
import { doublesPath, targetAt } from "@modules/game/board-progression.module";
import type { Bobs27Snapshot, SeatFact } from "@lib/types";
import type {
  BoardTarget,
  Bobs27SeatState,
  Bobs27State,
  TurnFact,
} from "@modules/types";
import type { Bobs27ResultsSnapshot, Bobs27SeatResult } from "./types";

/** The double a seat throws at along the doubles path. */
export function bobs27TargetOf(seat: Bobs27SeatState): BoardTarget {
  return targetAt(doublesPath(), seat.targetIndex);
}

/** One seat's results, its double hit rate counted over its own darts. */
function statsFor(
  seat: Bobs27SeatState,
  turns: readonly TurnFact[],
): Bobs27SeatResult {
  const darts = turns
    .filter((turn) => turn.participantRef === seat.participantRef)
    .flatMap((turn) => turn.darts);
  const hits = darts.filter(isIntendedHit);
  return {
    participantRef: seat.participantRef,
    sideKey: seat.sideKey,
    score: seat.score,
    darts: darts.length,
    doubleHitRate: accuracyDisplay(hits.length, darts.length),
    highestNumberReached: doublesPathTargetLabel(bobs27TargetOf(seat)),
  };
}

/** The stored results of a finished game: its outcome and each seat's row. */
export function bobs27Results(
  state: Bobs27State,
  turns: readonly TurnFact[],
): Bobs27ResultsSnapshot {
  return {
    status: state.status as Bobs27ResultsSnapshot["status"],
    winningSideKey: state.winningSideKey,
    seats: state.seats.map((seat) => statsFor(seat, turns)),
  };
}

/** The results title: the 1v1 winner, else a tie, a game over or how a solo run ended. */
export function bobs27ResultsTitle(
  snapshot: Bobs27ResultsSnapshot | null,
  seats: readonly SeatFact[],
  mode: Bobs27Snapshot["mode"] | undefined,
): string {
  const winner = matchWinnerName(seats, snapshot?.winningSideKey ?? null);
  if (winner) return `${winner} wins!`;
  const status = snapshot?.status;
  if (status === "TIE") return "It's a tie!";
  if (status === "LOST") return "Game over!";
  return mode === "EASY" ? "Run complete!" : "Winner!";
}
