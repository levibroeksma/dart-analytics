import {
  durationTypeOf,
  durationValueOf,
} from "@lib/game/one-twenty-one/duration";
import { DARTS_PER_VISIT } from "@lib/game/one-twenty-one/keys";
import {
  activeSeatStateOf,
  forActiveSeat,
  seatStateFor,
} from "@lib/game/play-screen.data";
import { countOfBudget, joinSubtitle } from "@lib/game/play-subtitle";
import { dartsLeftForSeat } from "@lib/game/play-visit-stats";
import { oneTwentyOneVisitsPerAttempt } from "@modules/game/one-twenty-one.engine.module";
import type { OneTwentyOnePlayContext } from "@lib/types";

/** How far into its attempt a seat is, and the play header. */
export const oneTwentyOneAttemptReadouts = {
  visitsThisAttemptFor(this: OneTwentyOnePlayContext, seatRef: string): number {
    const seat = seatStateFor(this.state(), seatRef);
    return seat?.visitsThisAttempt ?? 0;
  },

  /** Visits one attempt allows under this session's dart budget. */
  visitsPerAttempt(this: OneTwentyOnePlayContext): number {
    const config = this.$store.game.configSnapshot;
    return config ? oneTwentyOneVisitsPerAttempt(config) : 3;
  },

  visitsThisAttempt(this: OneTwentyOnePlayContext): number {
    return forActiveSeat(this, (ref) => this.visitsThisAttemptFor(ref), 0);
  },

  /** Darts the seat has thrown in its open attempt: three per closed visit plus the open visit's own. */
  dartsThisAttemptFor(this: OneTwentyOnePlayContext, seatRef: string): number {
    const openDarts =
      DARTS_PER_VISIT -
      dartsLeftForSeat(this.$store.game.turns, seatRef, DARTS_PER_VISIT);
    return this.visitsThisAttemptFor(seatRef) * DARTS_PER_VISIT + openDarts;
  },

  dartsThisAttempt(this: OneTwentyOnePlayContext): number {
    return forActiveSeat(this, (ref) => this.dartsThisAttemptFor(ref), 0);
  },

  /**
   * Play-header subtitle: the throwing seat's attempt (`ATTEMPT 3 · 9 DARTS`),
   * `ATTEMPT 3 OF 10 · 9 DARTS` against a ROUNDS budget, held at the last
   * attempt once it is spent; blank before config loads.
   */
  subtitle(this: OneTwentyOnePlayContext): string {
    const seat = activeSeatStateOf(this.state());
    if (!seat) return "";
    const config = this.$store.game.configSnapshot;
    const attempt = seat.attemptsCompleted + 1;
    const rounds =
      durationTypeOf(config) === "ROUNDS" ? durationValueOf(config) : null;
    return joinSubtitle([
      countOfBudget("ATTEMPT", attempt, rounds),
      `${this.visitsPerAttempt() * DARTS_PER_VISIT} DARTS`,
    ]);
  },
};
