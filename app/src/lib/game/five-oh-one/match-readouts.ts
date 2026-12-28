import { forActiveSeat, seatStateFor } from "@lib/game/play-screen.data";
import { storeFoldedState } from "@lib/game/seat-race-play";
import { foldFiveOhOneState } from "@modules/game/five-oh-one.engine.module";
import type { FiveOhOnePlayContext } from "@lib/types";

/** Where the 501 match stands: the fold and each seat's score and legs. */
export const fiveOhOneMatchReadouts = {
  /**
   * Folds the store's own fact log — never `engine.state()` — so every
   * Alpine display expression that calls this re-renders when
   * `recordFacts` writes a new turn. The engine is a plain class instance;
   * its internal mutations carry no Alpine reactivity (see
   * `07-Frontend/03-Alpine-Patterns.md`'s reactive-store convention).
   */
  state: storeFoldedState(foldFiveOhOneState),

  remainingScoreFor(this: FiveOhOnePlayContext, seatRef: string): number {
    return seatStateFor(this.state(), seatRef)?.remainingScore ?? 0;
  },

  remainingScore(this: FiveOhOnePlayContext): number {
    return forActiveSeat(this, (ref) => this.remainingScoreFor(ref), 0);
  },

  legsWonFor(this: FiveOhOnePlayContext, seatRef: string): number {
    const state = this.state();
    const seat = seatStateFor(state, seatRef);
    const side = state?.sides.find(
      (candidate) => candidate.sideKey === seat?.sideKey,
    );
    return side?.legsWon ?? 0;
  },
};
