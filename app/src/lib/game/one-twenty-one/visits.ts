import { inputHeld } from "@lib/game/one-twenty-one/confirms";
import { activeBotTurn } from "@lib/game/play-bot-seat";
import {
  openCheckoutConfirm,
  playX01BotVisit,
  recordCheckoutVisit,
  seatStateFor,
} from "@lib/game/play-screen.data";
import { holdFinishingDart, playCommitDart } from "@lib/game/play-visit";
import { checkoutPathFor } from "@modules/game/checkout-path.module";
import { oneTwentyOneEngineFactory } from "@modules/game/one-twenty-one.engine.module";
import type { OneTwentyOnePlayContext } from "@lib/types";
import type { DartObservation } from "@modules/types";

/** Recording a visit or a dart, the player's or the DartBot's. */
export const oneTwentyOneVisits = {
  /**
   * Folds one visit into the engine's fact log, then checks for a session
   * win. Shared by the plain-reduction path (`submitVisit`) and both
   * checkout confirm (`confirmDouble`) so the
   * record → mirror → complete sequence exists exactly once.
   */
  async recordVisit(
    this: OneTwentyOnePlayContext,
    score: number,
    finishedOnDouble: boolean,
  ) {
    if (!this.engine || this.$store.game.timerPaused) return;
    await recordCheckoutVisit(this, score, finishedOnDouble);
  },

  async maybeRunBotVisit(this: OneTwentyOnePlayContext) {
    if (this.$store.game.timerPaused) return;
    const turn = activeBotTurn(this);
    if (!turn) return;
    await playX01BotVisit(this, turn.botSeat, {
      factory: oneTwentyOneEngineFactory,
      remainingFor: (seatRef) => this.remainingInAttemptFor(seatRef),
      scratchRemaining: (state, seatRef) =>
        seatStateFor(state, seatRef)!.remainingInAttempt,
    });
  },

  /**
   * The board's per-dart counterpart to `recordVisit`: every dart the
   * player throws arrives here from `boardInputData`'s `onCommit`. A dart
   * that would complete the whole session is recorded, so the board and
   * remaining total show it, and then gated behind
   * `showSessionFinishConfirm`, because uploading and completing the
   * session is irreversible; `cancelSessionFinish` undoes the dart. A
   * ladder-climbing checkout or a bust commits straight away.
   */
  async recordDart(
    this: OneTwentyOnePlayContext,
    observation: DartObservation,
  ) {
    this.timer?.unlockAudio();
    if (!this.engine || inputHeld(this)) return;

    if (this.engine.wouldComplete(observation)) {
      holdFinishingDart(this, observation);
      this.showSessionFinishConfirm = true;
      return;
    }

    await this.commitDart(observation);
  },

  async commitDart(
    this: OneTwentyOnePlayContext,
    observation: DartObservation,
  ) {
    await playCommitDart(this, observation);
    await this.maybeRunBotVisit();
  },

  /**
   * 121 is double-out but this app's keypad only captures a visit's total,
   * not individual darts — so when the entered score would bring the
   * attempt's remaining total to exactly 0, the app cannot know from the
   * number alone whether the last dart was a double (a checkout) or not (a
   * bust). `isCheckoutAttempt` gates a "Finished on a double?" confirm
   * before anything is recorded; every other visit records immediately.
   * `checkoutPathFor` narrows that gate to remainders a double-out finish
   * can actually reach, mirroring `five-oh-one-play.data.ts`'s
   * `submitVisit`.
   */
  async submitVisit(this: OneTwentyOnePlayContext) {
    this.timer?.unlockAudio();
    if (!this.engine || inputHeld(this)) return;
    this.loading = true;

    const score = Number(this.scoreInput.value);
    const remaining = this.remainingInAttempt();
    const isCheckoutAttempt =
      remaining - score === 0 &&
      score <= 180 &&
      checkoutPathFor(remaining) !== null;

    if (isCheckoutAttempt) {
      openCheckoutConfirm(this, score);
      this.loading = false;
      return;
    }

    await this.recordVisit(score, false);
  },
};
