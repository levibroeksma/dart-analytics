import { matchWinnerName, timedRunsTitle } from "@lib/game/match-result-text";
import type { DoublesTrainingSnapshot, SeatFact } from "@lib/types";
import type { DoublesTrainingResultsSnapshot } from "./types";

/** Why a 1v1 was won when no game over decided it: the race of Hard and Challenge, or Easy's hit count. */
const WIN_REASONS: Record<DoublesTrainingSnapshot["mode"], string> = {
  EASY: "most doubles hit",
  HARD: "first to finish",
  CHALLENGE: "first to finish",
};

/** The results title: a timed session's runs, a tie, the 1v1 winner and why, or how a solo run ended. */
export function doublesTrainingResultsTitle(
  results: DoublesTrainingResultsSnapshot,
  seats: readonly SeatFact[],
  mode: DoublesTrainingSnapshot["mode"],
): string {
  const [seat] = results.seats;
  const timed = timedRunsTitle(seat.runs, seat.reached);
  if (timed) return timed;
  if (results.status === "TIE") return "Tie — same doubles hit!";
  const winner = matchWinnerName(seats, results.winningSideKey);
  const out = results.seats.find((row) => row.gameOver);
  if (!winner) return out ? "Game over!" : "Session complete";
  const loser = out && matchWinnerName(seats, out.sideKey);
  const reason = loser ? `${loser} is game over` : WIN_REASONS[mode];
  return `${winner} wins — ${reason}!`;
}
