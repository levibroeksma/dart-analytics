import {
  activeSeatStateOf,
  playScreenState,
  boardPlayActions,
  botVisualBoardData,
  playScreenActions,
  forActiveSeat,
  resetTimerForPlayAgain,
  timedPlayData,
  seatStateFor,
} from "@lib/game/play-screen.data";
import { botSeatState, botThrowObservation } from "@lib/game/play-bot-seat";
import { playAgainStarterData } from "@lib/game/play-again-starter";
import { matchWinnerName } from "@lib/game/match-result-text";
import { doublesPath, targetAt } from "@modules/game/board-progression.module";
import {
  doublesPathObservation,
  doublesPathPreviewSegments,
  doublesPathTargetLabel,
} from "@lib/game/doubles-path-play";
import {
  playUploadAndCompleteSession,
  runPlayAgain,
  resumeVersionedEngine,
} from "@lib/game/play-lifecycle";
import {
  resumeTimedRun,
  startTimedRun,
  timedRunActions,
  timedRunConfig,
} from "@lib/game/timed-run-play";
import { targetOrderFor } from "@lib/game/target-order";
import { accuracyDisplay } from "@lib/game/play-visit-stats";
import { chooseTarget } from "@modules/dartbot/strategy/dictated.strategy.module";
import { joinSubtitle, orderModeLabel } from "@lib/game/play-subtitle";
import type {
  RulesetVersionKey,
  DartbotSeat,
  DoublesTrainingSnapshot,
} from "@lib/types";
import type {
  DartObservation,
  DoublesRun,
  DoublesTrainingSeatState,
  DoublesTrainingState,
} from "@modules/types";
import type {
  BotPacing,
  DoublesPreviewSegment,
  DoublesTrainingPlayContext,
  DoublesTrainingResultsSnapshot,
  DoublesTrainingSeatResult,
  DoublesTrainingTimedResult,
} from "./types";

// Value import, not `import type`: the class is the narrowing target below,
// and importing it also runs the module's side effect, which registers
// every Doubles Training factories so the registry can resolve every
// RESUMABLE key.
import {
  bestDoublesRun,
  doublesRuns,
  DoublesTrainingEngine,
  foldDoublesTrainingState,
} from "@modules/game/doubles-training.engine.module";

const GAME_TYPE_KEY = "DOUBLES_TRAINING";
const RESUMABLE = new Set<RulesetVersionKey>([
  "DOUBLES_TRAINING_V1",
  "DOUBLES_TRAINING_V2",
  "DOUBLES_TRAINING_V3",
]);

function targetLabelOf(
  config: DoublesTrainingSnapshot,
  seat: DoublesTrainingSeatState,
): string {
  return doublesPathTargetLabel(
    targetAt(doublesPath(config.targetOrder), seat.targetIndex),
  );
}

/** A timed seat's runs: how many it completed, the best in its mode's measure, where it stood and its darts. */
function timedStatsFor(
  seat: DoublesTrainingSeatState,
  config: DoublesTrainingSnapshot,
  dartsThrown: number,
): DoublesTrainingTimedResult {
  const runs = doublesRuns(seat.outcomes, config.mode);
  const best = bestDoublesRun(runs, config.mode);
  const bestLabel = (run: DoublesRun) =>
    config.mode === "EASY" ? `${run.hits} hits` : `${run.darts} darts`;
  return {
    runs: runs.length,
    bestRun: best && bestLabel(best),
    reached: targetLabelOf(config, seat),
    dartsThrown,
  };
}

function statsFor(
  config: DoublesTrainingSnapshot | null,
  seat: DoublesTrainingSeatState,
): DoublesTrainingSeatResult {
  const hitOutcomes = seat.outcomes.filter((outcome) => outcome.hit);
  const dartsThrown = seat.outcomes.reduce(
    (sum, outcome) => sum + (outcome.hitDartNumber ?? 3),
    0,
  );
  return {
    participantRef: seat.participantRef,
    sideKey: seat.sideKey,
    hits: hitOutcomes.length,
    on1st: hitOutcomes.filter((outcome) => outcome.hitDartNumber === 1).length,
    on2nd: hitOutcomes.filter((outcome) => outcome.hitDartNumber === 2).length,
    on3rd: hitOutcomes.filter((outcome) => outcome.hitDartNumber === 3).length,
    accuracy: accuracyDisplay(hitOutcomes.length, dartsThrown),
    misses: seat.outcomes.filter((outcome) => !outcome.hit).length,
    ...(seat.status === "LOST" ? { gameOver: true as const } : {}),
    ...(config && timedRunConfig(config)
      ? timedStatsFor(seat, config, dartsThrown)
      : {}),
  };
}

/**
 * Rebuilds the engine for the persisted session, replaying the store's fact
 * log so a reload restores the game exactly. Mirrors
 * `bobs27-play.data.ts`'s `resumeEngine`.
 */
function resumeEngine(
  game: DoublesTrainingPlayContext["$store"]["game"],
): DoublesTrainingEngine | null {
  return resumeVersionedEngine(
    game,
    RESUMABLE,
    (engine): engine is DoublesTrainingEngine =>
      engine instanceof DoublesTrainingEngine,
  );
}

/**
 * The real per-dart thrower: reads the target off the bot's own seat state,
 * then `botThrowObservation` runs the shipped pipeline (skill curve, seeded
 * RNG, dictated strategy, throw engine). The target path reads `config.targetOrder` rather than the
 * default ascending doubles path, since Doubles Training's order mode is
 * itself configurable. `dartIndex` is
 * re-derived from the fact log on every call — never held on this closure —
 * so an undone bot visit re-throws identically from the same seed
 * (`08-DartBot.md` §Determinism and Replay).
 */
function throwBotDart(
  context: DoublesTrainingPlayContext,
  botSeat: DartbotSeat,
): { observation: DartObservation; pacing: BotPacing } {
  const seatState = botSeatState(context.state(), botSeat);
  const config = context.$store.game.configSnapshot!;
  const target = targetAt(
    doublesPath(config.targetOrder),
    seatState.targetIndex,
  );
  return botThrowObservation(
    botSeat,
    context.$store.game.turns,
    chooseTarget({ target }),
  );
}

/** The results title's reason a 1v1 was won: a game over, the race of Hard and Challenge, or Easy's higher hit count. */
function winReason(
  mode: string | undefined,
  loserName: string | undefined,
): string {
  if (loserName) return `${loserName} is game over`;
  return mode === "HARD" || mode === "CHALLENGE"
    ? "first to finish"
    : "most doubles hit";
}

/** A timed session's title: the runs it completed and the target it stopped on; null when untimed. */
function timedTitle(
  seat: DoublesTrainingSeatResult | undefined,
): string | null {
  if (seat?.runs === undefined) return null;
  return `Time — ${seat.runs} ${seat.runs === 1 ? "run" : "runs"}, on ${seat.reached}`;
}

/** The name of the seat a game over took out; undefined when none did. */
function gameOverName(
  seats: DoublesTrainingPlayContext["$store"]["game"]["seats"],
  gameOver: DoublesTrainingSeatResult | undefined,
): string | undefined {
  return seats.find((seat) => seat.sideKey === gameOver?.sideKey)?.displayName;
}

/** An untimed session's title: a tie, the 1v1 winner and why, or how a solo run ended. */
function matchTitle(
  game: DoublesTrainingPlayContext["$store"]["game"],
  results: DoublesTrainingResultsSnapshot | null,
): string {
  if (results?.status === "TIE") return "Tie — same doubles hit!";
  const winner = matchWinnerName(game.seats, results?.winningSideKey ?? null);
  const gameOver = results?.seats.find((seat) => seat.gameOver);
  if (!winner) return gameOver ? "Game over!" : "Session complete";
  return `${winner} wins — ${winReason(game.configSnapshot?.mode, gameOverName(game.seats, gameOver))}!`;
}

/** `doublesTrainingPlay`'s methods; each reads its instance through `this`. */
const doublesTrainingPlayMethods = {
  state(this: DoublesTrainingPlayContext): DoublesTrainingState | null {
    const config = this.$store.game.configSnapshot;
    if (!config) return null;
    return foldDoublesTrainingState(
      { stages: this.$store.game.stages, turns: this.$store.game.turns },
      config,
      this.$store.game.timerExpired ?? false,
    );
  },

  /** Runs a timed session has completed so far. */
  runCount(this: DoublesTrainingPlayContext): string {
    const { configSnapshot } = this.$store.game;
    const seat = activeSeatStateOf(this.state());
    return configSnapshot && seat
      ? String(doublesRuns(seat.outcomes, configSnapshot.mode).length)
      : "0";
  },

  /** Play-header subtitle: the target order in setup wording (`LOW → HIGH`), after the mode for Hard and Challenge (`HARD · LOW → HIGH`); blank before config loads. */
  subtitle(this: DoublesTrainingPlayContext): string {
    const config = this.$store.game.configSnapshot;
    if (!config) return "";
    const order = orderModeLabel(config.orderMode);
    return config.mode === "HARD" || config.mode === "CHALLENGE"
      ? joinSubtitle([config.mode, order])
      : order;
  },

  currentTargetLabelFor(
    this: DoublesTrainingPlayContext,
    seatRef: string,
  ): string {
    const config = this.$store.game.configSnapshot;
    const seat = seatStateFor(this.state(), seatRef);
    return config && seat ? targetLabelOf(config, seat) : "";
  },

  currentTargetLabel(this: DoublesTrainingPlayContext): string {
    return forActiveSeat(this, (ref) => this.currentTargetLabelFor(ref), "");
  },

  hitCountFor(this: DoublesTrainingPlayContext, seatRef: string): string {
    const seat = seatStateFor(this.state(), seatRef);
    return String(seat?.outcomes.filter((outcome) => outcome.hit).length ?? 0);
  },

  hitCount(this: DoublesTrainingPlayContext): string {
    return forActiveSeat(this, (ref) => this.hitCountFor(ref), "0");
  },

  missCountFor(this: DoublesTrainingPlayContext, seatRef: string): string {
    const seat = seatStateFor(this.state(), seatRef);
    return String(seat?.outcomes.filter((outcome) => !outcome.hit).length ?? 0);
  },

  missCount(this: DoublesTrainingPlayContext): string {
    return forActiveSeat(this, (ref) => this.missCountFor(ref), "0");
  },

  previewSegments(this: DoublesTrainingPlayContext): DoublesPreviewSegment[] {
    return doublesPathPreviewSegments(
      this.$store.game.turns,
      this.hiddenTurnKey,
    );
  },

  /** The recreational tap row's entry point: synthesizes the observation
   * for a hit or miss on the current target and funnels it through
   * `commitDart`. */
  async recordTap(this: DoublesTrainingPlayContext, hit: boolean) {
    const config = this.$store.game.configSnapshot;
    const seat = activeSeatStateOf(this.state());
    if (!this.engine || !config || !seat || this.finished) return;
    const target = targetAt(doublesPath(config.targetOrder), seat.targetIndex);
    await this.commitDart(doublesPathObservation(target, hit));
  },

  uploadAndCompleteSession(this: DoublesTrainingPlayContext): Promise<void> {
    return playUploadAndCompleteSession(this, (finalState) => ({
      status: finalState.status === "TIE" ? "TIE" : "COMPLETE",
      winningSideKey: finalState.winningSideKey,
      seats: finalState.seats.map(
        statsFor.bind(null, this.$store.game.configSnapshot),
      ),
    }));
  },

  resultsTitle(this: DoublesTrainingPlayContext): string {
    const { resultsSnapshot } = this;
    return (
      timedTitle(resultsSnapshot?.seats[0]) ??
      matchTitle(this.$store.game, resultsSnapshot)
    );
  },

  playAgain(this: DoublesTrainingPlayContext) {
    const key = this.$store.game.rulesetVersionKey;
    if (!key || !RESUMABLE.has(key)) return Promise.resolve();
    return runPlayAgain(
      this,
      GAME_TYPE_KEY,
      key,
      (engine) => (engine instanceof DoublesTrainingEngine ? engine : null),
      (priorConfig) => {
        const targetOrder = targetOrderFor(priorConfig.orderMode);
        return {
          snapshot: { ...priorConfig, targetOrder },
          wire: {
            ...(priorConfig.mode === "EASY" ? {} : { mode: priorConfig.mode }),
            order_mode: priorConfig.orderMode,
            target_order: targetOrder,
            ...(timedRunConfig(priorConfig)
              ? {
                  duration_type: priorConfig.durationType,
                  duration_value: priorConfig.durationValue,
                }
              : {}),
          },
        };
      },
      () => resetTimerForPlayAgain(this),
      (engine) => startTimedRun(this, engine),
    );
  },
};

export function doublesTrainingPlay() {
  return {
    ...playScreenState<DoublesTrainingEngine, DoublesTrainingResultsSnapshot>(),
    ...playAgainStarterData(),
    ...boardPlayActions({
      gameTypeKey: GAME_TYPE_KEY,
      resume: resumeEngine,
      afterInit: (context: DoublesTrainingPlayContext) =>
        resumeTimedRun(context),
    }),
    ...botVisualBoardData(throwBotDart),
    ...playScreenActions(),
    ...timedPlayData(),
    ...timedRunActions(),
    ...doublesTrainingPlayMethods,
  };
}
