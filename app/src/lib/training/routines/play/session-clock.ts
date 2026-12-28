import { SessionClock } from "@modules/ui/session-clock.module";
import type { RoutinePlayContext } from "@lib/types";

/** The routine's own clock, one count-up over every step. */
export const sessionClockMethods = {
  /**
   * The routine's own clock: one count-up spanning every step, started by
   * whichever step runs first and stopped only when the last one ends.
   * Idempotent — each step calls it, the first call wins.
   */
  startSessionClock(this: RoutinePlayContext) {
    if (this.sessionClock) return;
    this.$store.trainingSession.startSession();
    this.sessionClock = new SessionClock({
      onTick: (elapsed) => {
        this.$store.trainingSession.tick(elapsed);
      },
    });
    this.sessionClock.start();
  },

  stopSessionClock(this: RoutinePlayContext) {
    this.sessionClock?.stop();
    this.sessionClock = null;
  },
};
