import {
  finalLine,
  seatIn,
  valueCell,
} from "@lib/stats/replay-presenters/shared";
import { checkoutAttemptCount } from "@modules/game/checkout-bust.module";
import { dartsFromOpening, x01RulesOf } from "@modules/game/x01-rules.module";
import type { ReplayPresenter } from "@lib/types";
import type {
  FiveOhOneSeatState,
  FiveOhOneState,
  OneTwentyOneSeatState,
  TuodSeatState,
} from "@modules/types";

/** A seat whose game has a ladder target and an in-attempt countdown (121, TUOD). */
type LadderSeatState = OneTwentyOneSeatState | TuodSeatState;

/** Legs won across every set so far — rises by one on every leg win, set boundaries included. */
export function legsWonIn(state: unknown): number {
  return (state as FiveOhOneState).sets.reduce(
    (sum, set) => sum + Object.values(set.legsWon).reduce((a, b) => a + b, 0),
    0,
  );
}

/**
 * 501, read as `five-oh-one-play.data.ts` does (`remainingScoreFor`,
 * `legsWonFor`). A bust is the visit its engine counted as zero though its
 * darts scored (`checkoutAttemptCount`), so a keypad visit, which has no
 * darts, is never flagged a bust. A visit that leaves its seat closed without
 * an opening dart reads "Not open" instead.
 */
export const FIVE_OH_ONE: ReplayPresenter = {
  turn({ turn, after }, snapshot) {
    const seat = seatIn<FiveOhOneSeatState>(after, turn.participantRef);
    const remaining = valueCell("Remaining", seat.remainingScore);
    const { inRule } = x01RulesOf(snapshot as Parameters<typeof x01RulesOf>[0]);
    if (seat.isClosed && dartsFromOpening(turn.darts, inRule).length === 0) {
      return [remaining, { kind: "flag", label: "Not open" }];
    }
    return checkoutAttemptCount([turn]) > 0
      ? [remaining, { kind: "flag", label: "Bust" }]
      : [remaining];
  },
  session(steps) {
    const legWins = steps.filter(
      ({ before, after }) => legsWonIn(after) > legsWonIn(before),
    );
    return {
      entries: legWins.map(({ turn }, index) => ({
        participantId: turn.participantRef,
        label: `Leg ${index + 1}`,
        value: "Won",
      })),
      curves: [],
    };
  },
};

/** 121 and TUOD, read as their play pages do (`currentTargetLabelFor`, `remainingInAttemptFor`). */
export const LADDER: ReplayPresenter = {
  turn({ turn, after }) {
    const seat = seatIn<LadderSeatState>(after, turn.participantRef);
    return [
      valueCell("Target", seat.currentTarget),
      valueCell("Remaining", seat.remainingInAttempt),
    ];
  },
  session: (steps) =>
    finalLine<LadderSeatState>(
      steps,
      "Final target",
      (seat) => seat.currentTarget,
    ),
};
