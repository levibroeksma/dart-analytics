import type { RoutinePlayContext, TrainingStepResolved } from "@lib/types";
import type { SessionContextRow } from "@modules/types";
import { stepAdapterKey } from "../adapters/step-adapter.registry";

/** The step the routine stands on, and how the tips and the finish confirm name it. */
export const currentStepMethods = {
  currentStep(this: RoutinePlayContext): TrainingStepResolved | null {
    if (!this.training) return null;
    const stepIndex = this.training.state().stepIndex;
    return this.steps[stepIndex] ?? null;
  },

  /** The paused-screen tips key of the current step (#1210). */
  tipKey(this: RoutinePlayContext): string | null {
    const step = this.currentStep();
    return step ? stepAdapterKey(step) : null;
  },

  /**
   * The context row a routine finish confirm shows: routine name and step
   * position, then the step game's round and value.
   */
  stepContextRow(this: RoutinePlayContext): SessionContextRow | null {
    if (!this.training) return null;
    const gameRow = this.$store.game.contextRow(
      this.$store.trainingSession.gameSessionId,
    );
    return {
      title: this.routineName || null,
      stage: `Step ${this.training.state().stepIndex + 1} of ${this.steps.length}`,
      round: gameRow?.round ?? null,
      value: gameRow?.value ?? null,
    };
  },
};
