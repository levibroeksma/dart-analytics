import { forActiveSeat } from "@lib/game/play-screen.data";
import { dartsLeftForSeat } from "@lib/game/play-visit-stats";
import { checkoutPathWithin } from "@modules/game/checkout-path.module";
import type { AttemptHintContext } from "@lib/types";

/**
 * The finish route of a game thrown in attempts (121, TUOD), per seat and
 * for the active one: for what is left in the seat's open attempt, blank when
 * no route fits the darts its visit has left (#291) or hints are off. A seat
 * that is not throwing reads its full visit.
 */
export const attemptCheckoutHints = {
  checkoutHintFor(this: AttemptHintContext, seatRef: string): string {
    if (this.$store.checkoutHints?.enabled === false) return "";
    const { turns, configSnapshot } = this.$store.game;
    const dartsLeft = dartsLeftForSeat(
      turns,
      seatRef,
      configSnapshot?.maxDartsPerTurn ?? 3,
    );
    const path = checkoutPathWithin(
      this.remainingInAttemptFor(seatRef),
      dartsLeft,
    );
    return path?.join(" ") ?? "";
  },

  checkoutHint(this: AttemptHintContext): string {
    return forActiveSeat(this, (ref) => this.checkoutHintFor(ref), "");
  },
};
