import {
  confirmCheckout,
  restoreCheckoutScore,
} from "@lib/game/play-screen.data";
import {
  isInputBlocked,
  releaseHeldDart,
  undoBotAwareVisit,
} from "@lib/game/play-visit";
import { checkoutDartOptions } from "@modules/game/checkout-darts.module";
import type { OneTwentyOnePlayContext } from "@lib/types";
import type { CheckoutDartOptions } from "@modules/types";

/** The page's input guard, with both of its confirms. */
export function inputHeld(ctx: OneTwentyOnePlayContext): boolean {
  return isInputBlocked(
    ctx,
    ctx.showDoubleConfirm,
    ctx.showSessionFinishConfirm,
  );
}

/** The checkout confirm, the session-ending confirm and undo. */
export const oneTwentyOneConfirms = {
  /**
   * Which dart counts the checkout confirm may offer. The remaining score
   * the visit finished is exactly `pendingCheckoutScore` — `submitVisit`
   * only defers a visit that takes the attempt to zero — so the options are
   * read off the deferred score rather than off `remainingInAttempt()`,
   * which the dialog is open precisely to avoid moving yet.
   */
  checkoutDartOptions(this: OneTwentyOnePlayContext): CheckoutDartOptions {
    return checkoutDartOptions(this.pendingCheckoutScore ?? 0, 3);
  },

  /**
   * "Yes" on the double-out confirm. A checkout that only climbs the
   * ladder records immediately. A checkout at the cap target (170) wins
   * the whole session and is irreversible once uploaded, so this asks
   * `engine.wouldComplete` and opens a second confirm instead of
   * recording right away, mirroring `five-oh-one-play.data.ts`'s
   * `confirmDouble`.
   */
  confirmDouble(this: OneTwentyOnePlayContext) {
    return confirmCheckout(this, () => {
      this.showSessionFinishConfirm = true;
    });
  },

  cancelCheckout(this: OneTwentyOnePlayContext) {
    if (!this.showDoubleConfirm) return;
    if (restoreCheckoutScore(this)) this.showDoubleConfirm = false;
  },

  /**
   * Confirm on the second, session-ending dialog: completes the session on
   * the board dart `recordDart` already recorded, or records the keypad's
   * checkout (`confirmDouble`'s deferral) and completes it.
   */
  async confirmSessionFinish(this: OneTwentyOnePlayContext) {
    if (!this.engine || this.finished || !this.showSessionFinishConfirm) return;

    if (this.pendingDartObservation) {
      this.pendingDartObservation = null;
      this.showSessionFinishConfirm = false;
      this.finished = true;
      this.completionStatus = "pending";
      await this.uploadAndCompleteSession();
      return;
    }

    if (this.pendingCheckoutScore == null) return;
    const score = this.pendingCheckoutScore;
    this.pendingCheckoutScore = null;
    this.showSessionFinishConfirm = false;
    await this.recordVisit(score, true);
  },

  /**
   * Cancel on the second, session-ending dialog. A deferred keypad score
   * returns to the keypad; a deferred dart, already recorded by
   * `recordDart`, is undone so the player throws again.
   */
  cancelSessionFinish(this: OneTwentyOnePlayContext) {
    if (!this.showSessionFinishConfirm) return;

    if (this.pendingDartObservation) {
      releaseHeldDart(this);
      this.showSessionFinishConfirm = false;
      return;
    }

    if (restoreCheckoutScore(this)) this.showSessionFinishConfirm = false;
  },

  undoVisit(this: OneTwentyOnePlayContext) {
    if (inputHeld(this)) return;
    undoBotAwareVisit(this);
  },
};
