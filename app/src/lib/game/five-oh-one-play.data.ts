import { activeBotTurn } from "@lib/game/play-bot-seat";
import { playAgainStarterData } from "@lib/game/play-again-starter";
import { ScoreInputBuffer } from "@modules/game/score-input.module";
import { checkoutDartOptions } from "@modules/game/checkout-darts.module";
import { getEngineFactory } from "@modules/game/engine.registry";
import { foldFiveOhOneState } from "@modules/game/five-oh-one.engine.module";
import { checkoutPathFor } from "@modules/game/checkout-path.module";
import { isSpeedFiveOhOne } from "@modules/game/match-format.module";
import {
  canFinishVisit,
  x01RulesOf,
  x01Route,
} from "@modules/game/x01-rules.module";
import {
  boundBoardInput,
  confirmCheckout,
  openCheckoutConfirm,
  playScreenActions,
  playScreenState,
  playTimedInit,
  playX01BotVisit,
  resetTimerStoreFields,
  recordCheckoutVisit,
  restoreCheckoutScore,
  seatStateFor,
  timedPlayData,
} from "@lib/game/play-screen.data";
import {
  fiveOhOneSubtitle,
  legBarCount,
  setLegScoresText,
  setScoreText,
} from "@lib/game/five-oh-one-match";
import {
  holdFinishingDart,
  playCommitDart,
  playUploadAndCompleteSession,
  releaseHeldDart,
  runPlayAgain,
  undoBotAwareVisit,
} from "@lib/game/play-lifecycle";
import {
  checkoutPercentageDisplay,
  dartsLeftForSeat,
  dartsThrownCount,
  previousScoreDisplay,
  threeDartAverageDisplay,
  visitScoreBandCounts,
} from "@lib/game/play-visit-stats";
import { classifyDoubleAttempts } from "@modules/game/double-attempt.module";
import { fiveOhOneCheckoutVisits } from "@modules/game/checkout-visits.module";
import { matchWinnerName } from "@lib/game/match-result-text";
import { formatRemaining, restartCountdown } from "@lib/game/play-countdown";
import type {
  FiveOhOneAnySnapshot,
  RulesetVersionKey,
  SeatFact,
} from "@lib/types";
import type {
  LegResult,
  X01Rules,
  CheckoutDartOptions,
  DartCount,
  DartObservation,
  FiveOhOneState,
  TurnFact,
} from "@modules/types";
import type {
  CountdownConfig,
  FiveOhOnePlayContext,
  FiveOhOneSeatResult,
  FiveOhOneResultsSnapshot,
  BotFlight,
} from "./types";

// Value import, not `import type`: the class is the narrowing target below,
// and importing it also runs the module's side effect, which registers
// fiveOhOneEngineFactory so the registry can resolve this page's own
// RULESET_VERSION_KEYS. `fiveOhOneEngineFactory` is imported directly (not via
// the type-erased registry), keeping its concrete `FiveOhOneState` typing.
import {
  FiveOhOneEngine,
  closedFinishMinimum,
  fiveOhOneEngineFactory,
  legResultsOf,
} from "@modules/game/five-oh-one.engine.module";

const GAME_TYPE_KEY = "501";
const RULESET_VERSION_KEYS: readonly RulesetVersionKey[] = [
  "501_V1",
  "501_V2",
  "501_V3",
];

/** What opens a leg, per in rule, as the closed seat's hint names it. */
const OPENING_HINTS = {
  STRAIGHT_IN: "",
  DOUBLE_IN: "Not open · hit a double",
  MASTER_IN: "Not open · hit a double or triple",
} as const;

/** The config's clock, in the shape `play-countdown.ts` reads; only Speed 501 has one. */
function countdownConfigOf(config: FiveOhOneAnySnapshot): CountdownConfig {
  return "durationType" in config
    ? {
        durationType: config.durationType,
        durationValue: config.durationValue,
      }
    : { durationType: "MATCH", durationValue: null };
}

/**
 * Rebuilds the engine for the persisted session, replaying the store's fact
 * log so a reload restores the game exactly. Only this page's own ruleset is
 * ever resolved — mirrors `score-training-play.data.ts`'s `resumeEngine`.
 */
function resumeEngine(
  game: FiveOhOnePlayContext["$store"]["game"],
): FiveOhOneEngine | null {
  const { configSnapshot, rulesetVersionKey } = game;
  if (!configSnapshot || !rulesetVersionKey) return null;
  if (!RULESET_VERSION_KEYS.includes(rulesetVersionKey)) return null;
  const factory = getEngineFactory(rulesetVersionKey);
  if (!factory) return null;
  const engine = factory.create(configSnapshot, {
    stages: game.stages,
    turns: game.turns,
  });
  return engine instanceof FiveOhOneEngine ? engine : null;
}

/**
 * The play-again override: the V1 leg target, the V2 match format, or the V3
 * match format with its in rule, out rule and clock. Seats never ride the wire.
 */
function playAgainWire(config: FiveOhOneAnySnapshot): Record<string, unknown> {
  if ("legsToWin" in config) {
    return {
      starting_score: config.startingScore,
      legs_to_win: config.legsToWin,
    };
  }
  const format = {
    starting_score: config.startingScore,
    legs: config.legs,
    sets: config.sets,
    win_by_two: config.winByTwo,
  };
  if (!("durationType" in config)) return format;
  return {
    ...format,
    check_in: config.checkIn,
    check_out: config.checkOut,
    duration_type: config.durationType,
    duration_value: config.durationValue,
  };
}

/**
 * What a keypad total does: `CONFIRM` asks about the last dart, `FINISH` is a
 * straight-out checkout, `RECORD` is any other visit. A zeroing total no legal
 * finish can make is a `RECORD`: the engine busts it, or refuses it under
 * straight out.
 */
function keypadStepOf(
  config: FiveOhOneAnySnapshot,
  remaining: number,
  score: number,
  closed: boolean,
): "CONFIRM" | "FINISH" | "RECORD" {
  if (remaining !== score || score > config.maxVisitScore) return "RECORD";
  if (!("durationType" in config)) {
    return checkoutPathFor(remaining) === null ? "RECORD" : "CONFIRM";
  }
  const { inRule, outRule } = x01RulesOf(config);
  const finishable = canFinishVisit(
    remaining,
    closed ? inRule : "STRAIGHT_IN",
    outRule,
    config.maxDartsPerTurn,
  );
  if (!finishable) return "RECORD";
  return outRule === "STRAIGHT_OUT" ? "FINISH" : "CONFIRM";
}

/** Whether the page takes a visit now: an engine, no open dialog, no pause, not finished. */
function acceptsInput(
  screen: FiveOhOnePlayContext,
): screen is FiveOhOnePlayContext & { engine: FiveOhOneEngine } {
  return !(
    !screen.engine ||
    screen.finished ||
    screen.showDoubleConfirm ||
    screen.showMatchFinishConfirm ||
    screen.$store.game.timerPaused
  );
}

/** Finishes and uploads a Speed 501 run whose upload never landed before a reload. */
async function uploadEndedSpeedRun(
  screen: FiveOhOnePlayContext,
): Promise<void> {
  if (!screen.hasActiveSession || !screen.isSpeed()) return;
  if (!screen.engine?.isComplete()) return;
  screen.finished = true;
  screen.completionStatus = "pending";
  await screen.uploadAndCompleteSession();
}

/** Average darts per completed leg, 1 decimal; "—" before the first one. */
function averageDartsPerLegFor(
  participantRef: string,
  legResults: readonly LegResult[],
): string {
  const own = legResults.filter(
    (result) => result.participantRef === participantRef,
  );
  if (own.length === 0) return "—";
  const darts = own.reduce((sum, result) => sum + result.darts, 0);
  return (darts / own.length).toFixed(1);
}

function bestLegFor(
  participantRef: string,
  legResults: readonly LegResult[],
): string {
  const darts = legResults
    .filter((result) => result.participantRef === participantRef)
    .map((result) => result.darts);
  return darts.length > 0 ? String(Math.min(...darts)) : "—";
}

/**
 * One seat's own results stats, replayed from its own completed visits in
 * `turns`. `legsWon` is read off `state().sides` by the caller — never
 * counted from `turns` directly (a stage exists per leg *played*, not per
 * leg *won*). `checkoutPercentage` is `null` outside VISUAL_BOARD capture,
 * since QUICK_SCORE carries no dart rows to classify, and under any out rule
 * but double out. Darts thrown before the opening dart aimed at no checkout.
 */
function statsFor(
  seat: SeatFact,
  turns: readonly TurnFact[],
  legsWon: number,
  maxDartsPerTurn: number,
  inputModeKey: string | null,
  legResults: readonly LegResult[],
  startingScore: number,
  rules: X01Rules,
): FiveOhOneSeatResult {
  const seatTurns = turns.filter(
    (turn) => turn.participantRef === seat.participantRef,
  );
  const checkoutPercentage = (() => {
    if (inputModeKey !== "VISUAL_BOARD") return null;
    if (rules.outRule !== "DOUBLE_OUT") return null;
    const { hits, misses } = classifyDoubleAttempts(
      fiveOhOneCheckoutVisits(seatTurns, startingScore, rules.inRule),
    );
    return checkoutPercentageDisplay(hits, hits + misses);
  })();
  return {
    participantRef: seat.participantRef,
    sideKey: seat.sideKey,
    legsWon,
    threeDartAverage: threeDartAverageDisplay(seatTurns, maxDartsPerTurn),
    checkoutPercentage,
    ...visitScoreBandCounts(seatTurns),
    bestLeg: bestLegFor(seat.participantRef, legResults),
    averageDartsPerLeg: averageDartsPerLegFor(seat.participantRef, legResults),
  };
}

/** The results snapshot's match-format fields: leg bars, sets tally, per-set leg scores. */
function matchSnapshotFields(
  context: FiveOhOnePlayContext,
): Pick<FiveOhOneResultsSnapshot, "legBarCount" | "setScore" | "setLegScores"> {
  const config = context.$store.game.configSnapshot;
  if (!config) return { legBarCount: 0, setScore: "", setLegScores: "" };
  const state = context.state();
  const seats = context.$store.game.seats;
  return {
    legBarCount: legBarCount(config, state),
    setScore: setScoreText(config, state, seats),
    setLegScores: setLegScoresText(config, state, seats),
  };
}

/**
 * The match-summary modal's whole snapshot: every seat's own `statsFor`,
 * plus the winning side — `null` for a solo session (one seat can't have a
 * side to compare against, so there is nothing to declare a winner over)
 * even though the engine's own fold always names a `sideKey` once the match
 * is won. Also carries the leg bar count (`legBarCount`) and, with sets on,
 * the sets tally and per-set leg scores.
 */
function buildResultsSnapshot(
  context: FiveOhOnePlayContext,
): FiveOhOneResultsSnapshot {
  const seats = context.$store.game.seats;
  const config = context.$store.game.configSnapshot;
  const maxDartsPerTurn = config?.maxDartsPerTurn ?? 3;
  const inputModeKey = context.$store.game.inputModeKey;
  const legResults = config
    ? legResultsOf(
        {
          stages: context.$store.game.stages,
          turns: context.$store.game.turns,
        },
        config,
      )
    : [];
  const rules = x01RulesOf(config ?? {});
  return {
    ...matchSnapshotFields(context),
    isSpeed: context.isSpeed(),
    winningSideKey:
      seats.length >= 2 ? (context.state()?.winningSideKey ?? null) : null,
    seats: seats.map((seat) =>
      statsFor(
        seat,
        context.$store.game.turns,
        context.legsWonFor(seat.participantRef),
        maxDartsPerTurn,
        inputModeKey,
        legResults,
        config?.startingScore ?? 0,
        rules,
      ),
    ),
  };
}

/** `fiveOhOnePlay`'s methods, group 1 of 2; each reads its instance through `this`. */
const fiveOhOnePlayMethods1 = {
  turnsInCurrentLeg(this: FiveOhOnePlayContext): TurnFact[] {
    const openLeg = this.$store.game.stages
      .filter((stage) => stage.stageTypeKey === "LEG")
      .at(-1);
    if (!openLeg) return [];
    return this.$store.game.turns.filter(
      (turn) => turn.stageClientKey === openLeg.clientKey,
    );
  },

  /**
   * Folds the store's own fact log — never `engine.state()` — so every
   * Alpine display expression that calls this re-renders when
   * `recordFacts` writes a new turn. The engine is a plain class instance;
   * its internal mutations carry no Alpine reactivity (see
   * `07-Frontend/03-Alpine-Patterns.md`'s reactive-store convention).
   */
  state(this: FiveOhOnePlayContext): FiveOhOneState | null {
    const config = this.$store.game.configSnapshot;
    if (!config) return null;
    return foldFiveOhOneState(
      { stages: this.$store.game.stages, turns: this.$store.game.turns },
      config,
    );
  },

  /** Play-header subtitle: the open set and leg and the match target (`SET 1 · LEG 2 · FIRST TO 3 SETS`, or `LEG 2 · FIRST TO 3` without sets); blank before config loads. */
  subtitle(this: FiveOhOnePlayContext): string {
    const config = this.$store.game.configSnapshot;
    if (!config) return "";
    return fiveOhOneSubtitle(config, this.$store.game.stages, this.state());
  },

  /** Sets won per seat (`"2–1"`) for the scoreboard tally; blank without sets or before config loads. */
  setsTally(this: FiveOhOnePlayContext): string {
    const config = this.$store.game.configSnapshot;
    if (!config) return "";
    return setScoreText(config, this.state(), this.$store.game.seats);
  },

  /** Leg bars to draw for the current set; 0 before config loads. */
  legsToWin(this: FiveOhOnePlayContext): number {
    const config = this.$store.game.configSnapshot;
    return config ? legBarCount(config, this.state()) : 0;
  },

  remainingScoreFor(this: FiveOhOnePlayContext, seatRef: string): number {
    return seatStateFor(this.state(), seatRef)?.remainingScore ?? 0;
  },

  remainingScore(this: FiveOhOnePlayContext): number {
    const state = this.state();
    if (!state) return 0;
    return this.remainingScoreFor(state.activeParticipantRef);
  },

  /**
   * The finish route for the seat's remaining score, blank when no route
   * fits the darts its open visit has left (#498). A seat with no open
   * visit reads the full visit budget, so an idle seat still shows the
   * conventional route. A closed seat has no route: `openingHint` tells it
   * what opens the leg.
   */
  checkoutHintFor(this: FiveOhOnePlayContext, seatRef: string): string {
    if (this.$store.checkoutHints?.enabled === false) return "";
    const dartsLeft = dartsLeftForSeat(
      this.turnsInCurrentLeg(),
      seatRef,
      this.$store.game.configSnapshot?.maxDartsPerTurn ?? 3,
    );
    if (seatStateFor(this.state(), seatRef)?.isClosed) return "";
    const path = x01Route(
      this.remainingScoreFor(seatRef),
      dartsLeft,
      x01RulesOf(this.$store.game.configSnapshot ?? {}).outRule,
    );
    return path ? path.join(" ") : "";
  },

  checkoutHint(this: FiveOhOnePlayContext): string {
    const state = this.state();
    if (!state) return "";
    return this.checkoutHintFor(state.activeParticipantRef);
  },

  /** Whether the throwing seat still needs the dart that opens its leg. */
  needsOpening(this: FiveOhOnePlayContext): boolean {
    const state = this.state();
    if (!state || state.status !== "IN_PROGRESS") return false;
    return seatStateFor(state, state.activeParticipantRef)?.isClosed === true;
  },

  /** What opens the leg; on the keypad also how to enter the visit. Blank once open. */
  openingHint(this: FiveOhOnePlayContext): string {
    if (!this.needsOpening()) return "";
    const { inRule } = x01RulesOf(this.$store.game.configSnapshot ?? {});
    const hint = OPENING_HINTS[inRule];
    return this.$store.game.inputModeKey === "VISUAL_BOARD"
      ? hint
      : `${hint}, then count from that dart`;
  },

  isSpeed(this: FiveOhOnePlayContext): boolean {
    const config = this.$store.game.configSnapshot;
    return !!config && isSpeedFiveOhOne(config);
  },

  isMasterOut(this: FiveOhOnePlayContext): boolean {
    return (
      x01RulesOf(this.$store.game.configSnapshot ?? {}).outRule === "MASTER_OUT"
    );
  },

  remainingLabel(this: FiveOhOnePlayContext): string {
    return formatRemaining(this.$store.game.timerRemainingMs);
  },

  dartsThrownThisLegFor(this: FiveOhOnePlayContext, seatRef: string): number {
    const maxDartsPerTurn =
      this.$store.game.configSnapshot?.maxDartsPerTurn ?? 3;
    const seatTurns = this.turnsInCurrentLeg().filter(
      (turn) => turn.participantRef === seatRef,
    );
    return dartsThrownCount(seatTurns, maxDartsPerTurn);
  },

  dartsThrownThisLeg(this: FiveOhOnePlayContext): number {
    const maxDartsPerTurn =
      this.$store.game.configSnapshot?.maxDartsPerTurn ?? 3;
    return dartsThrownCount(this.turnsInCurrentLeg(), maxDartsPerTurn);
  },

  /**
   * Match-wide, not leg-scoped: unlike darts thrown, the average and the
   * previous visit's score are a running read on the player across the
   * whole match, so they must survive a leg boundary rather than reset to
   * zero the instant a new leg's stage opens.
   */
  averageFor(this: FiveOhOnePlayContext, seatRef: string): string {
    const maxDartsPerTurn =
      this.$store.game.configSnapshot?.maxDartsPerTurn ?? 3;
    const seatTurns = this.$store.game.turns.filter(
      (turn) => turn.participantRef === seatRef,
    );
    return threeDartAverageDisplay(seatTurns, maxDartsPerTurn);
  },

  average(this: FiveOhOnePlayContext): string {
    const state = this.state();
    if (!state) return "0.0";
    return this.averageFor(state.activeParticipantRef);
  },

  previousScoreFor(this: FiveOhOnePlayContext, seatRef: string): string {
    const seatTurns = this.$store.game.turns.filter(
      (turn) => turn.participantRef === seatRef,
    );
    return previousScoreDisplay(seatTurns);
  },

  previousScore(this: FiveOhOnePlayContext): string {
    const state = this.state();
    if (!state) return "—";
    return this.previousScoreFor(state.activeParticipantRef);
  },

  legsWonFor(this: FiveOhOnePlayContext, seatRef: string): number {
    const state = this.state();
    if (!state) return 0;
    const seat = seatStateFor(state, seatRef);
    const side = state.sides.find(
      (candidate) => candidate.sideKey === seat?.sideKey,
    );
    return side?.legsWon ?? 0;
  },

  /**
   * Which dart counts the checkout confirm may offer. The remaining score
   * the visit finished is exactly `pendingCheckoutScore` — `submitVisit`
   * only defers a visit that takes the leg to zero — so the options are read
   * off the deferred score rather than off `remainingScore()`, which the
   * dialog is open precisely to avoid moving yet.
   */
  checkoutDartOptions(this: FiveOhOnePlayContext): CheckoutDartOptions {
    const config = this.$store.game.configSnapshot;
    const score = this.pendingCheckoutScore ?? 0;
    return checkoutDartOptions(
      score,
      config?.maxDartsPerTurn ?? 3,
      config ? closedFinishMinimum(score, config) : undefined,
    );
  },
};

/** `fiveOhOnePlay`'s methods, group 2 of 2; each reads its instance through `this`. */
const fiveOhOnePlayMethods2 = {
  /**
   * Folds one visit into the engine's fact log, then checks for a match
   * win. Shared by the plain-reduction path (`submitVisit`) and both
   * checkout confirm (`confirmDouble`) so the
   * record → mirror → complete sequence exists exactly once.
   */
  async recordVisit(
    this: FiveOhOnePlayContext,
    score: number,
    finishedOnDouble: boolean,
  ) {
    if (!this.engine || this.$store.game.timerPaused) return;
    await recordCheckoutVisit(this, score, finishedOnDouble);
  },

  /**
   * The board's per-dart counterpart to `recordVisit`: every dart the
   * player throws, including an unseen one, arrives here from
   * `boardInputData`'s `onCommit`. Unlike a quick-score visit, the board
   * observation already carries the zone a dart actually landed in, so
   * there is never a checkout that is ambiguous between a double and a
   * bust the way `submitVisit`'s typed total is — `showDoubleConfirm`
   * never opens for a dart. A dart that would complete the whole match is
   * recorded and held (`holdFinishingDart`) behind `showMatchFinishConfirm`,
   * so the board shows it while uploading and completing waits for the
   * player; a leg-only checkout or a bust commits straight away.
   */
  async recordDart(this: FiveOhOnePlayContext, observation: DartObservation) {
    this.timer?.unlockAudio();
    if (!acceptsInput(this)) return;

    if (this.engine.wouldComplete(observation)) {
      holdFinishingDart(this, observation);
      this.showMatchFinishConfirm = true;
      return;
    }

    await this.commitDart(observation);
  },

  async commitDart(
    this: FiveOhOnePlayContext,
    observation: DartObservation,
  ): Promise<void> {
    await playCommitDart(this, observation);
    await this.maybeRunBotVisit();
  },

  /**
   * 501 is double-out but this app only captures a visit's total, not
   * individual darts — so when the entered score would bring the leg's
   * remaining total to exactly 0, the app cannot know from the number
   * alone whether the last dart was a double (a win) or not (a bust).
   * `keypadStepOf` gates a "Finished on a double?" confirm before anything
   * is recorded; every other visit records immediately. Master out asks the
   * same for a double or triple. Straight out needs no question: the total is
   * the checkout, and only a match win still asks to finish.
   *
   * `checkoutPathFor` narrows that gate to remainders a double-out finish
   * can actually reach: the seven bogey numbers and 171-180 have no legal
   * finish route, so a "Yes" answer there could never be true. Those visits
   * skip the dialog and fall straight through to `recordVisit` as a bust,
   * which the engine's own bust rule already produces for a zeroing visit
   * with `finishedOnDouble: false`.
   */
  async submitVisit(this: FiveOhOnePlayContext) {
    this.timer?.unlockAudio();
    if (!acceptsInput(this)) return;
    this.loading = true;

    const score = Number(this.scoreInput.value);
    const config = this.$store.game.configSnapshot;
    const remaining = this.remainingScore();
    const step = config
      ? keypadStepOf(config, remaining, score, this.needsOpening())
      : "RECORD";

    if (step === "CONFIRM") {
      openCheckoutConfirm(this, score);
      this.loading = false;
      return;
    }

    const finishes = step === "FINISH";
    if (
      finishes &&
      this.engine.wouldComplete({
        scoreAttempted: score,
        finishedOnDouble: true,
      })
    ) {
      this.error = "";
      this.pendingCheckoutScore = score;
      this.scoreInput.clear();
      this.showMatchFinishConfirm = true;
      this.loading = false;
      return;
    }

    await this.recordVisit(score, finishes);
  },

  /**
   * "Yes" on the double-out confirm. A checkout that only wins a leg
   * records immediately, same as before this dialog existed. A checkout
   * that wins the whole match is irreversible once uploaded — `recordVisit`
   * marks the session `finished` and `PATCH COMPLETED`s it — so this asks
   * `engine.wouldComplete` (a pure predicate, matches D181: match-win, not
   * leg-win) and opens a second confirm instead of recording right away.
   * `pendingCheckoutScore` is deliberately left set for that second dialog
   * to record or restore.
   */
  confirmDouble(this: FiveOhOnePlayContext) {
    return confirmCheckout(this, () => {
      this.showMatchFinishConfirm = true;
    });
  },

  /**
   * Cancel on the double-out confirm. Mirrors Score Training's
   * `cancelFinish`: nothing is recorded, and the pending score is restored
   * into the keypad so a mistyped entry is not lost.
   */
  cancelCheckout(this: FiveOhOnePlayContext) {
    if (!this.showDoubleConfirm) return;
    if (restoreCheckoutScore(this)) this.showDoubleConfirm = false;
  },

  /**
   * Confirm on the second, match-ending dialog: completes and uploads the
   * board's held dart (already recorded by `recordDart`), or records the
   * keypad's deferred checkout (`confirmDouble`), whose `recordVisit` runs
   * its own completion check and upload.
   */
  async confirmMatchFinish(this: FiveOhOnePlayContext) {
    if (!this.engine || this.finished || !this.showMatchFinishConfirm) return;

    if (this.pendingDartObservation) {
      this.pendingDartObservation = null;
      this.showMatchFinishConfirm = false;
      this.finished = true;
      this.completionStatus = "pending";
      await this.uploadAndCompleteSession();
      return;
    }

    if (this.pendingCheckoutScore == null) return;
    const score = this.pendingCheckoutScore;
    this.pendingCheckoutScore = null;
    this.showMatchFinishConfirm = false;
    await this.recordVisit(score, true);
  },

  /**
   * Cancel on the second, match-ending dialog. Same contract as
   * `cancelCheckout` for the keypad's deferred score: nothing is recorded,
   * and the score returns to the keypad rather than being lost. A held
   * dart is undone (`releaseHeldDart`) so the player throws again.
   */
  cancelMatchFinish(this: FiveOhOnePlayContext) {
    if (!this.showMatchFinishConfirm) return;

    if (this.pendingDartObservation) {
      releaseHeldDart(this);
      this.showMatchFinishConfirm = false;
      return;
    }

    if (restoreCheckoutScore(this)) this.showMatchFinishConfirm = false;
  },

  async maybeRunBotVisit(this: FiveOhOnePlayContext) {
    if (this.$store.game.timerPaused) return;
    const turn = activeBotTurn(this);
    if (!turn) return;
    await playX01BotVisit(this, turn.botSeat, {
      factory: fiveOhOneEngineFactory,
      remainingFor: (seatRef) => this.remainingScoreFor(seatRef),
      scratchRemaining: (state, seatRef) =>
        seatStateFor(state, seatRef)!.remainingScore,
      rules: x01RulesOf(this.$store.game.configSnapshot ?? {}),
      isClosed: (seatRef) =>
        seatStateFor(this.state(), seatRef)?.isClosed === true,
      scratchIsClosed: (state, seatRef) =>
        seatStateFor(state, seatRef)?.isClosed === true,
    });
  },

  undoVisit(this: FiveOhOnePlayContext) {
    if (
      this.finished ||
      this.showDoubleConfirm ||
      this.showMatchFinishConfirm ||
      this.$store.game.timerPaused
    )
      return;
    undoBotAwareVisit(this);
    this.$store.game.timerExpiredAtVisit =
      this.engine?.closedVisitsAtExpiry ?? null;
  },

  /**
   * Uploads the fact log, then marks the session COMPLETED. Delegates to
   * `play-lifecycle.ts`'s shared `playUploadAndCompleteSession`. Unlike
   * 121/Score Training/TUOD's own local snapshot builders, this file's own
   * `buildResultsSnapshot` reads `winningSideKey`/`legsWonFor` off the
   * context directly rather than off a passed `finalState`, so it is
   * wrapped rather than passed straight through — `resolveFinalState` here
   * only signals "state is available", matching this file's own
   * `state()`.
   */
  async uploadAndCompleteSession(this: FiveOhOnePlayContext): Promise<void> {
    return playUploadAndCompleteSession(
      this,
      () => buildResultsSnapshot(this),
      () => this.state(),
    );
  },

  resultsTitle(this: FiveOhOnePlayContext): string {
    if (this.resultsSnapshot?.isSpeed) return "Time's up!";
    const winner = matchWinnerName(
      this.$store.game.seats,
      this.resultsSnapshot?.winningSideKey ?? null,
    );
    return winner ? `${winner} wins the match!` : "Match complete";
  },

  /**
   * Replays the same configuration template the first session used, with
   * the current legs-to-win as an override. Delegates to
   * `play-lifecycle.ts`'s shared `runPlayAgain`.
   */
  async playAgain(this: FiveOhOnePlayContext) {
    const rulesetVersionKey = this.$store.game.rulesetVersionKey;
    if (!rulesetVersionKey) return;
    if (!RULESET_VERSION_KEYS.includes(rulesetVersionKey)) return;
    await runPlayAgain(
      this,
      GAME_TYPE_KEY,
      rulesetVersionKey,
      (engine) => (engine instanceof FiveOhOneEngine ? engine : null),
      (config) => ({
        snapshot: config,
        wire: playAgainWire(config),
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
    ...fiveOhOnePlayMethods1,

    async init(this: FiveOhOnePlayContext) {
      board.bind(this);
      await playTimedInit(this, GAME_TYPE_KEY, resumeEngine, countdownConfigOf);
      await uploadEndedSpeedRun(this);
    },
    ...fiveOhOnePlayMethods2,
  };
}
