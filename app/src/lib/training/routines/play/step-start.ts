import { completeSession } from "@client/api/sessions";
import { startTrainingStep } from "@client/api/training-sessions";
import type { StartTrainingStepResponseData } from "@client/api/types";
import { playAudioCue } from "@modules/ui/audio-cue.module";
import type { RoutinePlayContext } from "@lib/types";
import {
  resolveStepAdapter,
  stepAdapterKey,
} from "../adapters/step-adapter.registry";
import { stepAdvanceErrorMessage } from "../step-advance-error";
import { activeSessionConflict } from "../step-session-conflict";
import { startedDateLabel } from "./started-label";

const STEP_CHANGE_CUE_HZ = 660;
const STEP_CHANGE_CUE_SECONDS = 0.25;

/** Opening a step, and settling a game that blocks it. */
export const stepStartMethods = {
  /**
   * Between two steps: the last one is closed and the next has not opened.
   * An error, a blocking game or the results take the screen instead.
   */
  stepLoading(this: RoutinePlayContext): boolean {
    return (
      this.routineReady &&
      !this.adapter &&
      !this.routineFinished &&
      !this.error &&
      !this.blockingSession
    );
  },

  /**
   * Starts the step the engine is on. An already-active game is the one
   * failure the player can resolve without leaving the routine, so it is
   * held in `blockingSession` for the modal rather than thrown — every
   * other failure still reaches the caller's own handling.
   */
  async startCurrentStep(this: RoutinePlayContext) {
    const step = this.currentStep();
    if (!this.activityId || !step) return;
    let result: StartTrainingStepResponseData;
    try {
      result = await startTrainingStep(this.activityId, step.sequenceNumber);
    } catch (err: unknown) {
      const conflict = activeSessionConflict(err);
      if (!conflict) throw err;
      this.blockingSession = conflict;
      return;
    }
    this.blockingSession = null;
    this.openStep(result, step.durationSeconds);
  },

  /**
   * Binds a started step's server session to the screen: its engine, its
   * clock and the `trainingSession` store's step label. All three come
   * from `stepAdapterKey()`'s resolved adapter; this method does not
   * branch on the step kind.
   */
  openStep(
    this: RoutinePlayContext,
    result: StartTrainingStepResponseData,
    durationSeconds: number,
  ) {
    const step = this.currentStep();
    const adapter = step ? resolveStepAdapter(stepAdapterKey(step)) : null;
    if (!step || !adapter) {
      this.error = "This step kind is not supported on this device.";
      return;
    }
    this.currentSessionId = result.sessionId;
    this.currentParticipantRef = result.participant.ref;
    this.stepConfiguration = result.configuration;
    if (this.$store.trainingSession.active) {
      playAudioCue(STEP_CHANGE_CUE_HZ, STEP_CHANGE_CUE_SECONDS);
    }
    this.adapter = adapter;
    this.$store.trainingSession.setStep(adapter.headerLabel);
    adapter.open(this, result, durationSeconds);
  },

  /**
   * When the blocking game started, for the modal's own copy. Empty when
   * the server named no start time, so the sentence reads without it.
   */
  blockingStartedLabel(this: RoutinePlayContext): string {
    return startedDateLabel(this.blockingSession?.startedAt);
  },

  /**
   * Abandons the game that blocks the current step and starts that step
   * again, so a forgotten Ten Up One Down costs the player one tap instead
   * of the whole routine (issue #357). Only the player may end that game —
   * it can hold real darts — which is why nothing here runs automatically.
   * A retry that hits the conflict again re-arms the modal on whatever
   * session the server now names.
   */
  async resolveBlockingSession(this: RoutinePlayContext) {
    const blocking = this.blockingSession;
    if (!blocking || this.resolvingBlockingSession) return;
    this.resolvingBlockingSession = true;
    this.blockingError = "";
    try {
      await completeSession(blocking.sessionId, "ABANDONED");
    } catch {
      this.blockingError =
        "Could not abandon that game. Check your connection and try again.";
      this.resolvingBlockingSession = false;
      return;
    }
    this.blockingSession = null;
    try {
      await this.startCurrentStep();
    } catch (err: unknown) {
      this.error = stepAdvanceErrorMessage(err);
    } finally {
      this.resolvingBlockingSession = false;
    }
  },
};
