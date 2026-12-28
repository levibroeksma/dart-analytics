import { SegmentTimer } from "@modules/ui/segment-timer.module";
import { resolveWarmUpPhaseDurations } from "@modules/training/exercises/warm-up.engine.module";
import type { RoutinePlayContext, WarmUpEngineInput } from "@lib/types";
import { expireDartEngines } from "./dart-engines";

/** Stops and drops the running exercise and warm-up timers. */
export function stopStepTimers(ctx: RoutinePlayContext): void {
  ctx.stepTimer?.stop();
  ctx.stepTimer = null;
  ctx.warmUpTimer?.stop();
  ctx.warmUpTimer = null;
}

/** Freezes or resumes the running exercise or warm-up step's timer. */
function toggleStepTimer(ctx: RoutinePlayContext): void {
  ctx.timerPaused = !ctx.timerPaused;
  const timer = ctx.stepTimer ?? ctx.warmUpTimer;
  if (ctx.timerPaused) timer?.pause();
  else timer?.resume();
}

/** The running step's timer and the one pause that freezes it. */
export const stepTimerMethods = {
  /**
   * The step's own clock. `SegmentTimer` drives both the on-screen
   * countdown and expiry, so there is no second scheduler to drift
   * against it. The engines stay clockless (D264): expiry reaches them
   * as `expireTimer()`.
   */
  startStepTimer(this: RoutinePlayContext, durationSeconds: number) {
    this.clearPause();
    this.stepRemainingSeconds = durationSeconds;
    this.stepTimer = new SegmentTimer({
      segmentDurationsSeconds: [durationSeconds],
      direction: "countdown",
      onTick: (remaining) => {
        this.stepRemainingSeconds = remaining;
      },
      onComplete: () => {
        expireDartEngines(this);
        void this.completeCurrentStep();
      },
    });
    this.stepTimer.start();
    this.startSessionClock();
  },

  /**
   * Called from the warm-up adapter's `open()`. Audio was unlocked by the
   * routine ready gate's gesture (`confirmRoutineReady`); `unlockAudio()`
   * here is a harmless repeat.
   */
  startWarmUpTimer(
    this: RoutinePlayContext,
    configuration: Record<string, unknown>,
  ) {
    this.clearPause();
    this.warmUpElapsedSeconds = 0;
    this.warmUpTimer = new SegmentTimer({
      direction: "countup",
      segmentDurationsSeconds: resolveWarmUpPhaseDurations(
        configuration as WarmUpEngineInput,
      ),
      onTick: (elapsed) => {
        this.warmUpElapsedSeconds = elapsed;
      },
      onSegmentChange: () => {
        this.warmUpEngine?.advance();
      },
      onComplete: () => {
        this.warmUpEngine?.advance();
        void this.completeCurrentStep();
      },
    });
    this.warmUpTimer.unlockAudio();
    this.warmUpTimer.start();
    this.startSessionClock();
  },

  clearPause(this: RoutinePlayContext) {
    this.timerPaused = false;
    this.sessionClock?.resume();
  },

  /**
   * One pause for every timed step. A game step keeps its own pause
   * (`$store.game.timerPaused`); an exercise or warm-up step freezes its
   * `SegmentTimer`. The routine's `SessionClock` follows either, so paused
   * time never counts toward the session.
   */
  togglePause(this: RoutinePlayContext) {
    if (!this.pausable()) return;
    if (this.game) this.game.togglePause?.();
    else toggleStepTimer(this);
    if (this.paused()) this.sessionClock?.pause();
    else this.sessionClock?.resume();
  },
};
