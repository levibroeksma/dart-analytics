import { foldOneTwentyOneState } from "@modules/game/one-twenty-one.engine.module";
import { attemptCheckoutHints } from "@lib/game/attempt-checkout-hint";
import { formatRemaining, timedFoldedState } from "@lib/game/play-countdown";
import {
  forActiveSeat,
  seatLabelReadouts,
  seatStateFor,
} from "@lib/game/play-screen.data";
import type { OneTwentyOnePlayContext } from "@lib/types";
import type { OneTwentyOneSeatState } from "@modules/types";

/** Where a 121 session stands: each seat's target and remaining, the finish route and the countdown. */
export const oneTwentyOneReadouts = {
  state: timedFoldedState(foldOneTwentyOneState),

  remainingInAttemptFor(
    this: OneTwentyOnePlayContext,
    seatRef: string,
  ): number {
    const seat = seatStateFor(this.state(), seatRef);
    return seat?.remainingInAttempt ?? 0;
  },

  remainingInAttempt(this: OneTwentyOnePlayContext): number {
    return forActiveSeat(this, (ref) => this.remainingInAttemptFor(ref), 0);
  },

  ...seatLabelReadouts<
    OneTwentyOnePlayContext,
    OneTwentyOneSeatState,
    "currentTarget"
  >({ currentTarget: (seat) => String(seat.currentTarget) }),

  ...attemptCheckoutHints,

  remainingLabel(this: OneTwentyOnePlayContext): string {
    return formatRemaining(this.$store.game.timerRemainingMs);
  },
};
