import { armHiddenTimer, holdFinishingDart } from "@lib/game/play-visit";
import type { TuodPlayContext } from "@lib/types";
import type { DartObservation } from "@modules/types";

/** The board's side of a TUOD attempt: each dart recorded, or held for the finish confirm. */
export const tuodDarts = {
  /**
   * The board's per-dart counterpart to `recordAttempt`: every dart the
   * player throws arrives here from `boardInputData`'s `onCommit`. A dart
   * that would end the session is recorded, so the board and totals show
   * it, and then gated behind `showFinishConfirm` — the same dialog the
   * keypad path defers to — because uploading and completing the session
   * is irreversible; `cancelFinish` undoes the dart. Any other dart commits
   * straight away. Mirrors `score-training-play.data.ts`'s `recordDart`.
   */
  async recordDart(
    this: TuodPlayContext,
    observation: DartObservation,
  ): Promise<void> {
    this.timer?.unlockAudio();
    if (
      !this.engine ||
      this.finished ||
      this.showFinishConfirm ||
      this.$store.game.timerPaused
    )
      return;

    if (this.engine.wouldComplete(observation)) {
      holdFinishingDart(this, observation);
      this.showFinishConfirm = true;
      return;
    }

    await this.commitDart(observation);
  },

  /**
   * Records one dart and mirrors it into the store — never inferring
   * completion from a post-record `isComplete()` read, unlike the shared
   * `playCommitDart` this used to delegate to. A solo MINUTES session's
   * `isComplete()` can already read true — timer expired, at least one
   * prior visit closed — before the dart just recorded has resolved the
   * CURRENT visit (`tuodSpec.complete` counts closed attempts only), and a
   * generic post-record check cannot tell the difference. `recordDart`'s
   * own pre-record `wouldComplete()` gate is the sole completion signal;
   * `confirmFinish` ends the session explicitly for the dart it defers.
   * Mirrors `score-training-play.data.ts`'s own `recordDart`.
   */
  async commitDart(
    this: TuodPlayContext,
    observation: DartObservation,
  ): Promise<void> {
    if (!this.engine || this.$store.game.timerPaused) return;
    try {
      this.engine.record(observation);
    } catch (err: unknown) {
      this.error = (err as Error).message;
      return;
    }
    this.error = "";
    const facts = this.engine.facts();
    this.$store.game.recordFacts(facts);
    armHiddenTimer(this, facts.turns);
    await this.maybeRunBotVisit();
  },
};
