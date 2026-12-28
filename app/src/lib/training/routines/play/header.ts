import { formatRemaining } from "@lib/game/play-countdown";
import type { RoutineHeader, RoutinePlayContext } from "@lib/types";
import {
  resolveStepAdapter,
  stepAdapterKey,
} from "../adapters/step-adapter.registry";
import { clock } from "../ready-gate";
import { routineHeader } from "../routine-header";

/** A readout of one field of the composed header. */
const headerField = (field: keyof RoutineHeader) =>
  function (this: RoutinePlayContext): string {
    return this.header()[field];
  };

/** The header's texts and clocks. */
export const routineHeaderMethods = {
  header(this: RoutinePlayContext): RoutineHeader {
    const step = this.currentStep();
    return routineHeader({
      routineName: this.loading ? "Routine" : this.routineName,
      ready: this.routineReady,
      finished: this.routineFinished,
      stepIndex: step ? this.steps.indexOf(step) : -1,
      stepCount: this.steps.length,
      adapter: (step && resolveStepAdapter(stepAdapterKey(step))) ?? null,
      stepRemaining: this.stepTimer ? this.formattedStepRemaining() : null,
      warmUpElapsed: this.formattedWarmUpElapsed(),
    });
  },

  headerTitle: headerField("title"),
  headerSubtitle: headerField("subtitle"),
  headerClock: headerField("clock"),
  headerClockLabel: headerField("clockLabel"),

  /**
   * The header pill's clock. A game step reads the store itself: the header
   * renders before the game mounts, when the game's own `remainingLabel` has
   * no `$store` to read.
   */
  pauseLabel(this: RoutinePlayContext): string {
    return this.game
      ? formatRemaining(this.$store.game.timerRemainingMs)
      : this.headerClock();
  },

  formattedStepRemaining(this: RoutinePlayContext): string {
    return clock(Math.max(0, this.stepRemainingSeconds));
  },
};
