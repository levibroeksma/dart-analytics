import { unlockAudioCues } from "@modules/ui/audio-cue.module";
import { trainingEngine } from "@modules/training/routines/training.module";
import type {
  ExerciseRulesetVersionKey,
  ReadyGateView,
  RoutinePlayContext,
} from "@lib/types";
import type { StartTrainingResponseData } from "@client/api/types";
import {
  resolveStepAdapter,
  stepAdapterKey,
} from "../adapters/step-adapter.registry";
import { LOADING_STEPS, readyGate } from "../ready-gate";
import { routineStartErrorMessage } from "../routine-start-error";

/** The routine's engine and the ready gate in front of its first step. */
export const routineReadyMethods = {
  /**
   * Builds the routine engine from a started or reopened routine and
   * shows the ready gate, which starts the step it stands on;
   * `completedStepCount` is how many leading steps already finished.
   */
  async beginRoutine(
    this: RoutinePlayContext,
    result: StartTrainingResponseData,
    completedStepCount = 0,
  ) {
    this.activityId = result.activityId;
    this.routineName = result.routineName;
    this.steps = result.steps;
    this.training = trainingEngine.create(
      {
        routineName: result.routineName,
        steps: this.steps.map((step) => ({
          sequenceNumber: step.sequenceNumber,
          exerciseName: step.exerciseTypeKey,
          exerciseRulesetVersionKey:
            step.exerciseTypeKey === "GAME"
              ? ("WARM_UP_V1" as const)
              : (step.exerciseRulesetVersionKey as ExerciseRulesetVersionKey),
          configuration: step.configuration,
        })),
      },
      completedStepCount,
    );
    this.routineReady = false;
  },

  /**
   * The routine's one ready gate. Runs inside the slide's gesture, which is
   * what lets `unlockAudioCues()` unlock the `AudioContext` — every later
   * cue (step change, Warm-Up section beeps, countdown end) plays from a
   * timer, which alone can never satisfy browser autoplay policy. No
   * server step starts before this, so the gate costs no step time. The
   * gate stays up until the step has started, so a failed start leaves
   * the slide there to retry.
   */
  async confirmRoutineReady(this: RoutinePlayContext) {
    if (this.routineReady || this.confirmingReady) return;
    this.confirmingReady = true;
    this.error = "";
    unlockAudioCues();
    try {
      await this.startCurrentStep();
      this.routineReady = true;
    } catch (err: unknown) {
      this.error = routineStartErrorMessage(err);
    } finally {
      this.confirmingReady = false;
    }
  },

  /** The gate's copy; stand-in steps while the routine loads. */
  readyGateView(this: RoutinePlayContext): ReadyGateView {
    if (this.loading) return readyGate(LOADING_STEPS);
    return readyGate(
      this.steps.map((step) => ({
        title:
          resolveStepAdapter(stepAdapterKey(step))?.title ??
          step.exerciseTypeKey,
        durationSeconds: step.durationSeconds,
      })),
    );
  },
};
