import { matchWinnerName } from "@lib/game/match-result-text";
import { rulesOf } from "@modules/game/around-the-clock.engine.module";
import type { AroundTheClockEngineConfig, SeatFact } from "@lib/types";
import type { AroundTheClockResultsSnapshot } from "./types";

/** The title a solo run earns: out of the run, or a timed run's laps; null otherwise. */
function soloTitle(snapshot: AroundTheClockResultsSnapshot): string | null {
  const [seat, other] = snapshot.seats;
  if (other) return null;
  if (seat.out) return `Out on ${seat.targetAtEnd}`;
  if (seat.laps != null) {
    return `Time — ${seat.laps} laps, on ${seat.targetAtEnd}`;
  }
  return null;
}

/** What a match is compared on: what a tie shares, and what the winner had, `null` when winning needs no comparison to explain. */
function comparedOn(rules: ReturnType<typeof rulesOf>): {
  tie: string;
  win: string | null;
} {
  if (rules.sharedClock) return { tie: "same progress", win: "most targets" };
  if (rules.bedRule) return { tie: "same tiebreak", win: null };
  const isOutright = [
    rules.lives !== undefined,
    rules.gameOver,
    rules.race,
  ].some(Boolean);
  return { tie: "same darts", win: isOutright ? null : "fewest darts" };
}

/** The results title: how a solo run ended, a tie, or the winner and what decided it. */
export function clockResultsTitle(
  snapshot: AroundTheClockResultsSnapshot,
  seats: readonly SeatFact[],
  config: AroundTheClockEngineConfig,
): string {
  const solo = soloTitle(snapshot);
  if (solo) return solo;
  const { tie, win } = comparedOn(rulesOf(config));
  if (snapshot.status === "TIE") return `Tie — ${tie}!`;
  const winner = matchWinnerName(seats, snapshot.winningSideKey);
  if (!winner) return "Session complete";
  return win ? `${winner} wins — ${win}!` : `${winner} wins!`;
}
