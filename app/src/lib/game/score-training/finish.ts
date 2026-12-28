import {
  isInputBlocked,
  releaseHeldDart,
  undoBotAwareVisit,
} from "@lib/game/play-visit";
import type { ScoreTrainingPlayContext } from "@lib/types";

/** The finish confirm and undo. */
export const scoreTrainingFinish = {
  /**
   * Finishes and uploads once the player confirms. The board's dart was
   * already recorded by `recordDart`; the keypad's deferred total
   * (`submitVisit`'s gate) is recorded here first.
   */
  async confirmFinish(this: ScoreTrainingPlayContext) {
    if (!this.engine || this.finished || !this.showFinishConfirm) return;

    const dartRecorded = this.pendingDartObservation !== null;
    const total = this.pendingFinishScore;
    if (!dartRecorded && total === null) return;

    this.pendingDartObservation = null;
    this.pendingFinishScore = null;
    this.showFinishConfirm = false;

    if (!dartRecorded && total !== null) {
      this.engine.record(total);
      this.$store.game.recordFacts(this.engine.facts());
    }

    this.finished = true;
    this.completionStatus = "pending";
    await this.uploadAndCompleteSession();
  },

  /**
   * Cancel on the finish confirm. A deferred keypad total returns to the
   * keypad so a mistyped entry is not lost; the recorded dart is undone —
   * the player simply throws again.
   */
  cancelFinish(this: ScoreTrainingPlayContext) {
    if (!this.showFinishConfirm) return;

    if (this.pendingDartObservation !== null) {
      releaseHeldDart(this);
      this.showFinishConfirm = false;
      return;
    }

    if (this.pendingFinishScore == null) return;
    this.scoreInput.setValue(String(this.pendingFinishScore));
    this.pendingFinishScore = null;
    this.showFinishConfirm = false;
  },

  undoVisit(this: ScoreTrainingPlayContext) {
    if (isInputBlocked(this, this.showFinishConfirm)) return;
    undoBotAwareVisit(this);
  },
};
