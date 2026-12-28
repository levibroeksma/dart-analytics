import { blackjackRankLabel } from "@lib/game/blackjack-darts-seats";
import { pokerHandLabel } from "@lib/game/poker-darts-seats";
import { steeplechaseReachedLabel } from "@lib/game/steeplechase-seats";
import {
  finalLine,
  seatIn,
  seatPresenter,
  valueCell,
} from "@lib/stats/replay-presenters/shared";
import { blackjackTotal } from "@modules/game/blackjack-darts.engine.module";
import { goldHuntVisitResult } from "@modules/game/gold-hunt.engine.module";
import type { ReplayPresenter } from "@lib/types";
import type {
  BattleshipDartsSeatState,
  BlackjackDartsSeatState,
  BlackjackDartsState,
  GoldHuntSeatState,
  HareAndHoundsSeatState,
  NoughtsAndCrossesSeatState,
  PokerDartsSeatState,
  SteeplechaseSeatState,
} from "@modules/types";

/**
 * Hare and Hounds, read off the play page: the steps the visit moved, the
 * number the thrower stands on after it and its steps; the session line is
 * each seat's steps.
 */
export const HARE_AND_HOUNDS = seatPresenter<HareAndHoundsSeatState>(
  (prior, seat) => {
    return [
      ["Moved", seat.steps - prior.steps],
      ["On", seat.number],
      ["Steps", seat.steps],
    ];
  },
  "Steps",
  (seat) => seat.steps,
);

/**
 * Gold Hunt, read off the play page: `Gold`, `Wrap` or `0` for the visit,
 * and the thrower's running score and gold after it; the session line is
 * each seat's gold.
 */
export const GOLD_HUNT = seatPresenter<GoldHuntSeatState>(
  (prior, seat) => [
    ["Result", goldHuntVisitResult(prior, seat)],
    ["Score", seat.running],
    ["Gold", seat.gold],
  ],
  "Gold",
  (seat) => seat.gold,
);

/**
 * Steeplechase: the segment the visit faced, whether it cleared it (`Clear`,
 * `Miss`, `Out` on the third blank) and the segments cleared after it; the
 * session line is each seat's segments cleared.
 */
export const STEEPLECHASE = seatPresenter<SteeplechaseSeatState>(
  (prior, seat) => [
    ["Segment", steeplechaseReachedLabel(prior)],
    [
      "Result",
      seat.cleared > prior.cleared
        ? "Clear"
        : seat.status === "OUT"
          ? "Out"
          : "Miss",
    ],
    ["Cleared", seat.cleared],
  ],
  "Cleared",
  (seat) => seat.cleared,
);

/** The hand a Blackjack Darts turn ended on: `—` while its visit is unfinished. */
function blackjackHandLabel(seat: BlackjackDartsSeatState): string {
  const isThrowing = seat.darts > 0 && !seat.done;
  if (isThrowing || seat.lastHand === null) return "—";
  return blackjackRankLabel(seat.lastHand.rank, seat.lastHand.total);
}

/**
 * Blackjack Darts: the visit's total and its hand once the visit is over
 * (`Blackjack`, `21`, `Bust`); the session line is each seat's rounds won, or
 * its total in a game of one round.
 */
export const BLACKJACK_DARTS: ReplayPresenter = {
  turn({ turn, after }) {
    const seat = seatIn<BlackjackDartsSeatState>(after, turn.participantRef);
    return [
      valueCell("Total", blackjackTotal(turn.darts)),
      valueCell("Hand", blackjackHandLabel(seat)),
    ];
  },
  session(steps) {
    const { rounds } = steps.at(-1)!.after as BlackjackDartsState;
    return finalLine<BlackjackDartsSeatState>(
      steps,
      rounds > 1 ? "Rounds" : "Total",
      (seat) => seat.roundsWon ?? seat.total,
    );
  },
};

/**
 * Poker Darts: the seat's points (rounds won) and its hand once the visit is
 * over (`Full house · 3`); the session line is each seat's points.
 */
export const POKER_DARTS = seatPresenter<PokerDartsSeatState>(
  (_prior, seat) => [
    ["Points", seat.points],
    ["Hand", pokerHandLabel(seat.hand)],
  ],
  "Points",
  (seat) => seat.points,
);

/**
 * Noughts and Crosses: the squares the visit claimed and the thrower's
 * squares after it; the session line is each side's squares.
 */
export const NOUGHTS_AND_CROSSES = seatPresenter<NoughtsAndCrossesSeatState>(
  (prior, seat) => [
    ["Claimed", seat.claimed - prior.claimed],
    ["Squares", seat.claimed],
  ],
  "Squares",
  (seat) => seat.claimed,
);

/**
 * Battleship Darts: each visit's declared hits and the ships they sank; the
 * session line is each side's ships sunk.
 */
export const BATTLESHIP_DARTS = seatPresenter<BattleshipDartsSeatState>(
  (prior, seat) => [
    ["Hits", seat.hits - prior.hits],
    ["Sunk", seat.sunk - prior.sunk],
  ],
  "Sunk",
  (seat) => seat.sunk,
);
