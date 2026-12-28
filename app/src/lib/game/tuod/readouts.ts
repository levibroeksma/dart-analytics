import { foldTuodState } from "@modules/game/tuod.engine.module";
import { formatRemaining, timedFoldedState } from "@lib/game/play-countdown";
import {
  forActiveSeat,
  seatLabelReadouts,
  seatStateFor,
} from "@lib/game/play-screen.data";
import type { TuodPlayContext } from "@lib/types";
import type { TuodSeatState } from "@modules/types";

/** Where a TUOD session stands: each seat's target, attempts and the play header. */
export const tuodReadouts = {
  state: timedFoldedState(foldTuodState),

  ...seatLabelReadouts<TuodPlayContext, TuodSeatState, "currentTarget">({
    currentTarget: (seat) => String(seat.currentTarget),
  }),

  remainingInAttemptFor(this: TuodPlayContext, seatRef: string): number {
    const seat = seatStateFor(this.state(), seatRef);
    return seat?.remainingInAttempt ?? 0;
  },

  remainingInAttempt(this: TuodPlayContext): number {
    return forActiveSeat(this, (ref) => this.remainingInAttemptFor(ref), 0);
  },

  remainingLabel(this: TuodPlayContext): string {
    return formatRemaining(this.$store.game.timerRemainingMs);
  },
};
