import { armHiddenTimer } from "@lib/game/play-visit";
import type { ScoreTrainingPlayContext } from "@lib/types";
import type { DartObservation } from "@modules/types";

/** Recording a visit, from the keypad or dart by dart from the board. */
export const scoreTrainingVisits = {
  /**
   * The engine is the sole authority on both the score range and completion,
   * including MINUTES-mode timer expiry, which reaches it through
   * `expireTimer()` when the countdown fires rather than through a write to
   * a returned state object. `wouldComplete` gates the finish confirm without
   * mutating the fact log, so a finishing visit is recorded exactly once — by
   * `confirmFinish`, after the player agrees. A score the engine would reject
   * never reports as completing, so it falls through to `record` and surfaces
   * its error.
   */
  async submitVisit(this: ScoreTrainingPlayContext) {
    this.timer?.unlockAudio();
    if (
      !this.engine ||
      this.finished ||
      this.showFinishConfirm ||
      this.$store.game.timerPaused
    )
      return;
    this.loading = true;

    const score = Number(this.scoreInput.value);

    if (this.engine.wouldComplete(score)) {
      this.error = "";
      this.pendingFinishScore = score;
      this.scoreInput.clear();
      this.showFinishConfirm = true;
      this.loading = false;
      return;
    }

    try {
      this.engine.record(score);
    } catch (err: unknown) {
      this.error = (err as Error).message;
      this.loading = false;
      return;
    }

    this.error = "";
    this.scoreInput.clear();
    this.$store.game.recordFacts(this.engine.facts());
    this.loading = false;
    await this.maybeRunBotVisit();
  },

  /**
   * The board's per-dart counterpart to `submitVisit`: every dart the player
   * throws, including an unseen one, arrives here from `boardInputData`'s
   * `onCommit`.
   *
   * A dart that would close the session's last visit is recorded, so the
   * board, the totals and the confirm's context row include it, and then
   * held at the same finish confirm a keypad total is: `confirmFinish`
   * uploads the fact log and PATCHes the session COMPLETED, which is
   * irreversible, and `cancelFinish` undoes the dart. Every other dart
   * records and moves on — Score Training has no double-out and no bust,
   * so there is nothing else to ask about.
   *
   * Completion is deliberately never inferred after recording, the way
   * 501's `commitDart` infers it from `isComplete()`. A Score Training
   * engine can already be complete before any input at all — MINUTES mode,
   * once the countdown has fired — so a post-record `isComplete()` check
   * would upload and finish on the first dart of a fresh visit, mid-visit.
   * Only `wouldComplete`, which requires an open visit already holding two
   * darts, may end the session, matching what `submitVisit` already does for
   * the keypad.
   */
  async recordDart(
    this: ScoreTrainingPlayContext,
    observation: DartObservation,
  ) {
    this.timer?.unlockAudio();
    if (
      !this.engine ||
      this.finished ||
      this.showFinishConfirm ||
      this.$store.game.timerPaused
    )
      return;

    const completes = this.engine.wouldComplete(observation);
    this.engine.record(observation);
    this.error = "";
    this.$store.game.recordFacts(this.engine.facts());
    if (completes) {
      this.pendingDartObservation = observation;
      this.showFinishConfirm = true;
      return;
    }
    armHiddenTimer(this, this.$store.game.turns);
    await this.maybeRunBotVisit();
  },
};
