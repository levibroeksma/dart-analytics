import {
  holdFinishingDart,
  playCommitDart,
  undoBotAwareVisit,
} from "@lib/game/play-lifecycle";
import {
  openCheckoutConfirm,
  recordCheckoutVisit,
} from "@lib/game/play-screen.data";
import { FiveOhOneEngine } from "@modules/game/five-oh-one.engine.module";
import { keypadStepOf } from "./keypad-step";
import type { DartObservation } from "@modules/types";
import type { FiveOhOnePlayContext } from "@lib/types";

/** Whether the page takes a visit now: an engine, no open dialog, no pause, not finished. */
function acceptsInput(
  screen: FiveOhOnePlayContext,
): screen is FiveOhOnePlayContext & { engine: FiveOhOneEngine } {
  return !(
    !screen.engine ||
    screen.finished ||
    screen.showDoubleConfirm ||
    screen.showMatchFinishConfirm ||
    screen.$store.game.timerPaused
  );
}

/** The keypad and board visits of a 501 page, and undo; each reads its instance through `this`. */
export const fiveOhOneVisits = {
  /**
   * Folds one visit into the engine's fact log, then checks for a match
   * win. Shared by the plain-reduction path (`submitVisit`) and both
   * checkout confirm (`confirmDouble`) so the
   * record → mirror → complete sequence exists exactly once.
   */
  async recordVisit(
    this: FiveOhOnePlayContext,
    score: number,
    finishedOnDouble: boolean,
  ) {
    if (!this.engine || this.$store.game.timerPaused) return;
    await recordCheckoutVisit(this, score, finishedOnDouble);
  },

  /**
   * The board's per-dart counterpart to `recordVisit`: every dart the
   * player throws, including an unseen one, arrives here from
   * `boardInputData`'s `onCommit`. Unlike a quick-score visit, the board
   * observation already carries the zone a dart actually landed in, so
   * there is never a checkout that is ambiguous between a double and a
   * bust the way `submitVisit`'s typed total is — `showDoubleConfirm`
   * never opens for a dart. A dart that would complete the whole match is
   * recorded and held (`holdFinishingDart`) behind `showMatchFinishConfirm`,
   * so the board shows it while uploading and completing waits for the
   * player; a leg-only checkout or a bust commits straight away.
   */
  async recordDart(this: FiveOhOnePlayContext, observation: DartObservation) {
    this.timer?.unlockAudio();
    if (!acceptsInput(this)) return;

    if (this.engine.wouldComplete(observation)) {
      holdFinishingDart(this, observation);
      this.showMatchFinishConfirm = true;
      return;
    }

    await this.commitDart(observation);
  },

  async commitDart(
    this: FiveOhOnePlayContext,
    observation: DartObservation,
  ): Promise<void> {
    await playCommitDart(this, observation);
    await this.maybeRunBotVisit();
  },

  /**
   * 501 is double-out but this app only captures a visit's total, not
   * individual darts — so when the entered score would bring the leg's
   * remaining total to exactly 0, the app cannot know from the number
   * alone whether the last dart was a double (a win) or not (a bust).
   * `keypadStepOf` gates a "Finished on a double?" confirm before anything
   * is recorded; every other visit records immediately. Master out asks the
   * same for a double or triple. Straight out needs no question: the total is
   * the checkout, and only a match win still asks to finish.
   *
   * `checkoutPathFor` narrows that gate to remainders a double-out finish
   * can actually reach: the seven bogey numbers and 171-180 have no legal
   * finish route, so a "Yes" answer there could never be true. Those visits
   * skip the dialog and fall straight through to `recordVisit` as a bust,
   * which the engine's own bust rule already produces for a zeroing visit
   * with `finishedOnDouble: false`.
   */
  async submitVisit(this: FiveOhOnePlayContext) {
    this.timer?.unlockAudio();
    if (!acceptsInput(this)) return;
    this.loading = true;

    const score = Number(this.scoreInput.value);
    const config = this.$store.game.configSnapshot;
    const remaining = this.remainingScore();
    const step = config
      ? keypadStepOf(config, remaining, score, this.needsOpening())
      : "RECORD";

    if (step === "CONFIRM") {
      openCheckoutConfirm(this, score);
      this.loading = false;
      return;
    }

    const finishes = step === "FINISH";
    if (
      finishes &&
      this.engine.wouldComplete({
        scoreAttempted: score,
        finishedOnDouble: true,
      })
    ) {
      this.error = "";
      this.pendingCheckoutScore = score;
      this.scoreInput.clear();
      this.showMatchFinishConfirm = true;
      this.loading = false;
      return;
    }

    await this.recordVisit(score, finishes);
  },

  undoVisit(this: FiveOhOnePlayContext) {
    if (
      this.finished ||
      this.showDoubleConfirm ||
      this.showMatchFinishConfirm ||
      this.$store.game.timerPaused
    )
      return;
    undoBotAwareVisit(this);
    this.$store.game.timerExpiredAtVisit =
      this.engine?.closedVisitsAtExpiry ?? null;
  },
};
