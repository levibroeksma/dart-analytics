import { completeSession } from "@client/api/sessions";
import {
  abandonTraining,
  completeTraining,
} from "@client/api/training-sessions";
import type { RoutinePlayContext } from "@lib/types";
import { stopStepTimers } from "./step-timers";

/** Closing the routine: complete after its last step, or abandoned before it. */
export const routineEndMethods = {
  /**
   * Marks the routine complete server-side. Separate from the summary's
   * own visibility so a failed call leaves the player looking at their
   * results with a retry, rather than at a dead screen.
   */
  async completeRoutine(this: RoutinePlayContext) {
    if (!this.activityId) return;
    this.completionStatus = "saving";
    this.completionError = "";
    try {
      await completeTraining(this.activityId);
      this.completionStatus = "succeeded";
    } catch {
      this.completionError =
        "Could not save your session. Check your connection and retry.";
      this.completionStatus = "failed";
    }
  },

  dismissSummary(this: RoutinePlayContext) {
    this.$store.trainingSession.reset();
    globalThis.location.href = "/training";
  },

  /**
   * A GAME step's own game store carries its engine and facts on
   * `$store.game` (via the adapter's `open`), so its wrapped
   * `abandonAndExit` (`game-step.data.ts`) already uploads any partial
   * darts, marks that session ABANDONED, abandons the routine, and
   * redirects to `/training`. Every earlier step has no `GameEngine`, so
   * it abandons the current step's session directly and never touches
   * `$store.game`.
   */
  async abandonAndExit(this: RoutinePlayContext) {
    if (this.game) {
      if (this.stepTimer) {
        this.stepTimer.stop();
        this.stepTimer = null;
      }
      this.stopSessionClock();
      this.$store.trainingSession.reset();
      return this.game.abandonAndExit();
    }
    if (this.$store.game.loading) return;
    this.$store.game.loading = true;
    this.error = "";
    try {
      stopStepTimers(this);
      this.stopSessionClock();
      this.$store.trainingSession.reset();
      if (this.currentSessionId) {
        await this.uploadCurrentStepFacts();
        await completeSession(this.currentSessionId, "ABANDONED");
      }
      if (this.activityId) {
        await abandonTraining(this.activityId);
      }
      globalThis.location.href = "/training";
    } catch {
      this.error = "Could not leave. Try again.";
      this.$store.game.loading = false;
    }
  },
};
