import { fiveOhOneBot } from "@lib/game/five-oh-one/bot";
import { uploadEndedSpeedRun } from "@lib/game/five-oh-one/clock";
import { countdownConfigOf } from "@lib/game/five-oh-one/config";
import { fiveOhOneConfirms } from "@lib/game/five-oh-one/confirms";
import { fiveOhOneReadouts } from "@lib/game/five-oh-one/readouts";
import { fiveOhOneReplayWire } from "@lib/game/five-oh-one/replay";
import {
  fiveOhOneResults,
  fiveOhOneResultsTitle,
} from "@lib/game/five-oh-one/results";
import { fiveOhOneVisits } from "@lib/game/five-oh-one/visits";
import { playAgainStarterData } from "@lib/game/play-again-starter";
import { restartCountdown } from "@lib/game/play-countdown";
import {
  playUploadAndCompleteSession,
  resumeVersionedEngine,
  runPlayAgain,
} from "@lib/game/play-lifecycle";
import {
  boundBoardInput,
  playScreenActions,
  playScreenState,
  playTimedInit,
  resetTimerStoreFields,
  timedPlayData,
} from "@lib/game/play-screen.data";

// Value import, not `import type`: the class is the narrowing target below,
// and importing it also runs the module's side effect, which registers
// fiveOhOneEngineFactory so the registry can resolve this page's own
// RULESET_VERSION_KEYS. `fiveOhOneEngineFactory` is imported directly (not via
// the type-erased registry), keeping its concrete `FiveOhOneState` typing.
import { FiveOhOneEngine } from "@modules/game/five-oh-one.engine.module";

import { ScoreInputBuffer } from "@modules/game/score-input.module";
import type { RulesetVersionKey } from "@lib/types";
import type { DartCount, DartObservation } from "@modules/types";
import type {
  BotFlight,
  FiveOhOnePlayContext,
  FiveOhOneResultsSnapshot,
} from "./types";

const GAME_TYPE_KEY = "501";
const RULESET_VERSION_KEYS = new Set<RulesetVersionKey>([
  "501_V1",
  "501_V2",
  "501_V3",
]);

/**
 * Rebuilds the engine for the persisted session, replaying the store's fact
 * log so a reload restores the game exactly. Only this page's own ruleset is
 * ever resolved — mirrors `score-training-play.data.ts`'s `resumeEngine`.
 */
function resumeEngine(
  game: FiveOhOnePlayContext["$store"]["game"],
): FiveOhOneEngine | null {
  return resumeVersionedEngine(
    game,
    RULESET_VERSION_KEYS,
    (engine): engine is FiveOhOneEngine => engine instanceof FiveOhOneEngine,
  );
}

/** `fiveOhOnePlay`'s upload and replay methods; each reads its instance through `this`. */
const fiveOhOnePlayMethods = {
  /**
   * Uploads the fact log, then marks the session COMPLETED. Delegates to
   * `play-lifecycle.ts`'s shared `playUploadAndCompleteSession`. Unlike
   * 121/Score Training/TUOD's own local snapshot builders, `fiveOhOneResults`
   * reads `winningSideKey`/`legsWonFor` off the
   * context directly rather than off a passed `finalState`, so it is
   * wrapped rather than passed straight through — `resolveFinalState` here
   * only signals "state is available", matching this file's own
   * `state()`.
   */
  async uploadAndCompleteSession(this: FiveOhOnePlayContext): Promise<void> {
    return playUploadAndCompleteSession(
      this,
      () => fiveOhOneResults(this),
      () => this.state(),
    );
  },

  resultsTitle(this: FiveOhOnePlayContext): string {
    return fiveOhOneResultsTitle(this.resultsSnapshot, this.$store.game.seats);
  },

  /**
   * Replays the same configuration template the first session used, with
   * the current legs-to-win as an override. Delegates to
   * `play-lifecycle.ts`'s shared `runPlayAgain`.
   */
  async playAgain(this: FiveOhOnePlayContext) {
    const rulesetVersionKey = this.$store.game.rulesetVersionKey;
    if (!rulesetVersionKey) return;
    if (!RULESET_VERSION_KEYS.has(rulesetVersionKey)) return;
    await runPlayAgain(
      this,
      GAME_TYPE_KEY,
      rulesetVersionKey,
      (engine) => (engine instanceof FiveOhOneEngine ? engine : null),
      (config) => ({
        snapshot: config,
        wire: fiveOhOneReplayWire(config),
      }),
      () => {
        resetTimerStoreFields(this);
        this.pendingCheckoutScore = null;
        this.pendingDartObservation = null;
        this.showDoubleConfirm = false;
        this.showMatchFinishConfirm = false;
        this.scoreInput.clear();
      },
      (engine) => restartSpeedClock(this, engine),
    );
  },
};

/** Starts the Speed 501 clock of a replayed game; a match has none. */
function restartSpeedClock(
  screen: FiveOhOnePlayContext,
  engine: FiveOhOneEngine,
) {
  const config = screen.$store.game.configSnapshot;
  restartCountdown(screen, config && countdownConfigOf(config), engine);
}

/** `init` binds the board input to the live component (`boundBoardInput`). */
export function fiveOhOnePlay() {
  const board = boundBoardInput<FiveOhOnePlayContext>();

  return {
    ...playScreenState<FiveOhOneEngine, FiveOhOneResultsSnapshot>(),
    ...playAgainStarterData(),
    ...board.data,
    ...playScreenActions(),
    ...timedPlayData(),

    scoreInput: new ScoreInputBuffer({ maxLength: 3 }),
    pendingCheckoutScore: null as number | null,
    dartsAtDouble: null as DartCount | null,
    dartsToFinish: null as DartCount | null,
    pendingDartObservation: null as DartObservation | null,
    showDoubleConfirm: false,
    showMatchFinishConfirm: false,
    botThrowing: false,
    botFlight: null as BotFlight | null,
    ...fiveOhOneReadouts,

    async init(this: FiveOhOnePlayContext) {
      board.bind(this);
      await playTimedInit(this, GAME_TYPE_KEY, resumeEngine, countdownConfigOf);
      await uploadEndedSpeedRun(this);
    },
    ...fiveOhOneVisits,
    ...fiveOhOneConfirms,
    ...fiveOhOneBot,
    ...fiveOhOnePlayMethods,
  };
}
