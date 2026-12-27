import { scoredStandings } from "@lib/game/last-standing-play";
import {
  BLACKJACK_TARGET,
  blackjackRankValue,
} from "@modules/game/blackjack-darts.engine.module";
import type {
  BlackjackDartsSeatResult,
  BlackjackDartsStanding,
} from "@lib/types";
import type { BlackjackDartsSeatState, BlackjackRank } from "@modules/types";

/** Guests Blackjack Darts seats beside the owner: one to three (two to four seats, `blackjack-darts.md` §Config & presets). */
export const BLACKJACK_DARTS_MIN_GUESTS = 1;
export const BLACKJACK_DARTS_MAX_GUESTS = 3;

/** A finished visit's rank as shown: `Blackjack`, `21`, its total, or `Bust`. */
export function blackjackRankLabel(rank: BlackjackRank, total: number): string {
  if (rank === "BLACKJACK") return "Blackjack";
  if (rank === "TWENTY_ONE") return String(BLACKJACK_TARGET);
  return rank === "BUST" ? "Bust" : String(total);
}

/** Projects one folded Blackjack Darts seat to its stored result row; a seat that never finished its visit ranks by its total so far. */
export function blackjackDartsSeatResult(
  seat: BlackjackDartsSeatState,
): BlackjackDartsSeatResult {
  return {
    participantRef: seat.participantRef,
    sideKey: seat.sideKey,
    total: seat.total,
    darts: seat.darts,
    rank: seat.rank ?? "TOTAL",
    roundsWon: seat.roundsWon,
  };
}

/**
 * Stored result rows as standings: most rounds won first, or the best hand
 * (rank, then total) in a game of one round. Equal seats share a place; the
 * single best seat is the winner, a shared best a draw.
 * `names` follow the stored seat order.
 */
export function blackjackDartsStandings(
  rows: readonly BlackjackDartsSeatResult[],
  names: readonly string[],
): BlackjackDartsStanding[] {
  return scoredStandings(
    rows,
    names,
    (row) => row.roundsWon ?? blackjackRankValue(row.rank, row.total),
  ).map((row) => ({
    ...row,
    rankLabel:
      row.roundsWon === null
        ? blackjackRankLabel(row.rank, row.total)
        : `${row.roundsWon} won`,
  }));
}
