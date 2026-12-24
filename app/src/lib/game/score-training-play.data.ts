import {
  boundBoardInput,
  playRunGatedBotVisit,
  playTimedInit,
  resetTimerStoreFields,
  timedScoreScreenData,
} from "@lib/game/play-screen.data";
import { scoreTrainingVariantLabel } from "@lib/game/score-training-options.data";
import { variantModePair } from "@lib/game/rulesets/score-training-variants";
import { matchWinnerName } from "@lib/game/match-result-text";
import {
  armHiddenTimer,
  playUploadAndCompleteSession,
  resumeVersionedEngine,
  variantsPlayAgain,
  runPlayAgain,
  isInputBlocked,
  releaseHeldDart,
  undoBotAwareVisit,
  playBotQuickScoreVisit,
} from "@lib/game/play-lifecycle";
import { chooseTarget } from "@modules/dartbot/strategy/scoring.strategy.module";
import {
  dartsThrownCount,
  firstNineAverageDisplay,
  highestVisitScore,
  perVisitAverageDisplay,
  previousScoreDisplay,
  visitScoreBandCounts,
} from "@lib/game/play-visit-stats";
import {
  activeBotTurn,
  botDartObservationAt,
  botThrowObservation,
} from "@lib/game/play-bot-seat";
import { formatRemaining, restartCountdown } from "@lib/game/play-countdown";
import type {
  AnyScoreTrainingSnapshot,
  DartbotSeat,
  RulesetVersionKey,
  ScoreTrainingV2Snapshot,
  ScoreTrainingVariant,
  Seated,
} from "@lib/types";
import type {
  DartObservation,
  ScoreTrainingSeatState,
  ScoreTrainingState,
  ThrowIntent,
  TurnFact,
} from "@modules/types";
import type {
  BotPacing,
  PlayAgainOverrides,
  ScoreTrainingPlayContext,
  ScoreTrainingResultsSnapshot,
  ScoreTrainingSeatResult,
  BotFlight,
} from "./types";

// Value import, not `import type`: the class is the narrowing target below,
// and importing it also runs the module's side effect, which registers
// the Score Training factories so the registry can resolve this page's own
// session's ruleset version. `scoreTrainingEngineFactory` is imported directly
// (not via the type-erased registry), keeping its concrete
// `ScoreTrainingState` typing.
import {
  ScoreTrainingEngine,
  foldScoreTrainingState,
  scoreTrainingEngineFactory,
  scoreTrainingV2EngineFactory,
} from "@modules/game/score-training.engine.module";
import {
  scoreTrainingPointTurns,
  scoreTrainingSeatPoints,
} from "@modules/game/score-training-rules.module";

const GAME_TYPE_KEY = "SCORE_TRAINING";
const RESUMABLE_KEYS = new Set<RulesetVersionKey>([
  "SCORE_TRAINING_V1",
  "SCORE_TRAINING_V2",
]);

const DARTS_PER_VISIT = 3;

/** The session's scoring variant; a V1 session plays Standard. */
function variantOf(context: ScoreTrainingPlayContext): ScoreTrainingVariant {
  return context.$store.game.configSnapshot?.variant ?? "STANDARD";
}

function isV2(context: ScoreTrainingPlayContext): boolean {
  return context.$store.game.rulesetVersionKey === "SCORE_TRAINING_V2";
}

/** One seat's turns with their totals in the variant's game points. */
function pointTurnsFor(
  context: ScoreTrainingPlayContext,
  seatRef: string,
): TurnFact[] {
  return scoreTrainingPointTurns(
    context.$store.game.turns.filter((turn) => turn.participantRef === seatRef),
    variantOf(context),
  );
}

/** Every turn of a solo session with its total in the variant's game points. */
function soloPointTurns(context: ScoreTrainingPlayContext): TurnFact[] {
  return scoreTrainingPointTurns(context.$store.game.turns, variantOf(context));
}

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

/** The pass/fail line of a solo session with a target score; null without one. */
function targetTitle(context: ScoreTrainingPlayContext): string | null {
  const target = context.$store.game.configSnapshot?.targetScore;
  const total = context.resultsSnapshot?.seats[0]?.total;
  if (!target || total === undefined) return null;
  return total >= target
    ? `Target reached — ${total} of ${target}!`
    : `Target missed — ${total} of ${target}`;
}

/** The tie or winner line of a two-seat match; null for a solo session. */
function matchTitle(
  context: ScoreTrainingPlayContext,
  variant: ScoreTrainingVariant,
): string | null {
  const results = context.resultsSnapshot;
  const streak = variant === "STREAK";
  if (results?.status === "TIE")
    return `Tie — same ${streak ? "best streak" : "total"}!`;
  const winner = matchWinnerName(
    context.$store.game.seats,
    results?.winningSideKey ?? null,
  );
  return winner
    ? `${winner} wins — ${streak ? "best streak" : "highest total"}!`
    : null;
}

function summaryTitle(variant: ScoreTrainingVariant): string {
  return variant === "STANDARD"
    ? "Game Summary"
    : `${scoreTrainingVariantLabel(variant)} summary`;
}

const v2PlayAgain =
  variantsPlayAgain<ScoreTrainingV2Snapshot>("SCORE_TRAINING_V2");

/** The next session's settings: V1 resends its duration, V2 every option and the board its variant needs. */
function playAgainOverrides(
  key: RulesetVersionKey,
  config: Seated<AnyScoreTrainingSnapshot>,
): PlayAgainOverrides<AnyScoreTrainingSnapshot> {
  if (key !== "SCORE_TRAINING_V2") {
    return {
      snapshot: config,
      wire: { duration_value: config.durationValue },
    };
  }
  const { variant = "STANDARD", targetScore = null } = config;
  return {
    ...v2PlayAgain({ ...config, variant, targetScore }),
    modePair: variantModePair(variant),
  };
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
 * One seat's own results stats, replayed from its own completed visits in
 * `turns`. The total, averages and highest visit are in the variant's game
 * points (a Streak total is the best streak); the score bands count board
 * totals.
 */
function statsFor(
  seat: ScoreTrainingSeatState,
  turns: readonly TurnFact[],
  variant: ScoreTrainingVariant,
): ScoreTrainingSeatResult {
  const seatTurns = turns.filter(
    (turn) => turn.participantRef === seat.participantRef,
  );
  const pointTurns = scoreTrainingPointTurns(seatTurns, variant);
  const closed = seatTurns.filter((turn) => turn.completedAt !== null);
  return {
    participantRef: seat.participantRef,
    sideKey: seat.sideKey,
    total: scoreTrainingSeatPoints(closed, variant).result,
    threeDartAverage: perVisitAverageDisplay(pointTurns),
    firstNineAverage: firstNineAverageDisplay(pointTurns),
    highestScore: highestVisitScore(pointTurns),
    ...visitScoreBandCounts(seatTurns),
  };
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

/** `scoreTrainingPlay`'s methods, group 1 of 2; each reads its instance through `this`. */
const scoreTrainingPlayMethods1 = {
  state(this: ScoreTrainingPlayContext): ScoreTrainingState | null {
    const config = this.$store.game.configSnapshot;
    if (!config) return null;
    return foldScoreTrainingState(
      { stages: this.$store.game.stages, turns: this.$store.game.turns },
      config,
      this.$store.game.timerExpired ?? false,
    );
  },

  totalScoreFor(this: ScoreTrainingPlayContext, seatRef: string): number {
    const seat = this.state()?.seats.find(
      (candidate) => candidate.participantRef === seatRef,
    );
    return seat?.totalScore ?? 0;
  },

  /** The first seat's total, for the solo screen. */
  totalScore(this: ScoreTrainingPlayContext): number {
    return this.state()?.seats[0]?.totalScore ?? 0;
  },

  /**
   * Play-header subtitle: `ROUND 3 OF 10`, or `ROUND 3` under MINUTES, with a
   * variant's name before it and a target score after it; blank before config
   * loads.
   */
  subtitle(this: ScoreTrainingPlayContext): string {
    const config = this.$store.game.configSnapshot;
    const state = this.state();
    const seat = state?.seats.find(
      (candidate) => candidate.participantRef === state.activeParticipantRef,
    );
    if (!config || !seat) return "";
    const round = seat.turnCount + 1;
    const variant = variantOf(this);
    const rounds =
      config.durationType === "MINUTES"
        ? `ROUND ${round}`
        : `ROUND ${Math.min(round, config.durationValue)} OF ${config.durationValue}`;
    return [
      variant === "STANDARD"
        ? null
        : scoreTrainingVariantLabel(variant).toUpperCase(),
      rounds,
      config.targetScore ? `TARGET ${config.targetScore}` : null,
    ]
      .filter((part) => part !== null)
      .join(" · ");
  },

  threeDartAverageFor(this: ScoreTrainingPlayContext, seatRef: string): string {
    return perVisitAverageDisplay(pointTurnsFor(this, seatRef));
  },

  dartsThrownThisLegFor(
    this: ScoreTrainingPlayContext,
    seatRef: string,
  ): number {
    const maxDartsPerTurn =
      this.$store.game.configSnapshot?.maxDartsPerTurn ?? 3;
    return dartsThrownCount(
      this.$store.game.turns.filter((turn) => turn.participantRef === seatRef),
      maxDartsPerTurn,
    );
  },

  previousScoreThisLegFor(
    this: ScoreTrainingPlayContext,
    seatRef: string,
  ): string {
    return previousScoreDisplay(pointTurnsFor(this, seatRef));
  },

  remainingLabel(this: ScoreTrainingPlayContext): string {
    return formatRemaining(this.$store.game.timerRemainingMs);
  },

  threeDartAverage(this: ScoreTrainingPlayContext): string {
    return perVisitAverageDisplay(soloPointTurns(this));
  },

  dartsThrownThisLeg(this: ScoreTrainingPlayContext): number {
    const maxDartsPerTurn =
      this.$store.game.configSnapshot?.maxDartsPerTurn ?? 3;
    return dartsThrownCount(this.$store.game.turns, maxDartsPerTurn);
  },

  previousScoreThisLeg(this: ScoreTrainingPlayContext): string {
    return previousScoreDisplay(soloPointTurns(this));
  },
};

/** `scoreTrainingPlay`'s methods, group 2 of 2; each reads its instance through `this`. */
const scoreTrainingPlayMethods2 = {
  /**
   * The engine is the sole authority on both the score range and completion,
   * including MINUTES-mode timer expiry, which reaches it through
   * `expireTimer()` when the countdown fires rather than through a write to
   * a returned state object. `wouldComplete` gates the finish confirm without
   * mutating the fact log, so a finishing visit is recorded exactly once — by
   * `confirmFinish`, after the player agrees. A score the engine would reject
   * never reports as completing, so it falls through to `record` and surfaces
   * its error.
   */
  async submitVisit(this: ScoreTrainingPlayContext) {
    this.timer?.unlockAudio();
    if (
      !this.engine ||
      this.finished ||
      this.showFinishConfirm ||
      this.$store.game.timerPaused
    )
      return;
    this.loading = true;

    const score = Number(this.scoreInput.value);

    if (this.engine.wouldComplete(score)) {
      this.error = "";
      this.pendingFinishScore = score;
      this.scoreInput.clear();
      this.showFinishConfirm = true;
      this.loading = false;
      return;
    }

    try {
      this.engine.record(score);
    } catch (err: unknown) {
      this.error = (err as Error).message;
      this.loading = false;
      return;
    }

    this.error = "";
    this.scoreInput.clear();
    this.$store.game.recordFacts(this.engine.facts());
    this.loading = false;
    await this.maybeRunBotVisit();
  },

  /**
   * The board's per-dart counterpart to `submitVisit`: every dart the player
   * throws, including an unseen one, arrives here from `boardInputData`'s
   * `onCommit`.
   *
   * A dart that would close the session's last visit is recorded, so the
   * board, the totals and the confirm's context row include it, and then
   * held at the same finish confirm a keypad total is: `confirmFinish`
   * uploads the fact log and PATCHes the session COMPLETED, which is
   * irreversible, and `cancelFinish` undoes the dart. Every other dart
   * records and moves on — Score Training has no double-out and no bust,
   * so there is nothing else to ask about.
   *
   * Completion is deliberately never inferred after recording, the way
   * 501's `commitDart` infers it from `isComplete()`. A Score Training
   * engine can already be complete before any input at all — MINUTES mode,
   * once the countdown has fired — so a post-record `isComplete()` check
   * would upload and finish on the first dart of a fresh visit, mid-visit.
   * Only `wouldComplete`, which requires an open visit already holding two
   * darts, may end the session, matching what `submitVisit` already does for
   * the keypad.
   */
  async recordDart(
    this: ScoreTrainingPlayContext,
    observation: DartObservation,
  ) {
    this.timer?.unlockAudio();
    if (
      !this.engine ||
      this.finished ||
      this.showFinishConfirm ||
      this.$store.game.timerPaused
    )
      return;

    const completes = this.engine.wouldComplete(observation);
    this.engine.record(observation);
    this.error = "";
    this.$store.game.recordFacts(this.engine.facts());
    if (completes) {
      this.pendingDartObservation = observation;
      this.showFinishConfirm = true;
      return;
    }
    armHiddenTimer(this, this.$store.game.turns);
    await this.maybeRunBotVisit();
  },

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

  /**
   * Finishes and uploads once the player confirms. The board's dart was
   * already recorded by `recordDart`; the keypad's deferred total
   * (`submitVisit`'s gate) is recorded here first.
   */
  async confirmFinish(this: ScoreTrainingPlayContext) {
    if (!this.engine || this.finished || !this.showFinishConfirm) return;

    const dartRecorded = this.pendingDartObservation !== null;
    const total = this.pendingFinishScore;
    if (!dartRecorded && total === null) return;

    this.pendingDartObservation = null;
    this.pendingFinishScore = null;
    this.showFinishConfirm = false;

    if (!dartRecorded && total !== null) {
      this.engine.record(total);
      this.$store.game.recordFacts(this.engine.facts());
    }

    this.finished = true;
    this.completionStatus = "pending";
    await this.uploadAndCompleteSession();
  },

  /**
   * Cancel on the finish confirm. A deferred keypad total returns to the
   * keypad so a mistyped entry is not lost; the recorded dart is undone —
   * the player simply throws again.
   */
  cancelFinish(this: ScoreTrainingPlayContext) {
    if (!this.showFinishConfirm) return;

    if (this.pendingDartObservation !== null) {
      releaseHeldDart(this);
      this.showFinishConfirm = false;
      return;
    }

    if (this.pendingFinishScore == null) return;
    this.scoreInput.setValue(String(this.pendingFinishScore));
    this.pendingFinishScore = null;
    this.showFinishConfirm = false;
  },

  undoVisit(this: ScoreTrainingPlayContext) {
    if (isInputBlocked(this, this.showFinishConfirm)) return;
    undoBotAwareVisit(this);
  },

  /**
   * Uploads the fact log, then marks the session COMPLETED. On this path
   * only, SESSION_ALREADY_COMPLETED counts as success — it covers "PATCH
   * reached the server, the client never saw the response". Stats are copied
   * into `resultsSnapshot` before any store mutation, so the results modal
   * never depends on `$store.game.turns` surviving a later reset.
   */
  async uploadAndCompleteSession(
    this: ScoreTrainingPlayContext,
  ): Promise<void> {
    return playUploadAndCompleteSession(
      this,
      (finalState) => ({
        status: finalState.status === "TIE" ? "TIE" : "COMPLETE",
        winningSideKey: finalState.winningSideKey,
        seats: finalState.seats.map((seat) =>
          statsFor(seat, this.$store.game.turns, variantOf(this)),
        ),
      }),
      () => this.state(),
    );
  },

  resultsTitle(this: ScoreTrainingPlayContext): string {
    const variant = variantOf(this);
    return (
      matchTitle(this, variant) ?? targetTitle(this) ?? summaryTitle(variant)
    );
  },

  /**
   * Replays the same configuration template the first session used,
   * under the session's own ruleset version and options. Delegates to
   * `play-lifecycle.ts`'s shared `runPlayAgain`.
   */
  async playAgain(this: ScoreTrainingPlayContext) {
    const key = isV2(this) ? "SCORE_TRAINING_V2" : "SCORE_TRAINING_V1";
    await runPlayAgain(
      this,
      GAME_TYPE_KEY,
      key,
      (engine) => (engine instanceof ScoreTrainingEngine ? engine : null),
      (config) => playAgainOverrides(key, config),
      () => {
        resetTimerStoreFields(this);
        this.pendingFinishScore = null;
        this.pendingDartObservation = null;
        this.showFinishConfirm = false;
        this.scoreInput.clear();
      },
      (engine) =>
        restartCountdown(this, this.$store.game.configSnapshot, engine),
    );
  },
};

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
    ...scoreTrainingPlayMethods1,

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
    ...scoreTrainingPlayMethods2,
  };
}
