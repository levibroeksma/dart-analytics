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

/** Each category's short name; `true` adds the main group's number (`Four 19`). Short enough for a compact seat tile and a results cell. */
const CATEGORY_LABEL: Record<PokerCategory, [string, boolean]> = {
  FIVE_PLUS: ["Five+", true],
  STRAIGHT_FLUSH: ["Str. flush", false],
  FOUR: ["Four", true],
  FULL_HOUSE: ["Full house", false],
  FLUSH: ["Flush", false],
  STRAIGHT: ["Straight", false],
  THREE: ["Three", true],
  TWO_PAIR: ["Two pair", false],
  PAIR: ["Pair", true],
  HIGH: ["High", true],
  NONE: ["No hand", false],
};

/** A hand as shown: its short category, with the main group's number where it names the hand (`Four 19`, `Flush`); `—` for none. */
export function pokerHandLabel(hand: PokerHand | null): string {
  if (!hand) return "—";
  const [label, withNumber] = CATEGORY_LABEL[hand.category];
  const main = hand.groups[0];
  return withNumber && main ? `${label} ${main.number}` : label;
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
