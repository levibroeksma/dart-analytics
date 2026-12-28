import {
  checkoutDartCounts,
  openCheckoutConfirm,
  restoreCheckoutScore,
} from "@lib/game/play-screen.data";
import { checkoutPathFor } from "@modules/game/checkout-path.module";
import type { TuodPlayContext } from "@lib/types";
import type { TuodAttemptInput } from "@modules/types";

/** Whether `submitVisit` may record an attempt right now. */
function canSubmitVisit(context: TuodPlayContext): boolean {
  return (
    !!context.engine &&
    !context.finished &&
    !context.showDoubleConfirm &&
    !context.showFinishConfirm &&
    !context.$store.game.timerPaused
  );
}

/** The keypad's side of a TUOD attempt: entry, checkout confirm and record. */
export const tuodAttempts = {
  /**
   * Submits the typed visit total. TUOD's only meaningful total is the
   * target itself — that is what a checkout scores — so an entry that
   * matches the target opens the checkout confirm and every other entry is
   * a failed attempt, recorded straight away. A target the checkout chart
   * has no route for can never be checked out, so it skips the dialog the
   * same way 501 skips it for a bogey number.
   */
  async submitVisit(this: TuodPlayContext): Promise<void> {
    this.timer?.unlockAudio();
    if (!canSubmitVisit(this)) return;

    const score = Number(this.scoreInput.value);
    const activeState = this.state();
    const target =
      activeState?.seats.find(
        (seat) => seat.participantRef === activeState.activeParticipantRef,
      )?.currentTarget ?? 0;

    if (score === target && checkoutPathFor(target) !== null) {
      openCheckoutConfirm(this, score);
      return;
    }

    await this.recordAttempt({ checkedOut: false });
  },

  /** "Confirm" on the checkout dialog: a checkout finished on a double. */
  async confirmDouble(this: TuodPlayContext): Promise<void> {
    if (!this.showDoubleConfirm || this.pendingCheckoutScore == null) return;
    this.pendingCheckoutScore = null;
    this.showDoubleConfirm = false;
    await this.recordAttempt({
      checkedOut: true,
      finishedOnDouble: true,
      ...checkoutDartCounts(this),
    });
  },

  /**
   * Cancel on the checkout dialog: nothing is recorded and the typed total
   * goes back into the keypad, so a mistyped entry is not lost.
   */
  cancelCheckout(this: TuodPlayContext) {
    if (!this.showDoubleConfirm) return;
    if (restoreCheckoutScore(this)) this.showDoubleConfirm = false;
  },

  /**
   * Folds one resolved attempt into the engine's fact log. Shared by the
   * plain-failure path (`submitVisit`) and the checkout confirm
   * (`confirmDouble`) so the record → mirror sequence exists
   * exactly once. `wouldComplete` defers a session-ending attempt to the
   * finish confirm exactly as every other quick-score game does.
   */
  async recordAttempt(
    this: TuodPlayContext,
    input: TuodAttemptInput,
  ): Promise<void> {
    if (
      !this.engine ||
      this.finished ||
      this.showFinishConfirm ||
      this.$store.game.timerPaused
    )
      return;

    if (this.engine.wouldComplete(input)) {
      this.error = "";
      this.pendingAttempt = input;
      this.showFinishConfirm = true;
      return;
    }

    try {
      this.engine.record(input);
    } catch (err: unknown) {
      this.error = (err as Error).message;
      return;
    }

    this.error = "";
    this.scoreInput.clear();
    this.dartsAtDouble = null;
    this.dartsToFinish = null;
    this.$store.game.recordFacts(this.engine.facts());
    await this.maybeRunBotVisit();
  },
};
