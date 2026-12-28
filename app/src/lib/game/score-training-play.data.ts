import { scoreTrainingHeader } from "@lib/game/score-training/header";
import { restartCountdown } from "@lib/game/play-countdown";
import { resumeVersionedEngine, runPlayAgain } from "@lib/game/play-lifecycle";
import {
  boundBoardInput,
  playTimedInit,
  resetTimerStoreFields,
  timedScoreScreenData,
} from "@lib/game/play-screen.data";
import { scoreTrainingBotVisit } from "@lib/game/score-training/bot";
import { scoreTrainingEnding } from "@lib/game/score-training/ending";
import { scoreTrainingFinish } from "@lib/game/score-training/finish";
import { GAME_TYPE_KEY } from "@lib/game/score-training/keys";
import { scoreTrainingLegReadouts } from "@lib/game/score-training/leg-readouts";
import { playAgainOverrides } from "@lib/game/score-training/play-again";
import { scoreTrainingReadouts } from "@lib/game/score-training/readouts";
import { isV2 } from "@lib/game/score-training/variant";
import { scoreTrainingVisits } from "@lib/game/score-training/visits";
import { ScoreTrainingEngine } from "@modules/game/score-training.engine.module";
import type {
  AnyScoreTrainingSnapshot,
  BotFlight,
  RulesetVersionKey,
  ScoreTrainingPlayContext,
  ScoreTrainingResultsSnapshot,
} from "@lib/types";
import type { DartObservation } from "@modules/types";

const RESUMABLE_KEYS = new Set<RulesetVersionKey>([
  "SCORE_TRAINING_V1",
  "SCORE_TRAINING_V2",
]);

/**
 * Replays the same configuration template the first session used,
 * under the session's own ruleset version and options. Delegates to
 * `play-lifecycle.ts`'s shared `runPlayAgain`.
 */
async function replaySession(context: ScoreTrainingPlayContext): Promise<void> {
  const key = isV2(context) ? "SCORE_TRAINING_V2" : "SCORE_TRAINING_V1";
  await runPlayAgain(
    context,
    GAME_TYPE_KEY,
    key,
    (engine) => (engine instanceof ScoreTrainingEngine ? engine : null),
    (config) => playAgainOverrides(key, config),
    () => {
      resetTimerStoreFields(context);
      context.pendingFinishScore = null;
      context.pendingDartObservation = null;
      context.showFinishConfirm = false;
      context.scoreInput.clear();
    },
    (engine) =>
      restartCountdown(context, context.$store.game.configSnapshot, engine),
  );
}

/** `init` binds the board input to the live component (`boundBoardInput`). */
export function scoreTrainingPlay() {
  const board = boundBoardInput<ScoreTrainingPlayContext>();

  return {
    ...board.data,
    ...timedScoreScreenData<
      ScoreTrainingEngine,
      ScoreTrainingResultsSnapshot
    >(),
    pendingFinishScore: null as number | null,
    pendingDartObservation: null as DartObservation | null,
    showFinishConfirm: false,
    botThrowing: false,
    botFlight: null as BotFlight | null,
    ...scoreTrainingReadouts,
    ...scoreTrainingHeader,
    ...scoreTrainingLegReadouts,

    /**
     * Reconciles via the shared reconcileActiveSession helper.
     *
     * On "match", resume silently (no Continue/Abandon modal — that is
     * setup-only): the engine is rebuilt from the persisted facts and the
     * store is written back from `engine.facts()` immediately, so the two
     * agree before any input. Any other outcome shows no session; nothing is
     * abandoned here (D460).
     */
    async init(this: ScoreTrainingPlayContext) {
      board.bind(this);
      await playTimedInit(
        this,
        GAME_TYPE_KEY,
        (game) =>
          resumeVersionedEngine<AnyScoreTrainingSnapshot, ScoreTrainingEngine>(
            game,
            RESUMABLE_KEYS,
            (candidate): candidate is ScoreTrainingEngine =>
              candidate instanceof ScoreTrainingEngine,
          ),
        (config) => config,
      );
    },
    ...scoreTrainingVisits,
    ...scoreTrainingBotVisit,
    ...scoreTrainingFinish,
    ...scoreTrainingEnding,

    playAgain(this: ScoreTrainingPlayContext) {
      return replaySession(this);
    },
  };
}
