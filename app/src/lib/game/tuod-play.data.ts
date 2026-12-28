import { tuodAttemptReadouts } from "@lib/game/tuod/attempt-readouts";
import { restartCountdown } from "@lib/game/play-countdown";
import { resumeGameEngine, runPlayAgain } from "@lib/game/play-lifecycle";
import {
  boundBoardInput,
  playTimedInit,
  resetTimerStoreFields,
  timedScoreScreenData,
} from "@lib/game/play-screen.data";
import { tuodAttempts } from "@lib/game/tuod/attempts";
import { tuodBotVisit } from "@lib/game/tuod/bot";
import { tuodCheckoutReadouts } from "@lib/game/tuod/checkout-readouts";
import { tuodDarts } from "@lib/game/tuod/darts";
import { tuodEnding } from "@lib/game/tuod/ending";
import { tuodFinish } from "@lib/game/tuod/finish";
import { GAME_TYPE_KEY, RULESET_VERSION_KEY } from "@lib/game/tuod/keys";
import { tuodReadouts } from "@lib/game/tuod/readouts";
import { TuodEngine } from "@modules/game/tuod.engine.module";
import type {
  BotFlight,
  TuodPlayContext,
  TuodResultsSnapshot,
  TuodSnapshot,
} from "@lib/types";
import type {
  DartCount,
  DartObservation,
  TuodAttemptInput,
} from "@modules/types";

/**
 * Replays with the session's own duration as an override — the same
 * carry-over `score-training-play.data.ts`'s `playAgain()` does.
 * Delegates to `play-lifecycle.ts`'s shared `runPlayAgain`. Unlike
 * 501/121/Score Training's own `playAgain`, this reset callback does not
 * call `scoreInput.clear()` — preserved exactly as this file's own
 * pre-existing asymmetry, not added or removed by this refactor.
 */
async function replaySession(context: TuodPlayContext): Promise<void> {
  await runPlayAgain(
    context,
    GAME_TYPE_KEY,
    RULESET_VERSION_KEY,
    (engine) => (engine instanceof TuodEngine ? engine : null),
    (config) => ({
      snapshot: config,
      wire: { duration_value: config.durationValue },
    }),
    () => {
      resetTimerStoreFields(context);
      context.pendingAttempt = null;
      context.pendingDartObservation = null;
      context.showFinishConfirm = false;
    },
    (engine) =>
      restartCountdown(context, context.$store.game.configSnapshot, engine),
  );
}

/** `init` binds the board input to the live component (`boundBoardInput`). */
export function tuodPlay() {
  const board = boundBoardInput<TuodPlayContext>();

  return {
    ...board.data,
    ...timedScoreScreenData<TuodEngine, TuodResultsSnapshot>(),
    pendingAttempt: null as TuodAttemptInput | null,
    pendingCheckoutScore: null as number | null,
    pendingDartObservation: null as DartObservation | null,
    dartsAtDouble: null as DartCount | null,
    dartsToFinish: null as DartCount | null,
    showDoubleConfirm: false,
    showFinishConfirm: false,
    botThrowing: false,
    botFlight: null as BotFlight | null,
    ...tuodReadouts,
    ...tuodAttemptReadouts,
    ...tuodCheckoutReadouts,

    /**
     * Reconciles via the shared reconcileActiveSession helper. On "match",
     * resume silently: the engine is rebuilt from the persisted facts and the
     * store is written back from `engine.facts()` immediately. Any other
     * outcome shows no session; nothing is abandoned here (D460).
     */
    async init(this: TuodPlayContext) {
      board.bind(this);
      await playTimedInit(
        this,
        GAME_TYPE_KEY,
        (game) =>
          resumeGameEngine<TuodSnapshot, TuodEngine>(
            game,
            RULESET_VERSION_KEY,
            (candidate): candidate is TuodEngine =>
              candidate instanceof TuodEngine,
          ),
        (config) => config,
      );
    },
    ...tuodAttempts,
    ...tuodBotVisit,
    ...tuodDarts,
    ...tuodFinish,
    ...tuodEnding,

    playAgain(this: TuodPlayContext) {
      return replaySession(this);
    },
  };
}
