import { forActiveSeat } from "@lib/game/play-screen.data";
import {
  dartsThrownCount,
  previousScoreDisplay,
  threeDartAverageDisplay,
} from "@lib/game/play-visit-stats";
import { visitDarts } from "./config";
import type { TurnFact } from "@modules/types";
import type { FiveOhOnePlayContext } from "@lib/types";

function turnsOf(turns: readonly TurnFact[], seatRef: string): TurnFact[] {
  return turns.filter((turn) => turn.participantRef === seatRef);
}

/** The open leg's turns and a 501 seat's running figures: darts thrown, average and previous score. */
export const fiveOhOneVisitReadouts = {
  turnsInCurrentLeg(this: FiveOhOnePlayContext): TurnFact[] {
    const openLeg = this.$store.game.stages.findLast(
      (stage) => stage.stageTypeKey === "LEG",
    );
    return this.$store.game.turns.filter(
      (turn) => turn.stageClientKey === openLeg?.clientKey,
    );
  },

  dartsThrownThisLegFor(this: FiveOhOnePlayContext, seatRef: string): number {
    const own = turnsOf(this.turnsInCurrentLeg(), seatRef);
    return dartsThrownCount(own, visitDarts(this));
  },

  dartsThrownThisLeg(this: FiveOhOnePlayContext): number {
    return dartsThrownCount(this.turnsInCurrentLeg(), visitDarts(this));
  },

  /**
   * Match-wide, not leg-scoped: unlike darts thrown, the average and the
   * previous visit's score are a running read on the player across the
   * whole match, so they must survive a leg boundary rather than reset to
   * zero the instant a new leg's stage opens.
   */
  averageFor(this: FiveOhOnePlayContext, seatRef: string): string {
    const own = turnsOf(this.$store.game.turns, seatRef);
    return threeDartAverageDisplay(own, visitDarts(this));
  },

  average(this: FiveOhOnePlayContext): string {
    return forActiveSeat(this, (ref) => this.averageFor(ref), "0.0");
  },

  previousScoreFor(this: FiveOhOnePlayContext, seatRef: string): string {
    return previousScoreDisplay(turnsOf(this.$store.game.turns, seatRef));
  },

  previousScore(this: FiveOhOnePlayContext): string {
    return forActiveSeat(this, (ref) => this.previousScoreFor(ref), "—");
  },
};
