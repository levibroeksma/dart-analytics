import { scoredStandings } from "@lib/game/last-standing-play";
import type { PokerDartsSeatResult, PokerDartsStanding } from "@lib/types";
import type {
  PokerCategory,
  PokerDartsSeatState,
  PokerHand,
} from "@modules/types";

/** Guests Poker Darts seats beside the owner: one to three (two to four seats, `poker-darts.md` §Config & presets). */
export const POKER_DARTS_MIN_GUESTS = 1;
export const POKER_DARTS_MAX_GUESTS = 3;

const CATEGORY_LABEL: Record<PokerCategory, string> = {
  FIVE_PLUS: "Five of a kind",
  STRAIGHT_FLUSH: "Straight flush",
  FOUR: "Four of a kind",
  FULL_HOUSE: "Full house",
  FLUSH: "Flush",
  STRAIGHT: "Straight",
  THREE: "Three of a kind",
  TWO_PAIR: "Two pair",
  PAIR: "Pair",
  HIGH: "High card",
  NONE: "No hand",
};

/** A hand as shown: its category and its main group's number (`Full house · 3`); `No hand` without a live dart, `—` for none. */
export function pokerHandLabel(hand: PokerHand | null): string {
  if (!hand) return "—";
  const main = hand.groups[0];
  const label = CATEGORY_LABEL[hand.category];
  return main ? `${label} · ${main.number}` : label;
}

/** Projects one folded Poker Darts seat to its stored result row. */
export function pokerDartsSeatResult(
  seat: PokerDartsSeatState,
): PokerDartsSeatResult {
  return {
    participantRef: seat.participantRef,
    sideKey: seat.sideKey,
    points: seat.points,
    bestWin: pokerHandLabel(seat.bestWin),
    darts: seat.darts,
  };
}

/** Stored result rows as standings, most points first; equal points share a place. `names` follow the stored seat order. */
export function pokerDartsStandings(
  rows: readonly PokerDartsSeatResult[],
  names: readonly string[],
): PokerDartsStanding[] {
  return scoredStandings(rows, names, (row) => row.points);
}
