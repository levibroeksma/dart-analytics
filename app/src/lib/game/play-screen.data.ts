import { boardInputData } from "@lib/game/board-input.data";
import {
  botDartObservationAt,
  botThrowObservation,
  findBotSeat,
  x01BotIntent,
} from "@lib/game/play-bot-seat";
import { playAgainStarterData } from "@lib/game/play-again-starter";
import {
  formatRemaining,
  maybeResumeCountdown,
} from "@lib/game/play-countdown";
import { ScoreInputBuffer } from "@modules/game/score-input.module";
import {
  playAbandonAndExit,
  playBack,
  playBotQuickScoreVisit,
  playCommitDart,
  playInit,
  playRetryReconciliation,
  playRunBotVisualBoardVisit,
  playToggleTimerPause,
  playUndoVisit,
  playVisitMarkers,
  undoPastBot,
} from "@lib/game/play-lifecycle";
import type { DartbotSeat, Seated } from "@lib/types";
import type { GameEngine, GameEngineFactory } from "@modules/interfaces";
import type {
  X01Rules,
  CheckoutDartOptions,
  DartCount,
  DartObservation,
  EngineFacts,
  MultiSeatState,
  TurnFact,
} from "@modules/types";
import type { SegmentTimer } from "@modules/ui/segment-timer.module";
import type {
  BoardMarker,
  BotDartThrower,
  BotFlight,
  CountdownConfig,
  ExpirableEngine,
  PlayLifecycleContext,
  PlayStoreContext,
  SeatLabelReadouts,
} from "./types";

type ScreenContext = PlayLifecycleContext<
  unknown,
  GameEngine<DartObservation, unknown>,
  unknown
>;

type BotScreenContext = PlayLifecycleContext<
  unknown,
  GameEngine<DartObservation, MultiSeatState>,
  unknown
> & {
  botThrowing: boolean;
  botFlight?: BotFlight | null;
};

type BoardPlayContext<
  TConfig,
  TEngine extends GameEngine<DartObservation, MultiSeatState>,
> = PlayLifecycleContext<TConfig, TEngine, unknown> & {
  recordDart(observation: DartObservation): Promise<void>;
  commitDart(observation: DartObservation): Promise<void>;
  maybeRunBotVisit?(): Promise<void>;
};

const X01_DARTS_PER_VISIT = 3;

type CheckoutConfirmContext = {
  error: string;
  pendingCheckoutScore: number | null;
  dartsAtDouble: DartCount | null;
  dartsToFinish: DartCount | null;
  showDoubleConfirm: boolean;
  scoreInput: { clear(): void; setValue(value: string): void };
  checkoutDartOptions(): CheckoutDartOptions;
};

type CheckoutVisitContext = Omit<
  CheckoutConfirmContext,
  "showDoubleConfirm" | "checkoutDartOptions"
> & {
  loading: boolean;
  finished: boolean;
  completionStatus: string;
  engine: {
    record(input: {
      scoreAttempted: number;
      finishedOnDouble: boolean;
      dartsUsed?: DartCount;
      dartsAtDouble?: DartCount;
    }): unknown;
    isComplete(): boolean;
    facts(): EngineFacts;
  } | null;
  $store: { game: { recordFacts(facts: EngineFacts): void } };
  uploadAndCompleteSession(): Promise<void>;
  maybeRunBotVisit(): Promise<void>;
};

type TimerStoreContext = {
  timer: SegmentTimer | null;
  $store: {
    game: Pick<
      PlayStoreContext<unknown>["game"],
      | "timerRemainingMs"
      | "timerStartedAt"
      | "timerExpired"
      | "timerExpiredAtVisit"
      | "timerPaused"
    >;
  };
};

/**
 * The lifecycle state fields every play factory declares, at their initial
 * values. A fresh object per call; spread it into the factory.
 */
export function playScreenState<TEngine, TResults>() {
  return {
    loading: false,
    error: "",
    finished: false,
    hasActiveSession: false,
    loadingReconciliation: false,
    reconciliationFailed: false,
    completionStatus: "pending" as
      "pending" | "saving" | "succeeded" | "failed",
    completionError: "",
    playAgainError: "",
    playAgainLoading: false,
    resultsSnapshot: null as TResults | null,
    hiddenTurnKey: null as string | null,
    hiddenTimer: null as ReturnType<typeof setTimeout> | null,
    engine: null as TEngine | null,
  };
}

/**
 * The navigation and recovery actions every play page shares. A timed page
 * spreads `timedPlayData()` after this, so its `abandonAndExit` wins.
 */
export function playScreenActions() {
  return {
    back(this: ScreenContext) {
      return playBack(this);
    },

    retryReconciliation(this: ScreenContext) {
      return playRetryReconciliation(this);
    },

    visitMarkers(this: ScreenContext): BoardMarker[] {
      return playVisitMarkers(this);
    },

    abandonAndExit(this: ScreenContext) {
      return playAbandonAndExit(this);
    },
  };
}

/**
 * Board input that commits each tap to the bound page's `recordDart`. The
 * page's `init` calls `bind(this)`: the board's callback is built before
 * Alpine wraps the factory's object, so only the `this` Alpine passes to
 * `init` is the live, reactive component.
 */
export function boundBoardInput<
  TContext extends {
    recordDart(observation: DartObservation): void | Promise<void>;
    $store: { game: { turns: TurnFact[] } };
  },
>() {
  let self: TContext;
  return {
    data: boardInputData(
      (observation) => self.recordDart(observation),
      () => self.$store.game.turns,
    ),
    bind(context: TContext) {
      self = context;
    },
  };
}

/**
 * The visual-board record cycle: board input wired to `recordDart`, plus
 * `init`, `recordDart`, `commitDart`, `undoVisit` and the lifecycle's
 * `visitMarkers`. Each step re-enters `maybeRunBotVisit` when the page has
 * one. `afterInit` runs after `playInit` and before the bot visit, for a
 * page's own post-resume step such as a countdown. `init` binds the board's
 * commit to this page: a factory that overrides `init` must call through to
 * this one, or board taps break.
 */
export function boardPlayActions<
  TConfig,
  TEngine extends GameEngine<DartObservation, MultiSeatState>,
>(spec: {
  gameTypeKey: string;
  resume: (game: PlayStoreContext<TConfig>["game"]) => TEngine | null;
  afterInit?(context: BoardPlayContext<TConfig, TEngine>): void | Promise<void>;
}) {
  const board = boundBoardInput<BoardPlayContext<TConfig, TEngine>>();

  return {
    ...board.data,

    async init(this: BoardPlayContext<TConfig, TEngine>) {
      board.bind(this);
      await playInit(this, spec.gameTypeKey, spec.resume);
      await spec.afterInit?.(this);
      await this.maybeRunBotVisit?.();
    },

    async recordDart(
      this: BoardPlayContext<TConfig, TEngine>,
      observation: DartObservation,
    ) {
      if (!this.engine || this.finished) return;
      await this.commitDart(observation);
    },

    async commitDart(
      this: BoardPlayContext<TConfig, TEngine>,
      observation: DartObservation,
    ) {
      await playCommitDart(this, observation);
      await this.maybeRunBotVisit?.();
    },

    async undoVisit(this: BoardPlayContext<TConfig, TEngine>) {
      if (!this.maybeRunBotVisit) {
        playUndoVisit(this);
        return;
      }
      if (!undoPastBot(this)) playUndoVisit(this);
      await this.maybeRunBotVisit();
    },

    visitMarkers(this: BoardPlayContext<TConfig, TEngine>): BoardMarker[] {
      return playVisitMarkers(this);
    },
  };
}

/**
 * A seated DartBot's visual-board visit: `throwBotDart` picks each dart for
 * the bot seat, and the lifecycle animates and records it (08-DartBot.md).
 */
export function botVisualBoardData<TContext>(
  throwBotDart: (
    context: TContext,
    botSeat: DartbotSeat,
  ) => ReturnType<BotDartThrower>,
) {
  return {
    botThrowing: false,
    botFlight: null as BotFlight | null,

    async maybeRunBotVisit(this: BotScreenContext & TContext) {
      const botSeat = findBotSeat(this.$store.game.seats);
      if (!botSeat) return;
      const thrower: BotDartThrower = () => throwBotDart(this, botSeat);
      await playRunBotVisualBoardVisit(this, botSeat.participantRef, thrower);
    },
  };
}

/**
 * A MINUTES-mode countdown's state and its pause, teardown and abandon
 * actions. Spread after `playScreenActions()`; its `abandonAndExit` stops
 * the countdown once the session is abandoned.
 */
export function timedPlayData() {
  return {
    timer: null as SegmentTimer | null,

    togglePause(this: ScreenContext & { timer: SegmentTimer | null }) {
      playToggleTimerPause(this);
    },

    destroy(this: { timer: SegmentTimer | null }) {
      this.timer?.stop();
    },

    abandonAndExit(this: ScreenContext & { timer: SegmentTimer | null }) {
      return playAbandonAndExit(this, () => this.timer?.stop());
    },
  };
}

/** The clock a timed board run shows and what its expiry does; spread beside `timedPlayData()`. */
export function boardClockActions() {
  return {
    remainingLabel(this: {
      $store: { game: { timerRemainingMs: number | null } };
    }): string {
      return formatRemaining(this.$store.game.timerRemainingMs);
    },

    async finishIfExpired(this: ScreenContext) {
      if (this.finished || !this.engine?.isComplete()) return;
      this.finished = true;
      this.completionStatus = "pending";
      await this.uploadAndCompleteSession();
    },
  };
}

/**
 * A timed board run's countdown, resumed after `playInit`; `config` is null
 * for an untimed run. Expiry lands in the store flag the `$watch` reads: a run
 * whose open visit is already closed finishes there; one mid-visit finishes
 * on that visit's last dart, via `playCommitDart`'s own `isComplete()` check.
 */
export async function resumeBoardClock<
  TConfig,
  TEngine extends GameEngine<DartObservation, unknown> & ExpirableEngine,
  TResults,
>(
  context: PlayLifecycleContext<TConfig, TEngine, TResults> & {
    timer: SegmentTimer | null;
    $watch(key: "$store.game.timerExpired", callback: () => void): void;
    finishIfExpired(): Promise<void>;
  },
  config: CountdownConfig | null,
): Promise<void> {
  if (!config || !context.engine || context.finished) return;
  context.timer = maybeResumeCountdown(
    context.$store.game,
    config,
    context.engine,
  );
  context.$watch("$store.game.timerExpired", () => context.finishIfExpired());
  await context.finishIfExpired();
}

/**
 * A timed keypad page's shared screen: lifecycle state and actions, the
 * replay starter, the countdown and a three-digit keypad buffer. Spread
 * after the board input, so the lifecycle's `visitMarkers` wins.
 */
export function timedScoreScreenData<TEngine, TResults>() {
  return {
    ...playScreenState<TEngine, TResults>(),
    ...playAgainStarterData(),
    ...playScreenActions(),
    ...timedPlayData(),
    scoreInput: new ScoreInputBuffer({ maxLength: 3 }),
  };
}

/**
 * `read` for the seat whose turn it is, or `fallback` before the engine state
 * exists. Pairs each per-seat `xFor(seatRef)` with its active-seat `x()`.
 */
export function forActiveSeat<T>(
  context: { state(): { activeParticipantRef: string } | null },
  read: (seatRef: string) => T,
  fallback: T,
): T {
  const state = context.state();
  return state ? read(state.activeParticipantRef) : fallback;
}

/**
 * Builds `<k>LabelFor(seatRef)` and its active-seat `<k>Label()` for each
 * reader key: the reader gets the folded seat (and the context), and both
 * read `""` before the state holds the seat.
 */
export function seatLabelReadouts<
  C extends {
    state(): {
      activeParticipantRef: string;
      seats: readonly S[];
    } | null;
  },
  S extends { participantRef: string },
  K extends string,
>(readers: {
  readonly [P in K]: (seat: S, context: C) => string;
}): SeatLabelReadouts<C, K> {
  const readouts: Record<string, unknown> = {};
  for (const key of Object.keys(readers) as K[]) {
    const labelFor = function (this: C, seatRef: string): string {
      const seat = seatStateFor(this.state(), seatRef);
      return seat ? readers[key](seat, this) : "";
    };
    const forKey = `${key}LabelFor`;
    readouts[forKey] = labelFor;
    readouts[`${key}Label`] = function (this: C): string {
      const read = (this as unknown as Record<string, typeof labelFor>)[forKey];
      return forActiveSeat(this, (ref) => read.call(this, ref), "");
    };
  }
  return readouts as SeatLabelReadouts<C, K>;
}

/** How a visit went, by the game's `labels` for its judgement; `—` before one (Overs, Knockout). */
export function judgementLabel<K extends string>(
  labels: Record<K, string>,
  last: K | null,
): string {
  return last === null ? "—" : labels[last];
}

/** An open board visit's running dart sum; `—` with no dart thrown yet (Fives, Gotcha, Overs, Knockout). */
export function openVisitLabel(seat: {
  dartsInVisit: number;
  openTotal: number;
}): string {
  return seat.dartsInVisit > 0 ? String(seat.openTotal) : "—";
}

/** A seat's visit average to one decimal (`54.3`); `—` before a visit (Overs, Knockout). */
export function visitAverageLabel(seat: {
  total: number;
  visits: number;
}): string {
  return seat.visits > 0 ? (seat.total / seat.visits).toFixed(1) : "—";
}

/** The seat with `seatRef` in a folded state; undefined for a null state or an unknown ref. */
export function seatStateFor<TSeat extends { participantRef: string }>(
  state: { seats: readonly TSeat[] } | null | undefined,
  seatRef: string,
): TSeat | undefined {
  return state?.seats.find((seat) => seat.participantRef === seatRef);
}

/** The seat whose turn it is; undefined before state exists. */
export function activeSeatStateOf<TSeat extends { participantRef: string }>(
  state:
    | { activeParticipantRef: string; seats: readonly TSeat[] }
    | null
    | undefined,
): TSeat | undefined {
  return state ? seatStateFor(state, state.activeParticipantRef) : undefined;
}

/** Clears the store's countdown fields; the page's own timer object is left as is. */
export function resetTimerStoreFields(
  context: Pick<TimerStoreContext, "$store">,
): void {
  context.$store.game.timerRemainingMs = null;
  context.$store.game.timerStartedAt = null;
  context.$store.game.timerExpired = false;
  context.$store.game.timerExpiredAtVisit = null;
  context.$store.game.timerPaused = false;
}

/** Stops and drops the countdown and clears the store's timer fields before a replay. */
export function resetTimerForPlayAgain(context: TimerStoreContext): void {
  context.timer?.stop();
  context.timer = null;
  resetTimerStoreFields(context);
}

/** The checkout confirm's dart counts, undefined while unanswered. */
export function checkoutDartCounts(
  context: Pick<CheckoutConfirmContext, "dartsAtDouble" | "dartsToFinish">,
): { dartsUsed: DartCount | undefined; dartsAtDouble: DartCount | undefined } {
  return {
    dartsUsed: context.dartsToFinish ?? undefined,
    dartsAtDouble: context.dartsAtDouble ?? undefined,
  };
}

/** Parks `score` behind the double-out confirm, preselecting the first dart-count options. */
export function openCheckoutConfirm(
  context: CheckoutConfirmContext,
  score: number,
): void {
  context.error = "";
  context.pendingCheckoutScore = score;
  context.scoreInput.clear();
  const options = context.checkoutDartOptions();
  context.dartsAtDouble = options.atDouble[0];
  context.dartsToFinish = options.toFinish[0];
  context.showDoubleConfirm = true;
}

/**
 * Returns the parked checkout score to the keypad and clears the confirm's
 * fields; false, changing nothing, when no score is parked.
 */
export function restoreCheckoutScore(
  context: Omit<
    CheckoutConfirmContext,
    "error" | "showDoubleConfirm" | "checkoutDartOptions"
  >,
): boolean {
  if (context.pendingCheckoutScore == null) return false;
  context.scoreInput.setValue(String(context.pendingCheckoutScore));
  context.pendingCheckoutScore = null;
  context.dartsAtDouble = null;
  context.dartsToFinish = null;
  return true;
}

/**
 * Records one x01 visit total, with the confirm's dart counts on a
 * double-out, mirrors the facts, then finishes and uploads a completing
 * visit or hands over to the bot. An engine rejection surfaces as `error`.
 */
export async function recordCheckoutVisit(
  context: CheckoutVisitContext,
  score: number,
  finishedOnDouble: boolean,
): Promise<void> {
  const engine = context.engine;
  if (!engine) return;
  const darts = finishedOnDouble ? checkoutDartCounts(context) : {};
  try {
    engine.record({ scoreAttempted: score, finishedOnDouble, ...darts });
  } catch (err: unknown) {
    context.error = (err as Error).message;
    context.loading = false;
    return;
  }
  context.error = "";
  context.scoreInput.clear();
  context.dartsAtDouble = null;
  context.dartsToFinish = null;
  context.$store.game.recordFacts(engine.facts());
  context.loading = false;

  if (engine.isComplete()) {
    context.finished = true;
    context.completionStatus = "pending";
    await context.uploadAndCompleteSession();
    return;
  }
  await context.maybeRunBotVisit();
}

/**
 * "Yes" on the double-out confirm: records the parked score as a double-out,
 * or, when that would end the session, closes this confirm and calls
 * `deferToFinishConfirm` with the score still parked for the second dialog.
 */
export async function confirmCheckout(
  context: Pick<
    CheckoutConfirmContext,
    | "pendingCheckoutScore"
    | "dartsAtDouble"
    | "dartsToFinish"
    | "showDoubleConfirm"
  > & {
    finished: boolean;
    engine: {
      wouldComplete(input: {
        scoreAttempted: number;
        finishedOnDouble: boolean;
        dartsUsed?: DartCount;
        dartsAtDouble?: DartCount;
      }): boolean;
    } | null;
    recordVisit(score: number, finishedOnDouble: boolean): Promise<void>;
  },
  deferToFinishConfirm: () => void,
): Promise<void> {
  if (!context.engine || context.finished || !context.showDoubleConfirm) return;
  if (context.pendingCheckoutScore == null) return;
  const score = context.pendingCheckoutScore;

  if (
    context.engine.wouldComplete({
      scoreAttempted: score,
      finishedOnDouble: true,
      ...checkoutDartCounts(context),
    })
  ) {
    context.showDoubleConfirm = false;
    deferToFinishConfirm();
    return;
  }

  context.pendingCheckoutScore = null;
  context.showDoubleConfirm = false;
  await context.recordVisit(score, true);
}

/**
 * A seated DartBot's x01 visit, each dart aimed at its remaining score: under
 * QUICK_SCORE folded on a scratch engine (`scratchRemaining` reads it) and
 * recorded as one total, a finish when it hits the live `remainingFor`
 * exactly; otherwise thrown dart by dart on the visual board. A ruleset with
 * in and out rules passes `rules` and the 2 closed-seat readers; without them
 * the bot plays open in, double out.
 */
export async function playX01BotVisit<
  TConfig,
  TEngine extends GameEngine<DartObservation, MultiSeatState>,
  TResults,
  TInput,
  TState,
>(
  context: PlayLifecycleContext<TConfig, TEngine, TResults> & {
    botThrowing: boolean;
    botFlight?: BotFlight | null;
    recordVisit(score: number, finishedOnDouble: boolean): Promise<void>;
  },
  botSeat: DartbotSeat,
  spec: {
    factory: GameEngineFactory<NoInfer<Seated<TConfig>>, TInput, TState>;
    remainingFor(seatRef: string): number;
    scratchRemaining(state: TState, seatRef: string): number;
    rules?: X01Rules;
    isClosed?(seatRef: string): boolean;
    scratchIsClosed?(state: TState, seatRef: string): boolean;
  },
): Promise<void> {
  const botRef = botSeat.participantRef;
  if (context.$store.game.inputModeKey === "QUICK_SCORE") {
    const remainingBefore = spec.remainingFor(botRef);
    const total = await playBotQuickScoreVisit(
      context,
      botSeat,
      spec.factory,
      (state, dartIndex) =>
        botDartObservationAt(
          botSeat,
          dartIndex,
          x01BotIntent(
            spec.scratchRemaining(state, botRef),
            botSeat,
            spec.rules,
            spec.scratchIsClosed?.(state, botRef),
          ),
        ),
      X01_DARTS_PER_VISIT,
    );
    if (total === null) return;
    await context.recordVisit(total, total === remainingBefore);
    return;
  }

  await playRunBotVisualBoardVisit(context, botRef, () =>
    botThrowObservation(
      botSeat,
      context.$store.game.turns,
      x01BotIntent(
        spec.remainingFor(botRef),
        botSeat,
        spec.rules,
        spec.isClosed?.(botRef),
      ),
    ),
  );
}

/**
 * A MINUTES-capable page's `init`: `playInit` with no complete-engine upload,
 * the countdown resumed from `countdownConfigOf(config)` on a matched
 * session, then the bot's visit once a session is active.
 */
export async function playTimedInit<
  TConfig,
  TEngine extends GameEngine<DartObservation, unknown> & ExpirableEngine,
  TResults,
>(
  context: PlayLifecycleContext<TConfig, TEngine, TResults> & {
    timer: SegmentTimer | null;
    maybeRunBotVisit(): Promise<void>;
  },
  gameTypeKey: string,
  resume: (game: PlayStoreContext<TConfig>["game"]) => TEngine | null,
  countdownConfigOf: (config: Seated<TConfig>) => CountdownConfig,
): Promise<void> {
  await playInit(context, gameTypeKey, resume, {
    onResumed: (engine, config) => {
      context.timer = maybeResumeCountdown(
        context.$store.game,
        countdownConfigOf(config),
        engine,
      );
    },
    uploadIfComplete: false,
  });
  if (context.hasActiveSession) await context.maybeRunBotVisit();
}

/** A bot's visual-board visit whose session-ending dart waits on the engine's `wouldComplete`. */
export function playRunGatedBotVisit<
  TConfig,
  TEngine extends GameEngine<DartObservation, MultiSeatState>,
  TResults,
>(
  context: PlayLifecycleContext<TConfig, TEngine, TResults> & {
    botThrowing: boolean;
    botFlight?: BotFlight | null;
  },
  botSeat: DartbotSeat,
  thrower: BotDartThrower,
): Promise<void> {
  return playRunBotVisualBoardVisit(
    context,
    botSeat.participantRef,
    thrower,
    undefined,
    (observation) => context.engine!.wouldComplete(observation),
  );
}
