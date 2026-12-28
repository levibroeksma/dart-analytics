import {
  forActiveSeat,
  seatReadouts,
  seatStateFor,
} from "@lib/game/play-screen.data";
import { countOfBudget } from "@lib/game/play-subtitle";
import type { TuodPlayContext } from "@lib/types";
import type { TuodSeatState } from "@modules/types";

/** How many attempts a TUOD seat has resolved, and the play header. */
export const tuodAttemptReadouts = {
  /**
   * Play-header subtitle: the throwing seat's next attempt (`ATTEMPT 4`),
   * `ATTEMPT 4 OF 10` against a ROUNDS budget, held at the last attempt
   * once it is spent; blank before config loads.
   */
  subtitle(this: TuodPlayContext): string {
    const state = this.state();
    const config = this.$store.game.configSnapshot;
    if (!state || !config) return "";
    const attempt = this.attemptsFor(state.activeParticipantRef) + 1;
    return countOfBudget(
      "ATTEMPT",
      attempt,
      config.durationType === "ROUNDS" ? config.durationValue : null,
    );
  },

  attemptsFor(this: TuodPlayContext, seatRef: string): number {
    const seat = seatStateFor(this.state(), seatRef);
    return seat?.attempts ?? 0;
  },

  attempts(this: TuodPlayContext): number {
    return forActiveSeat(this, (ref) => this.attemptsFor(ref), 0);
  },

  /** The seat's resolved attempts as `successes · failures` (`3 · 1`). */
  ...seatReadouts<TuodPlayContext, TuodSeatState, "successFailure">(
    {
      successFailure: (seat) => `${seat.successes} · ${seat.failures}`,
    },
    "0 · 0",
  ),
};
