import type { RoutinePlayContext } from "@lib/types";

/** Whether the step can be paused, and whether it is. */
export const pauseStateMethods = {
  /**
   * Whether the active step runs a clock the header pause pill can
   * freeze: a game step's MINUTES countdown, or an exercise or warm-up
   * `SegmentTimer`.
   */
  pausable(this: RoutinePlayContext): boolean {
    if (this.routineFinished) return false;
    if (this.game) {
      return (
        this.game.hasActiveSession === true &&
        this.game.finished !== true &&
        this.$store.game.configSnapshot?.durationType === "MINUTES"
      );
    }
    return this.stepTimer !== null || this.warmUpTimer !== null;
  },

  paused(this: RoutinePlayContext): boolean {
    if (this.game) return this.$store.game.timerPaused === true;
    return this.timerPaused;
  },
};
