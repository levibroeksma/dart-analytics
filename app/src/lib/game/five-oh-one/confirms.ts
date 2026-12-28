import { releaseHeldDart } from "@lib/game/play-lifecycle";
import {
  confirmCheckout,
  restoreCheckoutScore,
} from "@lib/game/play-screen.data";
import type { FiveOhOnePlayContext } from "@lib/types";

/** The answers to a 501 page's checkout and match-finish dialogs; each reads its instance through `this`. */
export const fiveOhOneConfirms = {
  /**
   * "Yes" on the double-out confirm. A checkout that only wins a leg
   * records immediately, same as before this dialog existed. A checkout
   * that wins the whole match is irreversible once uploaded — `recordVisit`
   * marks the session `finished` and `PATCH COMPLETED`s it — so this asks
   * `engine.wouldComplete` (a pure predicate, matches D181: match-win, not
   * leg-win) and opens a second confirm instead of recording right away.
   * `pendingCheckoutScore` is deliberately left set for that second dialog
   * to record or restore.
   */
  confirmDouble(this: FiveOhOnePlayContext) {
    return confirmCheckout(this, () => {
      this.showMatchFinishConfirm = true;
    });
  },

  /**
   * Cancel on the double-out confirm. Mirrors Score Training's
   * `cancelFinish`: nothing is recorded, and the pending score is restored
   * into the keypad so a mistyped entry is not lost.
   */
  cancelCheckout(this: FiveOhOnePlayContext) {
    if (!this.showDoubleConfirm) return;
    if (restoreCheckoutScore(this)) this.showDoubleConfirm = false;
  },

  /**
   * Confirm on the second, match-ending dialog: completes and uploads the
   * board's held dart (already recorded by `recordDart`), or records the
   * keypad's deferred checkout (`confirmDouble`), whose `recordVisit` runs
   * its own completion check and upload.
   */
  async confirmMatchFinish(this: FiveOhOnePlayContext) {
    if (!this.engine || this.finished || !this.showMatchFinishConfirm) return;

    if (this.pendingDartObservation) {
      this.pendingDartObservation = null;
      this.showMatchFinishConfirm = false;
      this.finished = true;
      this.completionStatus = "pending";
      await this.uploadAndCompleteSession();
      return;
    }

    if (this.pendingCheckoutScore == null) return;
    const score = this.pendingCheckoutScore;
    this.pendingCheckoutScore = null;
    this.showMatchFinishConfirm = false;
    await this.recordVisit(score, true);
  },

  /**
   * Cancel on the second, match-ending dialog. Same contract as
   * `cancelCheckout` for the keypad's deferred score: nothing is recorded,
   * and the score returns to the keypad rather than being lost. A held
   * dart is undone (`releaseHeldDart`) so the player throws again.
   */
  cancelMatchFinish(this: FiveOhOnePlayContext) {
    if (!this.showMatchFinishConfirm) return;

    if (this.pendingDartObservation) {
      releaseHeldDart(this);
      this.showMatchFinishConfirm = false;
      return;
    }

    if (restoreCheckoutScore(this)) this.showMatchFinishConfirm = false;
  },
};
