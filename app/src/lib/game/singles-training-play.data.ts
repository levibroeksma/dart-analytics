import {
  activeSeatStateOf,
  playScreenState,
  boardPlayActions,
  botVisualBoardData,
  playScreenActions,
  resetTimerForPlayAgain,
  timedPlayData,
  forActiveSeat,
  seatStateFor,
} from "@lib/game/play-screen.data";
import { botSeatState, botThrowObservation } from "@lib/game/play-bot-seat";
import { playAgainStarterData } from "@lib/game/play-again-starter";
import {
  resumeTimedRun,
  startTimedRun,
  timedRunActions,
} from "@lib/game/timed-run-play";
import { ringTapObservation } from "@lib/game/target-practice-play";
import { singlesTrainingResultsTitle } from "@lib/game/singles-training-results-title";
import {
  BULL_TARGET_NUMBER,
  boardTargetLabel,
  numbersPath,
  targetAt,
} from "@modules/game/board-progression.module";
import { accuracyDisplay } from "@lib/game/play-visit-stats";
import {
  playPreviewSegments,
  playUploadAndCompleteSession,
  runPlayAgain,
  resumeVersionedEngine,
} from "@lib/game/play-lifecycle";
import { targetOrderFor } from "@lib/game/target-order";
import { chooseTarget } from "@modules/dartbot/strategy/dictated.strategy.module";
import { joinSubtitle, orderModeLabel } from "@lib/game/play-subtitle";
import type {
  RulesetVersionKey,
  DartbotSeat,
  Seated,
  SinglesV4Snapshot,
} from "@lib/types";
import type {
  BoardTarget,
  DartFact,
  DartObservation,
  DartZoneKey,
  SinglesTrainingSeatState,
  SinglesTrainingState,
  TurnFact,
} from "@modules/types";
import type {
  BotPacing,
  SinglesConfigSnapshot,
  SinglesPreviewSegment,
  SinglesTimedResult,
  SinglesTrainingPlayContext,
  SinglesTrainingResultsSnapshot,
  SinglesTrainingSeatResult,
} from "./types";

// Value import, not `import type`: the class is the narrowing target below,
// and importing it also runs the module's side effect, which registers
// singlesTrainingEngineFactory so the registry can resolve this page's own
// RULESET_VERSION_KEY.
import {
  applySinglesTrainingDart,
  bestRunOf,
  foldSinglesTrainingState,
  initialSinglesTrainingState,
  isTimedSingles,
  SinglesTrainingEngine,
} from "@modules/game/singles-training.engine.module";

const GAME_TYPE_KEY = "SINGLES_TRAINING";
const RESUMABLE_RULESET_VERSIONS = new Set<RulesetVersionKey>([
  "SINGLES_V1",
  "SINGLES_V2",
  "SINGLES_V3",
  "SINGLES_V4",
  "SINGLES_V5",
]);

const EMPTY_SEGMENTS: readonly SinglesPreviewSegment[] = [
  { status: "empty" },
  { status: "empty" },
  { status: "empty" },
];

/** Mirrors the engine's own (unexported) ring classification — the module
 * boundary between this play data module and the engine module means it
 * cannot be imported directly; see the design spec's flagged duplication. */
const SINGLE_ZONE_KEYS: ReadonlySet<DartZoneKey> = new Set([
  "SINGLE",
  "INNER_SINGLE",
  "OUTER_SINGLE",
]);

type TargetHitCategory = "SINGLE" | "DOUBLE" | "TREBLE";

/**
 * Which ring `dart` hit on `target`, or `null` when it landed on a different
 * number, a bounce-out/outer-ring zone, or missed the board entirely — the
 * same "on target" rule `scoresOn` reads, but independent of
 * configured point values so a 0-point ring still counts as a hit.
 */
function targetHitCategory(
  target: BoardTarget,
  dart: DartFact,
): TargetHitCategory | null {
  if (target.kind === "BULL") {
    if (dart.hitTargetNumber !== BULL_TARGET_NUMBER) return null;
    if (dart.hitZoneKey === "OUTER_BULL") return "SINGLE";
    if (dart.hitZoneKey === "INNER_BULL") return "DOUBLE";
    return null;
  }
  if (dart.hitTargetNumber !== target.number) return null;
  if (SINGLE_ZONE_KEYS.has(dart.hitZoneKey)) return "SINGLE";
  if (dart.hitZoneKey === "DOUBLE") return "DOUBLE";
  if (dart.hitZoneKey === "TREBLE") return "TREBLE";
  return null;
}

/**
 * The target each of `turns` was thrown at. An untimed run visits every target
 * once, so a turn's own array index names it; a timed run starts over, after a
 * failed visit too, so its targets are read off a replay of the one seat.
 */
function visitTargets(
  turns: readonly TurnFact[],
  config: SinglesConfigSnapshot,
): BoardTarget[] {
  const path = numbersPath(config.targetOrder);
  const seated = config as Seated<SinglesConfigSnapshot>;
  if (!isTimedSingles(seated)) return turns.map((_, i) => targetAt(path, i));
  let seat = initialSinglesTrainingState(seated).seats[0];
  return turns.map((turn) => {
    const target = targetAt(path, seat.targetIndex);
    for (const dart of turn.darts)
      seat = applySinglesTrainingDart(seated, seat, dart);
    return target;
  });
}

/**
 * Per-ring on-target hit counts across `turns`, plus `misses` for every dart
 * that did not hit its own turn's target — a bounce-out, an outer-ring hit,
 * or a different number all count as a miss here, never toward a ring they
 * didn't actually complete. Each turn's target comes from `visitTargets`.
 */
function targetHitCounts(
  turns: readonly TurnFact[],
  config: SinglesConfigSnapshot,
): { singles: number; doubles: number; trebles: number; misses: number } {
  let singles = 0;
  let doubles = 0;
  let trebles = 0;
  let misses = 0;
  const targets = visitTargets(turns, config);
  turns.forEach((turn, index) => {
    const target = targets[index];
    for (const dart of turn.darts) {
      const category = targetHitCategory(target, dart);
      if (category === "SINGLE") singles += 1;
      else if (category === "DOUBLE") doubles += 1;
      else if (category === "TREBLE") trebles += 1;
      else misses += 1;
    }
  });
  return { singles, doubles, trebles, misses };
}

/** The turns of the run in progress: all of them when untimed, those since the last run ended when timed. */
function currentRunTurns(
  turns: readonly TurnFact[],
  config: SinglesConfigSnapshot,
): readonly TurnFact[] {
  const seated = config as Seated<SinglesConfigSnapshot>;
  if (!isTimedSingles(seated)) return turns;
  let seat = initialSinglesTrainingState(seated).seats[0];
  let start = 0;
  turns.forEach((turn, index) => {
    const ended = seat.runs?.ended;
    for (const dart of turn.darts)
      seat = applySinglesTrainingDart(seated, seat, dart);
    if (seat.runs?.ended !== ended) start = index + 1;
  });
  return turns.slice(start);
}

/** One `targetHitCounts` tally over the run in progress for display; "0" before config loads. */
function ringCountLabel(
  config: SinglesConfigSnapshot | null,
  turns: readonly TurnFact[],
  tally: keyof ReturnType<typeof targetHitCounts>,
): string {
  return config
    ? String(targetHitCounts(currentRunTurns(turns, config), config)[tally])
    : "0";
}

/** Mirrors the engine's own (unexported) `scoringModeOf` — same
 * module-boundary duplication as `SINGLE_ZONE_KEYS` above. */
function scoringModeOf(
  config: SinglesConfigSnapshot,
): SinglesV4Snapshot["scoringMode"] {
  return "scoringMode" in config ? config.scoringMode : "STANDARD";
}

/** Mirrors the engine's own (unexported) `accuracyPointsFor`. */
function accuracyPointsFor(target: BoardTarget, dart: DartFact): number {
  if (target.kind === "BULL") {
    if (dart.hitTargetNumber !== BULL_TARGET_NUMBER) return 0;
    return dart.hitZoneKey === "OUTER_BULL" || dart.hitZoneKey === "INNER_BULL"
      ? 1
      : 0;
  }
  if (dart.hitTargetNumber !== target.number) return 0;
  return dart.hitZoneKey === "OUTER_SINGLE" ? 1 : 0;
}

/** Mirrors the engine's own (unexported) `standardPointsFor`. */
function standardPointsFor(
  target: BoardTarget,
  config: SinglesConfigSnapshot,
  dart: DartFact,
): number {
  if (target.kind === "BULL") {
    if (dart.hitTargetNumber !== BULL_TARGET_NUMBER) return 0;
    if (dart.hitZoneKey === "OUTER_BULL") return config.pointsSingle;
    if (dart.hitZoneKey === "INNER_BULL") return config.pointsDouble;
    return 0;
  }
  if (dart.hitTargetNumber !== target.number) return 0;
  if (SINGLE_ZONE_KEYS.has(dart.hitZoneKey)) return config.pointsSingle;
  if (dart.hitZoneKey === "DOUBLE") return config.pointsDouble;
  if (dart.hitZoneKey === "TREBLE") return config.pointsTreble;
  return 0;
}

/** Whether `dart` scores a training point. Under `ONE_EIGHTY` every ring of the target does. */
function scoresOn(
  target: BoardTarget,
  config: SinglesConfigSnapshot,
  dart: DartFact,
): boolean {
  const scoringMode = scoringModeOf(config);
  if (scoringMode === "ONE_EIGHTY")
    return targetHitCategory(target, dart) !== null;
  return scoringMode === "ACCURACY"
    ? accuracyPointsFor(target, dart) > 0
    : standardPointsFor(target, config, dart) > 0;
}

/** The target of the last visit thrown: its seat's own round, or the replayed run's target when timed. */
function lastVisitTarget(
  turns: readonly TurnFact[],
  config: SinglesConfigSnapshot,
): BoardTarget {
  const seatRef = turns.at(-1)?.participantRef;
  const seatTurns = turns.filter((turn) => turn.participantRef === seatRef);
  return (
    visitTargets(seatTurns, config).at(-1) ??
    targetAt(numbersPath(config.targetOrder), 0)
  );
}

/**
 * Every turn maps 1:1 to the target at its own array index within the
 * throwing seat's own round (the engine only ever opens a new turn once
 * the previous one holds 3 darts), so the last turn's target is always
 * `targetAt(numbersPath(), seatRoundIndex)` — a count of `turns` filtered
 * to the last turn's own `participantRef`, not the combined `turns.length`
 * across both seats in a 1v1 session. No separate per-dart target
 * bookkeeping is needed.
 */
function previewSegmentsFor(
  turns: readonly TurnFact[],
  config: SinglesConfigSnapshot | null,
  hiddenTurnKey: string | null,
): SinglesPreviewSegment[] {
  if (!config) return [...EMPTY_SEGMENTS];
  const target = lastVisitTarget(turns, config);
  return playPreviewSegments(turns, hiddenTurnKey, (dart) => {
    return scoresOn(target, config, dart) ? "hit" : "miss";
  });
}

/**
 * A seat's own outcome label for the results screen. `LOST` covers both a
 * solo failed mandatory hit and the failing seat itself in 1v1; `WON` is
 * the surviving seat when elimination (not score-compare) decided the
 * match. Both are new terminal outcomes alongside the existing
 * score-compare-only `COMPLETE`/`TIE`.
 */
function statusFor(
  finalState: SinglesTrainingState,
  seat: SinglesTrainingSeatState,
): "COMPLETE" | "TIE" | "WON" | "LOST" {
  if (seat.status === "LOST") return "LOST";
  if (finalState.seats.some((candidate) => candidate.status === "LOST"))
    return "WON";
  return finalState.status === "TIE" ? "TIE" : "COMPLETE";
}

/** A timed seat's runs and where time stopped it; null when untimed. */
function timedResult(
  seat: SinglesTrainingSeatState,
  config: SinglesConfigSnapshot | null,
): SinglesTimedResult | null {
  if (!seat.runs || !config) return null;
  return {
    runsCompleted: seat.runs.completed,
    bestRun: bestRunOf(seat),
    runNumber: seat.runs.ended + 1,
    targetAtEnd: boardTargetLabel(
      targetAt(numbersPath(config.targetOrder), seat.targetIndex),
    ),
  };
}

function statsFor(
  seat: SinglesTrainingSeatState,
  finalState: SinglesTrainingState,
  turns: readonly TurnFact[],
  config: SinglesConfigSnapshot | null,
): SinglesTrainingSeatResult {
  const seatTurns = turns.filter(
    (turn) => turn.participantRef === seat.participantRef,
  );
  const { singles, doubles, trebles, misses } = config
    ? targetHitCounts(seatTurns, config)
    : { singles: 0, doubles: 0, trebles: 0, misses: 0 };
  const hits = singles + doubles + trebles;
  const darts = hits + misses;
  return {
    participantRef: seat.participantRef,
    sideKey: seat.sideKey,
    points: seat.totalPoints,
    misses,
    singles,
    doubles,
    trebles,
    accuracy: accuracyDisplay(hits, darts),
    timed: timedResult(seat, config),
    status: statusFor(finalState, seat),
  };
}

/**
 * Rebuilds the engine for the persisted session, replaying the store's fact
 * log so a reload restores the game exactly. Accepts either ruleset version
 * — both build the same `SinglesTrainingEngine` class (Pattern 18) — since
 * `/games/singles-training/play` is shared between them.
 */
function resumeEngine(
  game: SinglesTrainingPlayContext["$store"]["game"],
): SinglesTrainingEngine | null {
  return resumeVersionedEngine(
    game,
    RESUMABLE_RULESET_VERSIONS,
    (engine): engine is SinglesTrainingEngine =>
      engine instanceof SinglesTrainingEngine,
  );
}

/**
 * The real per-dart thrower: reads the target off the bot's own seat state,
 * then `botThrowObservation` runs the shipped pipeline (skill curve, seeded
 * RNG, dictated strategy, throw engine). `dartIndex` is
 * re-derived from the fact log on every call — never held on this closure —
 * so an undone bot visit re-throws identically from the same seed
 * (`08-DartBot.md` §Determinism and Replay).
 */
function throwBotDart(
  context: SinglesTrainingPlayContext,
  botSeat: DartbotSeat,
): { observation: DartObservation; pacing: BotPacing } {
  const seatState = botSeatState(context.state(), botSeat);
  const config = context.$store.game.configSnapshot!;
  const target = targetAt(
    numbersPath(config.targetOrder),
    seatState.targetIndex,
  );
  return botThrowObservation(
    botSeat,
    context.$store.game.turns,
    chooseTarget({ target }),
  );
}

/** `singlesTrainingPlay`'s methods; each reads its instance through `this`. */
const singlesTrainingPlayMethods = {
  state(this: SinglesTrainingPlayContext): SinglesTrainingState | null {
    const config = this.$store.game.configSnapshot;
    if (!config) return null;
    return foldSinglesTrainingState(
      { stages: this.$store.game.stages, turns: this.$store.game.turns },
      config,
      this.$store.game.timerExpired ?? false,
    );
  },

  /** Play-header subtitle: the run being played when timed (`RUN 2`), then the target order in setup wording, `RANDOM ORDER` for Random; blank before config loads. */
  subtitle(this: SinglesTrainingPlayContext): string {
    const config = this.$store.game.configSnapshot;
    if (!config) return "";
    const label = orderModeLabel(config.orderMode);
    const runs = this.state()?.seats[0].runs;
    return joinSubtitle([
      runs ? `RUN ${runs.ended + 1}` : "",
      config.orderMode === "RANDOM" ? `${label} ORDER` : label,
    ]);
  },

  /** The best run of a timed seat so far, the one in progress included; blank when untimed. */
  bestRun(this: SinglesTrainingPlayContext): string {
    const seat = this.state()?.seats[0];
    return seat?.runs ? String(bestRunOf(seat)) : "";
  },

  currentTargetLabelFor(
    this: SinglesTrainingPlayContext,
    seatRef: string,
  ): string {
    const config = this.$store.game.configSnapshot;
    const seat = seatStateFor(this.state(), seatRef);
    if (!config || !seat) return "";
    return boardTargetLabel(
      targetAt(numbersPath(config.targetOrder), seat.targetIndex),
    );
  },

  currentTargetLabel(this: SinglesTrainingPlayContext): string {
    return forActiveSeat(this, (ref) => this.currentTargetLabelFor(ref), "");
  },

  currentPointsFor(this: SinglesTrainingPlayContext, seatRef: string): string {
    const seat = seatStateFor(this.state(), seatRef);
    return seat ? String(seat.totalPoints) : "";
  },

  currentPoints(this: SinglesTrainingPlayContext): string {
    return forActiveSeat(this, (ref) => this.currentPointsFor(ref), "");
  },

  isBullVisit(this: SinglesTrainingPlayContext): boolean {
    const config = this.$store.game.configSnapshot;
    const seat = activeSeatStateOf(this.state());
    if (!config || !seat) return false;
    return (
      targetAt(numbersPath(config.targetOrder), seat.targetIndex).kind ===
      "BULL"
    );
  },

  previewSegments(this: SinglesTrainingPlayContext): SinglesPreviewSegment[] {
    if (!this.engine) return [...EMPTY_SEGMENTS];
    return previewSegmentsFor(
      this.$store.game.turns,
      this.$store.game.configSnapshot,
      this.hiddenTurnKey,
    );
  },

  missCountFor(this: SinglesTrainingPlayContext, seatRef: string): string {
    return ringCountLabel(
      this.$store.game.configSnapshot,
      this.$store.game.turns.filter((t) => t.participantRef === seatRef),
      "misses",
    );
  },
  missCount(this: SinglesTrainingPlayContext): string {
    return ringCountLabel(
      this.$store.game.configSnapshot,
      this.$store.game.turns,
      "misses",
    );
  },

  singleCountFor(this: SinglesTrainingPlayContext, seatRef: string): string {
    return ringCountLabel(
      this.$store.game.configSnapshot,
      this.$store.game.turns.filter((t) => t.participantRef === seatRef),
      "singles",
    );
  },
  singleCount(this: SinglesTrainingPlayContext): string {
    return ringCountLabel(
      this.$store.game.configSnapshot,
      this.$store.game.turns,
      "singles",
    );
  },

  doubleCountFor(this: SinglesTrainingPlayContext, seatRef: string): string {
    return ringCountLabel(
      this.$store.game.configSnapshot,
      this.$store.game.turns.filter((t) => t.participantRef === seatRef),
      "doubles",
    );
  },
  doubleCount(this: SinglesTrainingPlayContext): string {
    return ringCountLabel(
      this.$store.game.configSnapshot,
      this.$store.game.turns,
      "doubles",
    );
  },

  trebleCountFor(this: SinglesTrainingPlayContext, seatRef: string): string {
    return ringCountLabel(
      this.$store.game.configSnapshot,
      this.$store.game.turns.filter((t) => t.participantRef === seatRef),
      "trebles",
    );
  },
  trebleCount(this: SinglesTrainingPlayContext): string {
    return ringCountLabel(
      this.$store.game.configSnapshot,
      this.$store.game.turns,
      "trebles",
    );
  },

  async recordTap(
    this: SinglesTrainingPlayContext,
    ring: "SINGLE" | "DOUBLE" | "TREBLE" | "MISS",
  ) {
    const config = this.$store.game.configSnapshot;
    const seat = activeSeatStateOf(this.state());
    if (!this.engine || !config || !seat || this.finished) return;
    const target = targetAt(numbersPath(config.targetOrder), seat.targetIndex);
    const observation = ringTapObservation(target, ring);
    if (observation) await this.commitDart(observation);
  },

  uploadAndCompleteSession(this: SinglesTrainingPlayContext): Promise<void> {
    const config = this.$store.game.configSnapshot;
    return playUploadAndCompleteSession(this, (finalState) => ({
      winningSideKey: finalState.winningSideKey,
      seats: finalState.seats.map((seat) =>
        statsFor(seat, finalState, this.$store.game.turns, config),
      ),
    }));
  },

  resultsTitle(this: SinglesTrainingPlayContext): string {
    return singlesTrainingResultsTitle(
      this.$store.game.seats,
      this.resultsSnapshot,
    );
  },

  playAgain(this: SinglesTrainingPlayContext) {
    const rulesetVersionKey = this.$store.game.rulesetVersionKey;
    if (
      !rulesetVersionKey ||
      !RESUMABLE_RULESET_VERSIONS.has(rulesetVersionKey)
    )
      return;
    return runPlayAgain(
      this,
      GAME_TYPE_KEY,
      rulesetVersionKey,
      (engine) => (engine instanceof SinglesTrainingEngine ? engine : null),
      (priorConfig) => {
        const targetSet =
          "targetSet" in priorConfig ? priorConfig.targetSet : undefined;
        const targetOrder = targetOrderFor(priorConfig.orderMode, targetSet);
        return {
          snapshot: { ...priorConfig, targetOrder },
          wire: {
            order_mode: priorConfig.orderMode,
            target_order: targetOrder,
            difficulty: priorConfig.difficulty,
            ...(targetSet ? { target_set: targetSet } : {}),
            ...("scoringMode" in priorConfig
              ? { scoring_mode: priorConfig.scoringMode }
              : {}),
            ...("durationType" in priorConfig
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

export function singlesTrainingPlay() {
  return {
    ...playScreenState<SinglesTrainingEngine, SinglesTrainingResultsSnapshot>(),
    ...playAgainStarterData(),
    ...boardPlayActions({
      gameTypeKey: GAME_TYPE_KEY,
      resume: resumeEngine,
      afterInit: (context: SinglesTrainingPlayContext) =>
        resumeTimedRun(context),
    }),
    ...botVisualBoardData(throwBotDart),
    ...playScreenActions(),
    ...timedPlayData(),
    ...timedRunActions(),
    ...singlesTrainingPlayMethods,
  };
}
