import {
  isInputBlocked,
  releaseHeldDart,
  undoBotAwareVisit,
} from "@lib/game/play-visit";
import type { TuodPlayContext } from "@lib/types";

/** The finish confirm and undo. */
export const tuodFinish = {
  async confirmFinish(this: TuodPlayContext): Promise<void> {
    if (!this.engine || this.finished || !this.showFinishConfirm) return;

    if (this.pendingDartObservation) {
      this.pendingDartObservation = null;
      this.showFinishConfirm = false;
      this.finished = true;
      this.completionStatus = "pending";
      await this.uploadAndCompleteSession();
      return;
    }

    if (this.pendingAttempt === null) return;
    const input = this.pendingAttempt;
    this.pendingAttempt = null;
    this.showFinishConfirm = false;

    this.engine.record(input);
    this.scoreInput.clear();
    this.dartsAtDouble = null;
    this.dartsToFinish = null;
    this.$store.game.recordFacts(this.engine.facts());

    this.finished = true;
    this.completionStatus = "pending";
    await this.uploadAndCompleteSession();
  },

  cancelFinish(this: TuodPlayContext) {
    if (!this.showFinishConfirm) return;
    releaseHeldDart(this);
    this.pendingAttempt = null;
    this.showFinishConfirm = false;
  },

  undoVisit(this: TuodPlayContext) {
    if (isInputBlocked(this, this.showDoubleConfirm, this.showFinishConfirm))
      return;
    undoBotAwareVisit(this);
  },
};
