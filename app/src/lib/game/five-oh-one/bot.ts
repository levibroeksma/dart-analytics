import { activeBotTurn } from "@lib/game/play-bot-seat";
import { playX01BotVisit, seatStateFor } from "@lib/game/play-screen.data";
import { fiveOhOneEngineFactory } from "@modules/game/five-oh-one.engine.module";
import { rulesFor } from "./config";
import type { FiveOhOnePlayContext } from "@lib/types";

/** The seated DartBot's 501 visit; it waits while the clock is paused. */
export const fiveOhOneBot = {
  async maybeRunBotVisit(this: FiveOhOnePlayContext) {
    if (this.$store.game.timerPaused) return;
    const turn = activeBotTurn(this);
    if (!turn) return;
    await playX01BotVisit(this, turn.botSeat, {
      factory: fiveOhOneEngineFactory,
      remainingFor: (seatRef) => this.remainingScoreFor(seatRef),
      scratchRemaining: (state, seatRef) =>
        seatStateFor(state, seatRef)!.remainingScore,
      rules: rulesFor(this),
      isClosed: (seatRef) =>
        seatStateFor(this.state(), seatRef)?.isClosed === true,
      scratchIsClosed: (state, seatRef) =>
        seatStateFor(state, seatRef)?.isClosed === true,
    });
  },
};
