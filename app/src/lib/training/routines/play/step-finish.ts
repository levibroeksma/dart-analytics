import { completeSession } from "@client/api/sessions";
import { clearHiddenTimer } from "@lib/game/play-lifecycle";
import type { TrainingEngine } from "@modules/interfaces";
import type { RoutinePlayContext } from "@lib/types";
import { stepAdvanceErrorMessage } from "../step-advance-error";
import { stopStepTimers } from "./step-timers";

async function advanceAfterStepCompletion(
  ctx: RoutinePlayContext,
  sessionId: string,
  training: TrainingEngine,
): Promise<void> {
  await ctx.uploadCurrentStepFacts();
  if (!ctx.adapter?.completesOwnSession) {
    await completeSession(sessionId, "COMPLETED");
  }
  ctx.captureStepSummary();
  ctx.currentSessionId = null;
  ctx.currentParticipantRef = null;
  ctx.adapter?.close(ctx);
  ctx.adapter = null;
  ctx.stepDetail = "";
  const state = training.completeStep();
  if (state.status === "COMPLETE") {
    ctx.stopSessionClock();
    ctx.$store.trainingSession.markComplete();
    ctx.routineFinished = true;
    await ctx.completeRoutine();
    return;
  }
  await ctx.startCurrentStep();
}

/** Finishing a step and moving to the next one. */
export const stepFinishMethods = {
  async completeCurrentStep(this: RoutinePlayContext) {
    if (!this.currentSessionId || !this.training || !this.activityId) {
      return;
    }
    this.clearPause();
    clearHiddenTimer(this);
    stopStepTimers(this);
    try {
      await advanceAfterStepCompletion(
        this,
        this.currentSessionId,
        this.training,
      );
    } catch (err: unknown) {
      this.error = stepAdvanceErrorMessage(err);
    }
  },
};
