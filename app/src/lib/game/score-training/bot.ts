import {
  activeBotTurn,
  botDartObservationAt,
  botThrowObservation,
} from "@lib/game/play-bot-seat";
import { playBotQuickScoreVisit } from "@lib/game/play-bot-visit";
import { playRunGatedBotVisit } from "@lib/game/play-screen.data";
import { isV2, variantOf } from "@lib/game/score-training/variant";
import { chooseTarget } from "@modules/dartbot/strategy/scoring.strategy.module";
import {
  scoreTrainingEngineFactory,
  scoreTrainingV2EngineFactory,
} from "@modules/game/score-training.engine.module";
import type {
  BotPacing,
  DartbotSeat,
  ScoreTrainingPlayContext,
} from "@lib/types";
import type { DartObservation, ThrowIntent } from "@modules/types";

const DARTS_PER_VISIT = 3;

/** The bot's aim for the visit it is about to throw or is throwing. */
function botTarget(
  context: ScoreTrainingPlayContext,
  botSeat: DartbotSeat,
): ThrowIntent {
  const closed = context.$store.game.turns.filter(
    (turn) =>
      turn.participantRef === botSeat.participantRef &&
      turn.completedAt !== null,
  );
  return chooseTarget(variantOf(context), closed.length);
}

function throwBotDart(
  context: ScoreTrainingPlayContext,
  botSeat: DartbotSeat,
): { observation: DartObservation; pacing: BotPacing } {
  return botThrowObservation(
    botSeat,
    context.$store.game.turns,
    botTarget(context, botSeat),
  );
}

/**
 * The bot seat when it is the bot's turn to throw — a bot is seated, the
 * engine is up, the session is neither finished nor paused, and the active
 * seat is the bot's — otherwise null.
 */
function botSeatToThrow(context: ScoreTrainingPlayContext): DartbotSeat | null {
  if (context.$store.game.timerPaused) return null;
  return activeBotTurn(context)?.botSeat ?? null;
}

/** The DartBot's visit. */
export const scoreTrainingBotVisit = {
  async maybeRunBotVisit(this: ScoreTrainingPlayContext) {
    const botSeat = botSeatToThrow(this);
    if (!botSeat || !this.engine) return;

    if (this.$store.game.inputModeKey === "QUICK_SCORE") {
      const total = await playBotQuickScoreVisit(
        this,
        botSeat,
        isV2(this) ? scoreTrainingV2EngineFactory : scoreTrainingEngineFactory,
        (_state, dartIndex) =>
          botDartObservationAt(botSeat, dartIndex, botTarget(this, botSeat)),
        DARTS_PER_VISIT,
      );
      if (total === null) return;
      const completes = this.engine.wouldComplete(total);
      this.engine.record(total);
      this.$store.game.recordFacts(this.engine.facts());
      if (!completes) return;
      this.finished = true;
      this.completionStatus = "pending";
      await this.uploadAndCompleteSession();
      return;
    }

    await playRunGatedBotVisit(this, botSeat, () =>
      throwBotDart(this, botSeat),
    );
  },
};
