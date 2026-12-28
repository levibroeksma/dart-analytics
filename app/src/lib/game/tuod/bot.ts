import {
  activeBotTurn,
  botDartObservationAt,
  botThrowObservation,
  x01BotIntent,
} from "@lib/game/play-bot-seat";
import { playBotQuickScoreVisit } from "@lib/game/play-bot-visit";
import { playRunGatedBotVisit } from "@lib/game/play-screen.data";
import { DARTS_PER_VISIT } from "@lib/game/tuod/keys";
import { tuodEngineFactory } from "@modules/game/tuod.engine.module";
import type { BotPacing, DartbotSeat, TuodPlayContext } from "@lib/types";
import type { DartObservation, TuodState } from "@modules/types";

/** VISUAL_BOARD thrower: TUOD's "remaining" for a fresh attempt is the
 * seat's own `currentTarget` — an attempt always starts at the ladder
 * target, unlike 121/501's visit-to-visit carry. Reads the typed state
 * directly (never the formatted `currentTargetLabelFor` display helper). */
function throwBotDart(
  context: TuodPlayContext,
  botSeat: DartbotSeat,
): { observation: DartObservation; pacing: BotPacing } {
  const seat = context
    .state()
    ?.seats.find(
      (candidate) => candidate.participantRef === botSeat.participantRef,
    );
  return botThrowObservation(
    botSeat,
    context.$store.game.turns,
    x01BotIntent(seat?.currentTarget ?? 0, botSeat),
  );
}

/** QUICK_SCORE thrower: `state` is the scratch engine's own live state,
 * never the real engine's — mirrors `five-oh-one-play.data.ts`. */
function throwBotQuickScoreDart(
  state: TuodState,
  botSeat: DartbotSeat,
  dartIndex: number,
): DartObservation {
  const remaining = state.seats.find(
    (seat) => seat.participantRef === botSeat.participantRef,
  )!.currentTarget;
  return botDartObservationAt(
    botSeat,
    dartIndex,
    x01BotIntent(remaining, botSeat),
  );
}

/** The DartBot's visit. */
export const tuodBotVisit = {
  async maybeRunBotVisit(this: TuodPlayContext) {
    if (this.$store.game.timerPaused) return;
    const turn = activeBotTurn(this);
    if (!turn) return;
    const { botSeat, state } = turn;

    if (this.$store.game.inputModeKey === "QUICK_SCORE") {
      const target = state.seats.find(
        (seat) => seat.participantRef === botSeat.participantRef,
      )!.currentTarget;
      const total = await playBotQuickScoreVisit(
        this,
        botSeat,
        tuodEngineFactory,
        (scratchState, dartIndex) =>
          throwBotQuickScoreDart(scratchState, botSeat, dartIndex),
        DARTS_PER_VISIT,
      );
      if (total === null) return;
      await this.recordAttempt({
        checkedOut: total === target,
        finishedOnDouble: total === target,
      });
      return;
    }

    await playRunGatedBotVisit(this, botSeat, () =>
      throwBotDart(this, botSeat),
    );
  },
};
