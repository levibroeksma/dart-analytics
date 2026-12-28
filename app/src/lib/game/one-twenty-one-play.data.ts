import { oneTwentyOneAttemptReadouts } from "@lib/game/one-twenty-one/attempt-readouts";
import { oneTwentyOneConfirms } from "@lib/game/one-twenty-one/confirms";
import { countdownConfigOf } from "@lib/game/one-twenty-one/duration";
import { oneTwentyOneEnding } from "@lib/game/one-twenty-one/ending";
import { GAME_TYPE_KEY } from "@lib/game/one-twenty-one/keys";
import { oneTwentyOneReadouts } from "@lib/game/one-twenty-one/readouts";
import { oneTwentyOneVisits } from "@lib/game/one-twenty-one/visits";
import { restartCountdown } from "@lib/game/play-countdown";
import { runPlayAgain, variantsPlayAgain } from "@lib/game/play-lifecycle";
import {
  boundBoardInput,
  playTimedInit,
  resetTimerStoreFields,
  timedScoreScreenData,
} from "@lib/game/play-screen.data";
import { getEngineFactory } from "@modules/game/engine.registry";
import { OneTwentyOneEngine } from "@modules/game/one-twenty-one.engine.module";
import type {
  BotFlight,
  OneTwentyOnePlayContext,
  OneTwentyOneResultsSnapshot,
  OneTwentyOneSessionConfig,
} from "@lib/types";
import type { DartCount, DartObservation } from "@modules/types";

/** The ruleset versions the shared 121 play page can resume and replay. */
const RESUMABLE_RULESET_VERSIONS = new Set(["121_V1", "121_V2", "121_V3"]);

/**
 * Rebuilds the engine for the persisted session, replaying the store's fact
 * log so a reload restores the game exactly. Accepts either ruleset version
 * — both build the same `OneTwentyOneEngine` class (Pattern 18) — since
 * `/games/121/play` is shared between them.
 */
function resumeEngine(
  game: OneTwentyOnePlayContext["$store"]["game"],
): OneTwentyOneEngine | null {
  const { configSnapshot, rulesetVersionKey } = game;
  if (
    !configSnapshot ||
    !rulesetVersionKey ||
    !RESUMABLE_RULESET_VERSIONS.has(rulesetVersionKey)
  )
    return null;
  const factory = getEngineFactory(rulesetVersionKey);
  if (!factory) return null;
  const engine = factory.create(configSnapshot, {
    stages: game.stages,
    turns: game.turns,
  });
  return engine instanceof OneTwentyOneEngine ? engine : null;
}

/**
 * Replays the same configuration template the first session used,
 * against whichever ruleset version that session actually used —
 * `121_V1` stays on `121_V1`, `121_V2` on `121_V2`. A `121_V3` replay
 * resends every rule setting, since no preset carries them. Delegates to `play-lifecycle.ts`'s
 * shared `runPlayAgain`.
 */
async function replaySession(context: OneTwentyOnePlayContext): Promise<void> {
  const rulesetVersionKey = context.$store.game.rulesetVersionKey;
  if (
    !rulesetVersionKey ||
    !RESUMABLE_RULESET_VERSIONS.has(rulesetVersionKey)
  ) {
    return;
  }
  await runPlayAgain(
    context,
    GAME_TYPE_KEY,
    rulesetVersionKey,
    (engine) => (engine instanceof OneTwentyOneEngine ? engine : null),
    rulesetVersionKey === "121_V3"
      ? variantsPlayAgain<OneTwentyOneSessionConfig>(rulesetVersionKey)
      : undefined,
    () => {
      resetTimerStoreFields(context);
      context.pendingCheckoutScore = null;
      context.pendingDartObservation = null;
      context.showDoubleConfirm = false;
      context.showSessionFinishConfirm = false;
      context.scoreInput.clear();
    },
    (engine) =>
      restartCountdown(
        context,
        context.$store.game.configSnapshot &&
          countdownConfigOf(context.$store.game.configSnapshot),
        engine,
      ),
  );
}

/** `init` binds the board input to the live component (`boundBoardInput`). */
export function oneTwentyOnePlay() {
  const board = boundBoardInput<OneTwentyOnePlayContext>();

  return {
    ...board.data,
    ...timedScoreScreenData<OneTwentyOneEngine, OneTwentyOneResultsSnapshot>(),
    pendingCheckoutScore: null as number | null,
    dartsAtDouble: null as DartCount | null,
    dartsToFinish: null as DartCount | null,
    pendingDartObservation: null as DartObservation | null,
    showDoubleConfirm: false,
    showSessionFinishConfirm: false,
    botThrowing: false,
    botFlight: null as BotFlight | null,
    ...oneTwentyOneReadouts,
    ...oneTwentyOneAttemptReadouts,

    async init(this: OneTwentyOnePlayContext) {
      board.bind(this);
      await playTimedInit(this, GAME_TYPE_KEY, resumeEngine, countdownConfigOf);
    },
    ...oneTwentyOneVisits,
    ...oneTwentyOneConfirms,
    ...oneTwentyOneEnding,

    playAgain(this: OneTwentyOnePlayContext) {
      return replaySession(this);
    },
  };
}
