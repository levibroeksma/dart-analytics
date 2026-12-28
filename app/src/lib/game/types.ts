import type {
  CatalogTag,
  CatalogTagsResponse,
  DifficultyLevel,
  ModePair,
} from "@lib/types";
import type { Call } from "./interfaces";

import type { ConfigurationPresetData } from "@client/api/configuration-templates";
import type { SessionActiveData } from "@client/api/types";
import type { ScoreInputBuffer } from "@modules/game/score-input.module";
import type { ScoreTrainingEngine } from "@modules/game/score-training.engine.module";
import type { TuodEngine } from "@modules/game/tuod.engine.module";
import type { FiveOhOneEngine } from "@modules/game/five-oh-one.engine.module";
import type { Bobs27Engine } from "@modules/game/bobs27.engine.module";
import type { CricketEngine } from "@modules/game/cricket.engine.module";
import type { MickeyMouseEngine } from "@modules/game/mickey-mouse.engine.module";
import type { TacticsEngine } from "@modules/game/tactics.engine.module";
import type { BaseballEngine } from "@modules/game/baseball.engine.module";
import type { KillerEngine } from "@modules/game/killer.engine.module";
import type { FivesEngine } from "@modules/game/fives.engine.module";
import type { Bull500Engine } from "@modules/game/bull-500.engine.module";
import type { GotchaEngine } from "@modules/game/gotcha.engine.module";
import type { OversEngine } from "@modules/game/overs.engine.module";
import type { KnockoutEngine } from "@modules/game/knockout.engine.module";
import type { HighAndLowEngine } from "@modules/game/high-and-low.engine.module";
import type { ShootOutEngine } from "@modules/game/shoot-out.engine.module";
import type { ScramEngine } from "@modules/game/scram.engine.module";
import type { SteeplechaseEngine } from "@modules/game/steeplechase.engine.module";
import type { MulliganEngine } from "@modules/game/mulligan.engine.module";
import type { BingoDartsEngine } from "@modules/game/bingo-darts.engine.module";
import type { ShoveHapennyEngine } from "@modules/game/shove-hapenny.engine.module";
import type { NoughtsAndCrossesEngine } from "@modules/game/noughts-and-crosses.engine.module";
import type { BowlsDartsEngine } from "@modules/game/bowls-darts.engine.module";
import type { LawnDartsEngine } from "@modules/game/lawn-darts.engine.module";
import type { SnookerDartsEngine } from "@modules/game/snooker-darts.engine.module";
import type { BattleshipDartsEngine } from "@modules/game/battleship-darts.engine.module";
import type { NeighboursEngine } from "@modules/game/neighbours.engine.module";
import type { TennisDartsEngine } from "@modules/game/tennis-darts.engine.module";
import type { AcesEngine } from "@modules/game/aces.engine.module";
import type { BlackjackDartsEngine } from "@modules/game/blackjack-darts.engine.module";
import type { PokerDartsEngine } from "@modules/game/poker-darts.engine.module";
import type { Indy500Engine } from "@modules/game/indy-500.engine.module";
import type { CastleEngine } from "@modules/game/castle.engine.module";
import type { EnglishCricketEngine } from "@modules/game/english-cricket.engine.module";
import type { HareAndHoundsEngine } from "@modules/game/hare-and-hounds.engine.module";
import type { FootballDartsEngine } from "@modules/game/football-darts.engine.module";
import type { WarfareEngine } from "@modules/game/warfare.engine.module";
import type { GoldHuntEngine } from "@modules/game/gold-hunt.engine.module";
import type { GolfDartsEngine } from "@modules/game/golf-darts.engine.module";
import type { BowlingDartsEngine } from "@modules/game/bowling-darts.engine.module";
import type { DolfEngine } from "@modules/game/dolf.engine.module";
import type { AceEngine } from "@modules/game/ace.engine.module";
import type { FollowTheLeaderEngine } from "@modules/game/follow-the-leader.engine.module";
import type { PrisonerEngine } from "@modules/game/prisoner.engine.module";
import type { SinglesTrainingEngine } from "@modules/game/singles-training.engine.module";
import type { DoublesTrainingEngine } from "@modules/game/doubles-training.engine.module";
import type { ShanghaiEngine } from "@modules/game/shanghai.engine.module";
import type { OneTwentyOneEngine } from "@modules/game/one-twenty-one.engine.module";
import type { AroundTheClockEngine } from "@modules/game/around-the-clock.engine.module";
import type {
  X01InRule,
  X01OutRule,
  AroundTheClockSeatState,
  AroundTheClockState,
  BoardCoordinate,
  Bobs27State,
  CheckoutDartOptions,
  CricketState,
  MickeyMouseObjective,
  MickeyMouseState,
  TacticsObjective,
  TacticsState,
  BaseballState,
  KillerState,
  FivesState,
  Bull500State,
  GotchaState,
  OversState,
  KnockoutState,
  HighAndLowState,
  ShootOutState,
  ScramState,
  SteeplechaseState,
  MulliganState,
  BingoDartsState,
  ShoveHapennyState,
  NoughtsAndCrossesState,
  BowlsDartsSeatState,
  BowlsDartsState,
  LawnDartsSeatState,
  LawnDartsState,
  SnookerDartsSeatState,
  SnookerDartsState,
  BattleshipDartsSeatState,
  BattleshipDartsState,
  BattleshipShipKey,
  NeighboursSeatState,
  NeighboursState,
  NeighboursSpecialTarget,
  TennisDartsState,
  BlackjackDartsState,
  BlackjackRank,
  PokerDartsState,
  Indy500State,
  CastleState,
  EnglishCricketState,
  HareAndHoundsState,
  FootballDartsState,
  WarfareState,
  GoldHuntState,
  GolfDartsState,
  BowlingDartsState,
  DolfState,
  AceState,
  FollowTheLeaderAction,
  FollowTheLeaderState,
  PrisonerState,
  DartCount,
  DartObservation,
  DoublesTrainingState,
  EngineFacts,
  FiveOhOneState,
  MagnifierPlacement,
  OneTwentyOneState,
  ScoreTrainingState,
  ShanghaiState,
  SinglesTrainingState,
  StageFact,
  TuodAttemptInput,
  TuodState,
  TurnFact,
} from "@modules/types";
import type { BoardHit } from "./board/types";
import type { SegmentTimer } from "@modules/ui/segment-timer.module";
import type { GameEngine } from "@modules/interfaces";
import type {
  GameGroupKey,
  GameSectionKey,
  PlayerRange,
  SessionModePair,
  RulesetVersionKey,
  AnyScoreTrainingSnapshot,
  ScoreTrainingVariant,
  SeatFact,
  Seated,
  FiveOhOneAnySnapshot,
  Bobs27Snapshot,
  CricketSnapshot,
  MarksTimedSnapshot,
  MickeyMouseSnapshot,
  TacticsSnapshot,
  BaseballSnapshot,
  BaseballV2Snapshot,
  KillerSnapshot,
  FivesSnapshot,
  FivesV2Snapshot,
  Bull500Snapshot,
  Bull500V2Snapshot,
  Bull500V3Snapshot,
  GotchaSnapshot,
  GotchaV2Snapshot,
  OversSnapshot,
  OversV2Snapshot,
  KnockoutSnapshot,
  KnockoutV2Snapshot,
  HighAndLowSnapshot,
  HighAndLowV2Snapshot,
  ShootOutSnapshot,
  ShootOutV2Snapshot,
  ScramSnapshot,
  ScramV2Snapshot,
  SteeplechaseSnapshot,
  SteeplechaseV2Snapshot,
  MulliganSnapshot,
  MulliganV2Snapshot,
  BingoDartsSnapshot,
  BingoDartsV2Snapshot,
  ShoveHapennySnapshot,
  ShoveHapennyV2Snapshot,
  NoughtsAndCrossesSnapshot,
  NoughtsAndCrossesV2Snapshot,
  BowlsDartsSnapshot,
  BowlsDartsV2Snapshot,
  LawnDartsSnapshot,
  LawnDartsV2Snapshot,
  SnookerDartsSnapshot,
  SnookerDartsV2Snapshot,
  BattleshipDartsSnapshot,
  BattleshipDartsV2Snapshot,
  NeighboursSnapshot,
  NeighboursV2Snapshot,
  TennisDartsSnapshot,
  TennisDartsV2Snapshot,
  BlackjackDartsSnapshot,
  BlackjackDartsV2Snapshot,
  PokerDartsSnapshot,
  Indy500Snapshot,
  Indy500V2Snapshot,
  CastleSnapshot,
  CastleV2Snapshot,
  EnglishCricketSnapshot,
  EnglishCricketV2Snapshot,
  HareAndHoundsSnapshot,
  HareAndHoundsV2Snapshot,
  FootballDartsSnapshot,
  FootballDartsV2Snapshot,
  WarfareSnapshot,
  WarfareV2Snapshot,
  GoldHuntSnapshot,
  GoldHuntV2Snapshot,
  GolfDartsSnapshot,
  GolfDartsV2Snapshot,
  BowlingDartsSnapshot,
  DolfSnapshot,
  DolfV2Snapshot,
  AceSnapshot,
  AceV2Snapshot,
  FollowTheLeaderSnapshot,
  FollowTheLeaderV2Snapshot,
  PrisonerSnapshot,
  PrisonerV2Snapshot,
  SinglesSnapshot,
  SinglesV2Snapshot,
  SinglesV3Snapshot,
  SinglesV4Snapshot,
  SinglesV5Snapshot,
  DoublesTrainingSnapshot,
  ShanghaiSnapshot,
  ShanghaiV2Snapshot,
  ShanghaiV3Snapshot,
  ShanghaiV4Snapshot,
  OneTwentyOneSnapshot,
  AroundTheClockV2Snapshot,
  AroundTheClockV3Snapshot,
  AroundTheClockV5Snapshot,
  OneTwentyOneV2Snapshot,
  OneTwentyOneV3Snapshot,
  AroundTheClockSnapshot,
  TuodSnapshot,
} from "./rulesets/types";
import type {
  ACE_DEFAULTS,
  BINGO_DARTS_DEFAULTS,
  BULL_500_DEFAULTS,
  CASTLE_DEFAULTS,
  GOLD_HUNT_DEFAULTS,
  MULLIGAN_DEFAULTS,
  TENNIS_DARTS_DEFAULTS,
  WARFARE_DEFAULTS,
} from "./rulesets/default-settings";

export * from "./rulesets/types";
export * from "./board/types";

export type ScoreTrainingDurationType = "ROUNDS" | "MINUTES";

export type TuodDurationType = "ROUNDS" | "MINUTES";

export type OneTwentyOneDurationType = "TARGET" | "ROUNDS" | "MINUTES";

/**
 * The setup-page contract every game's setup controller shares: the state the
 * continue-session modal, the reconciliation-failed alert and the guest/bot
 * chooser read, the Alpine `$store` slice setup touches, and the six methods
 * that never differ between games. `createSetupSession` supplies all of it;
 * each game's context type intersects this with its own fields.
 */
export type SetupSessionContext = {
  loading: boolean;
  error: string;
  activeSession: SessionActiveData | null;
  activeSessionLocal: boolean;
  showActiveSessionModal: boolean;
  loadingReconciliation: boolean;
  guests: { displayName: string }[];
  showAddGuestModal: boolean;
  newGuestName: string;
  bot: { level: number } | null;
  showOpponentChooser: boolean;
  pendingBotLevel: number;
  showBotLevelPicker: boolean;
  starterOpen: boolean;
  starterIndex: 0 | 1;
  $store: {
    game: DeviceSessionRecords & {
      sessionId: string | null;
      gameTypeKey?: string | null;
      records?: Readonly<Record<string, LocalGame>>;
      startSession(input: unknown): void;
      reset(): void;
    };
    settings: {
      captureModeKey: string;
      inputModeKey: string;
    };
    profile?: { displayName: string };
  };
  start(): Promise<void> | void;
  beginStart(this: SetupSessionContext): Promise<void> | void;
  resolveStarter(
    this: SetupSessionContext,
    starterIndex: 0 | 1,
  ): Promise<void> | void;
  cancelStarter(this: SetupSessionContext): void;
  starterOptions(this: SetupSessionContext): StarterStepOptions;
  reconcile(
    this: SetupSessionContext,
    activeSessions: SessionActiveData[],
  ): Promise<void>;
  retryReconciliation(this: SetupSessionContext): Promise<void>;
  continueSession(this: SetupSessionContext): void;
  leaveSetup(this: SetupSessionContext): void;
  abandonSession(this: SetupSessionContext): Promise<void>;
  removeGuest(this: SetupSessionContext, index: number): void;
  removeBot(this: SetupSessionContext): void;
};

/**
 * The setup contract `durationSetupData` supplies: a ROUNDS/timed mode picker
 * backed by presets whose configuration names `duration_type` and
 * `duration_value`, locked to ROUNDS once a guest or bot is seated.
 */
export type DurationSetupContext<TType extends string> = SetupSessionContext & {
  presets: ConfigurationPresetData[];
  durationType: TType;
  durationValue: number | string | null;
  $watch(key: "durationType", callback: (value: TType) => void): void;
  init(this: DurationSetupContext<TType>): Promise<void>;
  selectMode(this: DurationSetupContext<TType>, type: TType): void;
  presetForMode(
    this: DurationSetupContext<TType>,
    type: TType,
  ): ConfigurationPresetData | undefined;
  addGuest(this: DurationSetupContext<TType>): void;
  addBot(this: DurationSetupContext<TType>): void;
  forceRoundsIfGuested(this: DurationSetupContext<TType>): void;
};

export type TuodSetupContext = SetupSessionContext & {
  presets: ConfigurationPresetData[];
  durationType: TuodDurationType;
  durationValue: number | string | null;
  $watch(
    key: "durationType",
    callback: (value: TuodDurationType) => void,
  ): void;
  init(this: TuodSetupContext): Promise<void>;
  selectMode(this: TuodSetupContext, type: TuodDurationType): void;
  presetForMode(
    this: TuodSetupContext,
    type: TuodDurationType,
  ): ConfigurationPresetData | undefined;
  addGuest(this: TuodSetupContext): void;
  addBot(this: TuodSetupContext): void;
  forceRoundsIfGuested(this: TuodSetupContext): void;
  start(this: TuodSetupContext): Promise<void>;
};

export type TargetOrderMode = "LOW_TO_HIGH" | "HIGH_TO_LOW" | "RANDOM";

/**
 * Everything the magnifier draws, mirrored onto the Alpine component itself.
 *
 * The board-input controller is deliberately pure: it keeps `active`, `point`
 * and `placement` in closure variables and publishes them through getters.
 * Alpine's reactivity tracks property reads on ITS OWN proxies, so a getter
 * that reads a closure variable is invisible to it — `move()` mutates state no
 * effect can depend on, and every binding that dereferences the controller
 * keeps rendering the values it had at press time. Copying the readings onto a
 * reactive field after each call is what makes the magnifier follow the
 * finger; binding straight at the controller silently freezes it.
 */
export type BoardView = {
  active: boolean;
  point: BoardCoordinate | null;
  preview: BoardHit | null;
  placement: MagnifierPlacement | null;
  magnifierSize: number;
  pxPerMm: number;
};

/** One dart slot of a visit preview; `label` replaces the HIT / MISS / DART n caption (exercise previews only). */
export type PreviewSegment = {
  status: "hit" | "miss" | "value" | "empty";
  label?: string;
};

/** The dart slot a game's 3-dart strip carries: no labels, no `value` darts. */
export type GamePreviewSegment = {
  status: Exclude<PreviewSegment["status"], "value">;
};

/** One landed dart, positioned as a percentage of the board's rendered box. */
export type BoardMarker = {
  sequence: number;
  leftPercent: number;
  topPercent: number;
};

/**
 * Optional because only 501, 121, and TUOD read it — every other ruleset's
 * `$store` simply omits the field rather than declaring it always-present.
 * A per-device display preference (`checkoutHintsStore`), not gameplay data.
 */
export type CheckoutHintsStoreContext = {
  enabled: boolean;
};

/**
 * Timing hints for one bot dart, derived from the same situation state the
 * pressure model will eventually read (`08-DartBot.md` §Pacing). The page
 * honours or ignores these; `play-lifecycle.ts` owns no timer and reads no
 * clock itself.
 */
export type BotPacing = {
  preThrowMs: number;
  postThrowMs: number;
};

/**
 * What a play page hands `playRunBotVisualBoardVisit` for each dart: the
 * next simulated dart plus how long to wait around it. Kept independent of
 * `modules/dartbot/*` so `play-lifecycle.ts` never imports it — the page is
 * what wires a real thrower to this shape (this phase's last task), and a
 * test can satisfy it with a plain stub, as this file's own tests do.
 */
export type BotDartThrower = () => {
  observation: DartObservation;
  pacing: BotPacing;
};

/** The beat a bot dart's flight is in (Animations.dc.html §03). */
export type BotFlightPhase = "aim" | "fly" | "hit" | "land";

/**
 * A bot visit as the board draws it: the dart in flight (`dartIndex`,
 * `phase`, landing point as board percentages) and the darts already
 * landed this visit. Presentation only; never part of the fact log.
 */
export type BotFlight = {
  dartIndex: number;
  phase: BotFlightPhase;
  leftPercent: number;
  topPercent: number;
  landed: { leftPercent: number; topPercent: number; label: string }[];
};

/**
 * What a play page hands `playFoldBotQuickScoreVisit` for each dart: a
 * function from the scratch engine's own live `state()` (after however many
 * darts of this visit have landed so far) to the next simulated dart. The
 * scratch engine's state, never the real one, because the whole point of
 * the fold is that the real engine is never told about darts mid-visit
 * under QUICK_SCORE (`08-DartBot.md` §The Play Loop).
 */
export type BotQuickScoreThrower<TState> = (state: TState) => DartObservation;

/**
 * The result of folding a QUICK_SCORE bot visit through a scratch engine
 * (`playFoldBotQuickScoreVisit`) — the real caller's own `record()` input,
 * plus the thrown darts for the board to replay; never the scratch engine's
 * per-dart facts.
 */
export type BotQuickScoreFold = {
  totalScore: number;
  dartsThrown: number;
  darts: DartObservation[];
};

/** The DARTBOT variant of `SeatFact`, narrowed once so every bot-visit path
 * can take `botSeat.dartbot` without re-narrowing. */
export type DartbotSeat = Extract<SeatFact, { participantTypeKey: "DARTBOT" }>;

/** The store fields the MINUTES countdown reads and writes. Structural, so
 * any play store carrying these four fields can use these helpers. */
export type CountdownGame = {
  timerRemainingMs?: number | null;
  timerStartedAt?: string | null;
  timerExpired?: boolean;
  timerExpiredAtVisit?: number | null;
  timerPaused?: boolean;
};

/** The engine surface the countdown drives: expiry is the engine's own
 * completion authority, not the store's. */
export type ExpirableEngine = {
  expireTimer(closedVisits?: number): void;
  /** Closed visits at expiry, for an engine that must know them again after a reload. */
  readonly closedVisitsAtExpiry?: number | null;
};

/** The config fields the MINUTES branch reads. */
export type CountdownConfig = {
  durationType: string;
  durationValue: number | null;
};

/** The page surface a timed run's clock reads and finishes; every play context that can be timed satisfies it. */
export type TimedRunContext = {
  timer: SegmentTimer | null;
  finished: boolean;
  completionStatus: "pending" | "saving" | "succeeded" | "failed";
  engine: (ExpirableEngine & { isComplete(): boolean }) | null;
  $store: { game: CountdownGame & { configSnapshot: object | null } };
  $watch(key: "$store.game.timerExpired", callback: () => void): void;
  finishIfExpired(): Promise<void>;
  uploadAndCompleteSession(): Promise<void>;
};

/**
 * The `$store` shape every play page reads, parameterised by the game's own
 * config snapshot. Written once rather than per game: the two copies had
 * already drifted into near-identical 18-line blocks, and each new session
 * field (most recently the mode pair) had to be added to both by hand or the
 * pages disagreed about what the store holds.
 *
 * The timer fields are optional because only Score Training runs a countdown;
 * 501 never reads them.
 *
 * `configSnapshot` is seated: the session's seats live inside the snapshot the
 * engine was built from, so `$store.game.seats` and that config can never
 * disagree.
 */
export type PlayStoreContext<TConfig> = {
  game: DeviceSessionRecords & {
    rulesetVersionKey: RulesetVersionKey | null;
    sessionId: string | null;
    gameTypeKey?: string | null;
    templateRef: string | null;
    configSnapshot: Seated<TConfig> | null;
    readonly seats: readonly SeatFact[];
    captureModeKey: string | null;
    inputModeKey: string | null;
    stages: StageFact[];
    turns: TurnFact[];
    timerRemainingMs?: number | null;
    timerStartedAt?: string | null;
    timerExpired?: boolean;
    timerExpiredAtVisit?: number | null;
    timerPaused?: boolean;
    idempotencyKey?: string | null;
    loading: boolean;
    recordFacts(facts: EngineFacts): void;
    setSessionModes(modes: SessionModePair): void;
    reset(): void;
  };
  settings: {
    captureModeKey: string;
    inputModeKey: string;
  };
};

/**
 * The play-page lifecycle members every ruleset shares: the record → mirror →
 * complete cycle's loading, error and completion state, the store, the engine
 * and the reveal-then-clear timer keys. Originally the shape of the two
 * rulesets whose loop needed nothing else (D208/D209); all nine `*PlayContext`
 * types now intersect it with their own members — board input, a
 * `ScoreInputBuffer`, a checkout-hints store — rather than restating these
 * seventeen by hand (D309). `init`/`uploadAndCompleteSession` are declared
 * here because the shared functions in `play-lifecycle.ts` call back into
 * whichever concrete wrapper a page assigns to those keys; each concrete
 * context re-declares them with a bound `this`.
 */
export type PlayLifecycleContext<
  TConfig,
  TEngine extends GameEngine<DartObservation, unknown>,
  TResults,
> = {
  loading: boolean;
  error: string;
  finished: boolean;
  hasActiveSession: boolean;
  loadingReconciliation: boolean;
  reconciliationFailed: boolean;
  completionStatus: "pending" | "saving" | "succeeded" | "failed";
  completionError: string;
  playAgainError: string;
  playAgainLoading: boolean;
  playAgainStarter?: 0 | 1 | null;
  resultsSnapshot: TResults | null;
  hiddenTurnKey: string | null;
  hiddenTimer?: ReturnType<typeof setTimeout> | null;
  $store: PlayStoreContext<TConfig>;
  engine: TEngine | null;
  init(): Promise<void>;
  uploadAndCompleteSession(): Promise<void>;
};

/**
 * What `runPlayAgain`'s optional `buildOverrides` callback returns: the
 * locally-merged config snapshot for the new session (config-shaped,
 * camelCase) plus the wire-shaped (snake_case) `overrides` sent to
 * `POST /api/sessions`. Both are ruleset-specific, so the caller — not
 * `play-lifecycle.ts` — builds them; this keeps `runPlayAgain` itself
 * generic over `TConfig`. `modePair`, when given, replaces the player's
 * settings for a config only one mode pair can play.
 */
export type PlayAgainOverrides<TConfig> = {
  snapshot: TConfig;
  wire: Record<string, unknown>;
  modePair?: ModePair;
};

/**
 * `playInit`'s options. `onResumed` runs once a matched session's engine is
 * rebuilt and its facts mirrored, before `hasActiveSession` turns true (e.g.
 * to resume a countdown). `uploadIfComplete` (default `true`) controls
 * whether an engine that resumes already complete is finished and uploaded
 * straight away.
 */
export type PlayInitOptions<TConfig, TEngine> = {
  onResumed?: (engine: TEngine, config: Seated<TConfig>) => void;
  uploadIfComplete?: boolean;
};

/** One seat's own results stats, replayed from its own completed visits in
 * `turns`. `total` is that seat's final score (from `finalState`, not
 * recomputed); the rest are derived by the shared `play-visit-stats.ts`
 * helpers over that seat's own completed visits only. Score-band counts are
 * exclusive (D238, Pattern 21) — a visit increments exactly one of
 * `hundredPlus`/`oneTwentyPlus`/`oneFortyPlus`/`oneEighties`, never more
 * than one. */
export type ScoreTrainingSeatResult = {
  participantRef: string;
  sideKey: string;
  total: number;
  threeDartAverage: string;
  firstNineAverage: string;
  highestScore: number;
  hundredPlus: number;
  oneTwentyPlus: number;
  oneFortyPlus: number;
  oneEighties: number;
};

/** `winningSideKey` is score-compare (highest total) resolved by the engine; `null` for a solo session or a TIE. `status` mirrors the engine's own completion state, collapsed to just the two outcomes a finished session can report: `COMPLETE` for a solo session or a decided 1v1 match, `TIE` when both seats totalled the same score — the only way callers can tell a genuine tie apart from a solo session, since both leave `winningSideKey` `null`. `seats` has one entry per configured seat (1 for solo, 2 for 1v1), in `$store.game.seats` order. */
export type ScoreTrainingResultsSnapshot = {
  status: "COMPLETE" | "TIE";
  winningSideKey: string | null;
  seats: ScoreTrainingSeatResult[];
};

export type ScoreTrainingPlayContext = PlayLifecycleContext<
  AnyScoreTrainingSnapshot,
  ScoreTrainingEngine,
  ScoreTrainingResultsSnapshot
> & {
  scoreInput: ScoreInputBuffer;
  pendingFinishScore: number | null;
  pendingDartObservation: DartObservation | null;
  showFinishConfirm: boolean;
  botThrowing: boolean;
  botFlight: BotFlight | null;
  starterOpen: boolean;
  requestPlayAgain(): unknown;
  playAgainStarterOptions(): StarterStepOptions;
  timer: SegmentTimer | null;
  visitMarkers(this: ScoreTrainingPlayContext): BoardMarker[];
  state(this: ScoreTrainingPlayContext): ScoreTrainingState | null;
  totalScoreFor(this: ScoreTrainingPlayContext, seatRef: string): number;
  totalScore(this: ScoreTrainingPlayContext): number;
  subtitle(this: ScoreTrainingPlayContext): string;
  threeDartAverageFor(this: ScoreTrainingPlayContext, seatRef: string): string;
  dartsThrownThisLegFor(
    this: ScoreTrainingPlayContext,
    seatRef: string,
  ): number;
  previousScoreThisLegFor(
    this: ScoreTrainingPlayContext,
    seatRef: string,
  ): string;
  remainingLabel(this: ScoreTrainingPlayContext): string;
  threeDartAverage(this: ScoreTrainingPlayContext): string;
  dartsThrownThisLeg(this: ScoreTrainingPlayContext): number;
  previousScoreThisLeg(this: ScoreTrainingPlayContext): string;
  init(this: ScoreTrainingPlayContext): Promise<void>;
  retryReconciliation(this: ScoreTrainingPlayContext): Promise<void>;
  submitVisit(this: ScoreTrainingPlayContext): Promise<void>;
  confirmFinish(this: ScoreTrainingPlayContext): Promise<void>;
  cancelFinish(this: ScoreTrainingPlayContext): void;
  recordDart(
    this: ScoreTrainingPlayContext,
    observation: DartObservation,
  ): void;
  undoVisit(this: ScoreTrainingPlayContext): void;
  maybeRunBotVisit(this: ScoreTrainingPlayContext): Promise<void>;
  uploadAndCompleteSession(this: ScoreTrainingPlayContext): Promise<void>;
  resultsTitle(this: ScoreTrainingPlayContext): string;
  back(this: ScoreTrainingPlayContext): Promise<void>;
  playAgain(this: ScoreTrainingPlayContext): Promise<void>;
  abandonAndExit(this: ScoreTrainingPlayContext): Promise<void>;
  destroy(this: ScoreTrainingPlayContext): void;
};

export type TuodSeatResult = {
  participantRef: string;
  sideKey: string;
  target: number;
  checkoutPercentage: string | null;
};

/** `winningSideKey` is score-compare (highest target) resolved by the
 * engine; `null` for a solo session or a TIE. `status` mirrors the engine's
 * own completion state, collapsed to just the two outcomes a finished
 * session can report: `COMPLETE` for a solo session or a decided 1v1 match,
 * `TIE` when both seats reached the same target — the only way callers can
 * tell a genuine tie apart from a solo session, since both leave
 * `winningSideKey` `null`. `seats` has one entry per configured seat (1 for
 * solo, 2 for 1v1), in `$store.game.seats` order. */
export type TuodResultsSnapshot = {
  winningSideKey: string | null;
  status: "COMPLETE" | "TIE";
  seats: TuodSeatResult[];
};

export type TuodPlayContext = PlayLifecycleContext<
  TuodSnapshot,
  TuodEngine,
  TuodResultsSnapshot
> & {
  scoreInput: ScoreInputBuffer;
  pendingAttempt: TuodAttemptInput | null;
  pendingCheckoutScore: number | null;
  pendingDartObservation: DartObservation | null;
  dartsAtDouble: DartCount | null;
  dartsToFinish: DartCount | null;
  showDoubleConfirm: boolean;
  showFinishConfirm: boolean;
  botThrowing: boolean;
  botFlight: BotFlight | null;
  starterOpen: boolean;
  playAgainStarter: 0 | 1 | null;
  requestPlayAgain(): unknown;
  playAgainStarterOptions(): StarterStepOptions;
  $store: PlayStoreContext<TuodSnapshot> & {
    checkoutHints?: CheckoutHintsStoreContext;
  };
  timer: SegmentTimer | null;
  visitMarkers(this: TuodPlayContext): BoardMarker[];
  state(this: TuodPlayContext): TuodState | null;
  currentTargetLabelFor(this: TuodPlayContext, seatRef: string): string;
  currentTargetLabel(this: TuodPlayContext): string;
  remainingInAttemptFor(this: TuodPlayContext, seatRef: string): number;
  remainingInAttempt(this: TuodPlayContext): number;
  subtitle(this: TuodPlayContext): string;
  attemptsFor(this: TuodPlayContext, seatRef: string): number;
  attempts(this: TuodPlayContext): number;
  successFailureFor(this: TuodPlayContext, seatRef: string): string;
  successFailure(this: TuodPlayContext): string;
  checkoutHintFor(this: TuodPlayContext, seatRef: string): string;
  checkoutHint(this: TuodPlayContext): string;
  remainingLabel(this: TuodPlayContext): string;
  init(this: TuodPlayContext): Promise<void>;
  retryReconciliation(this: TuodPlayContext): Promise<void>;
  checkoutDartOptions(this: TuodPlayContext): CheckoutDartOptions;
  submitVisit(this: TuodPlayContext): Promise<void>;
  confirmDouble(this: TuodPlayContext): Promise<void>;
  cancelCheckout(this: TuodPlayContext): void;
  recordAttempt(this: TuodPlayContext, input: TuodAttemptInput): Promise<void>;
  recordDart(
    this: TuodPlayContext,
    observation: DartObservation,
  ): Promise<void>;
  commitDart(
    this: TuodPlayContext,
    observation: DartObservation,
  ): Promise<void>;
  confirmFinish(this: TuodPlayContext): Promise<void>;
  cancelFinish(this: TuodPlayContext): void;
  undoVisit(this: TuodPlayContext): void;
  maybeRunBotVisit(this: TuodPlayContext): Promise<void>;
  uploadAndCompleteSession(this: TuodPlayContext): Promise<void>;
  resultsTitle(this: TuodPlayContext): string;
  back(this: TuodPlayContext): Promise<void>;
  playAgain(this: TuodPlayContext): Promise<void>;
  abandonAndExit(this: TuodPlayContext): Promise<void>;
  destroy(this: TuodPlayContext): void;
};

export type ScoreTrainingSetupContext = SetupSessionContext & {
  presets: ConfigurationPresetData[];
  durationType: ScoreTrainingDurationType;
  durationValue: number | string | null;
  variant: ScoreTrainingVariant;
  targetOn: boolean;
  targetScore: number | string | null;
  $watch(
    key: "durationType",
    callback: (value: ScoreTrainingDurationType) => void,
  ): void;
  $watch(key: "variant", callback: (value: ScoreTrainingVariant) => void): void;
  selectVariant(this: ScoreTrainingSetupContext): void;
  startHint(this: ScoreTrainingSetupContext): string | null;
  canStart(this: ScoreTrainingSetupContext): boolean;
  isTimed(this: ScoreTrainingSetupContext): boolean;
  canSetTarget(this: ScoreTrainingSetupContext): boolean;
  init(this: ScoreTrainingSetupContext): Promise<void>;
  selectMode(
    this: ScoreTrainingSetupContext,
    type: ScoreTrainingDurationType,
  ): void;
  presetForMode(
    this: ScoreTrainingSetupContext,
    type: ScoreTrainingDurationType,
  ): ConfigurationPresetData | undefined;
  addGuest(this: ScoreTrainingSetupContext): void;
  addBot(this: ScoreTrainingSetupContext): void;
  forceRoundsIfGuested(this: ScoreTrainingSetupContext): void;
  start(this: ScoreTrainingSetupContext): Promise<void>;
};

export type FiveOhOneStartingScoreOption = "301" | "501" | "701" | "CUSTOM";

export type FiveOhOneSetupContext = SetupSessionContext & {
  presets: ConfigurationPresetData[];
  startingScoreOption: FiveOhOneStartingScoreOption;
  startingScoreValue: number | string | null;
  scoreClampNotice: string;
  matchMode: "FIRST_TO" | "BEST_OF";
  matchUnit: "LEGS" | "SETS";
  legsToWin: number | string | null;
  legsPerSetMode: "FIRST_TO" | "BEST_OF";
  legsPerSet: number | string | null;
  winByTwo: boolean;
  marginScope: "EVERY_SET" | "DECIDING_SET";
  cap: number | string | null;
  autoCap: number | null;
  checkIn: X01InRule;
  checkOut: X01OutRule;
  speedOn: boolean;
  speedMinutes: number | string | null;
  speedLocked(): boolean;
  capMin(): number;
  syncCap(): void;
  legsPlayedNotice(): string;
  legsPerSetPlayedNotice(): string;
  init(this: FiveOhOneSetupContext): Promise<void>;
  basePreset(this: FiveOhOneSetupContext): ConfigurationPresetData | undefined;
  addGuest(this: FiveOhOneSetupContext): void;
  addBot(this: FiveOhOneSetupContext): void;
  start(this: FiveOhOneSetupContext): Promise<void>;
};

/**
 * The setup-page contract every preset-driven game shares. Five games declare
 * exactly this shape (Bob's 27, Shanghai, Around the Clock, and — plus
 * an `orderMode` field — Singles and Doubles Training), which is why
 * `createPresetSetupController` can serve all five from one implementation.
 *
 * `501`, Score Training, TUOD, and 121 (V2 onward) deliberately keep
 * hand-written contexts: each has its own pre-steps (preset selection, leg
 * counts, a clamped custom starting score or duration value), so routing them
 * through the factory would need one hook per branch. They still end in
 * `startPresetSession`, as the factory's `start` does. See
 * `docs/architecture/07-Frontend/09-Adding-A-Game.md`.
 *
 * The `this` parameters name this base type rather than a self-type
 * parameter: `type X = PresetSetupContext<X>` is rejected by TypeScript
 * (TS2456, circular type alias), and the `interface X extends …` form that
 * would compile may not live in `types.ts` (D103 — interfaces raise through
 * the parallel `interfaces.ts` chain). No method body needs the concrete
 * type; only `configOverrides` does, and it takes it as a generic parameter.
 */
export type PresetSetupContext = SetupSessionContext & {
  settings?: object;
  presets: ConfigurationPresetData[];
  init(this: PresetSetupContext): Promise<void>;
  addGuest(this: PresetSetupContext): void;
  addBot(this: PresetSetupContext): void;
  start(this: PresetSetupContext): Promise<void>;
};

/**
 * What `createPresetSetupController` needs to know about one game. Everything
 * here is a fact about the game and nothing here is a behaviour switch — the
 * exception, `configOverrides`, exists because Singles Training, Doubles
 * Training, and Shanghai (V2's difficulty toggle) each inject one player-
 * chosen field into both the config snapshot and the create-session
 * overrides; nothing else among the games still on this controller deviates
 * at all.
 *
 * `settings` are the game's settings with the values a new setup starts on,
 * keyed as in the play snapshot: the controller keeps a copy as
 * `settings`, which the form's controls write to, and sends every one of
 * them as an override.
 *
 * `label` is not derived from a key. The shipped copy reads `Bob's 27`, not
 * `BOBS27`, and a derivation would silently reword a user-visible message.
 */
export type PresetSetupControllerOptions<Ctx extends PresetSetupContext> = {
  gameTypeKey: string;
  rulesetVersionKey: RulesetVersionKey | ((ctx: Ctx) => RulesetVersionKey);
  playHref: string;
  label: string;
  settings?: object;
  configOverrides?: (ctx: Ctx) => Record<string, unknown> | undefined;
};

/** Setup of a seated game with settings: Start needs its guests seated. */
type SettingsSetupContext<TSettings extends object> = GotchaSetupContext & {
  settings: TSettings;
};

export type Bobs27SetupContext = PresetSetupContext & {
  mode: "CLASSIC" | "EASY";
};
/** Setup of a marks game with a timed version: the solo format and its minutes. */
export type TimedMarksSetupContext = PresetSetupContext & {
  durationType: "UNTIMED" | "MINUTES";
  durationValue: number | string | null;
};

export type CricketSetupContext = TimedMarksSetupContext;
export type TacticsSetupContext = TimedMarksSetupContext;

export type MickeyMouseSetupContext = PresetSetupContext;

/** Bull 500 setup: one seat, the target, live number and clock. */
export type Bull500SetupContext = PresetSetupContext & {
  settings: typeof BULL_500_DEFAULTS;
  durationType: Bull500V2Snapshot["durationType"];
  durationValue: number | string | null;
};

/** A seated game's setup: Start needs a guest seated (the setup screens seat one guest). */
export type GotchaSetupContext = PresetSetupContext & {
  canStart(): boolean;
};

/** Overs setup: the lives and the direction; Start needs a guest seated. */
export type OversSetupContext = SettingsSetupContext<OversV2Snapshot>;

/** Knockout setup: the strikes, the equal-score rule and the target rule; Start needs two or three guests seated (three or four seats). */
export type KnockoutSetupContext = SettingsSetupContext<KnockoutV2Snapshot>;

/** High and Low setup: the lives and the equal-score rule; Start needs one to three guests seated (two to four seats). */
export type HighAndLowSetupContext = SettingsSetupContext<HighAndLowV2Snapshot>;

/** Shoot Out setup: whether the bull is in play; Start needs one to three guests seated (two to four seats). */
export type ShootOutSetupContext = SettingsSetupContext<ShootOutV2Snapshot>;

/** Scram setup: the targets, the marks to close and the closing order; Start needs a guest seated. */
export type ScramSetupContext = SettingsSetupContext<ScramV2Snapshot>;

/** Steeplechase setup: the fences, the clearing single, the visits per number and the finish; Start needs one to three guests seated (two to four seats). */
export type SteeplechaseSetupContext =
  SettingsSetupContext<SteeplechaseV2Snapshot>;

/** Mulligan setup: the six numbers in closing order, all different; Start needs one to three guests seated (two to four seats). */
export type MulliganSetupContext = SettingsSetupContext<
  typeof MULLIGAN_DEFAULTS
> & {
  numbers: number[];
  numbersValid(): boolean;
};

/** Bingo Darts setup: Start needs one to three guests seated (two to four seats); the cards are dealt at Start. */
export type BingoDartsSetupContext = SettingsSetupContext<
  typeof BINGO_DARTS_DEFAULTS
> & {
  cardDeal: "DIFFERENT" | "SAME";
  cardSize: number;
  cardLimit(): number;
};

/** Shove Ha'penny setup: the beds and the surplus rule; Start needs a guest seated. */
export type ShoveHapennySetupContext =
  SettingsSetupContext<ShoveHapennyV2Snapshot>;

/** Noughts and Crosses setup: the grid; Start needs a guest seated. */
export type NoughtsAndCrossesSetupContext =
  SettingsSetupContext<NoughtsAndCrossesV2Snapshot>;

/** Bowls Darts setup: the target score and how an end scores; Start needs exactly one guest seated, in setup order. */
export type BowlsDartsSetupContext = SettingsSetupContext<BowlsDartsV2Snapshot>;

/** Lawn Darts setup: the exact total that wins; Start needs exactly one guest seated, in setup order. */
export type LawnDartsSetupContext = SettingsSetupContext<LawnDartsV2Snapshot>;

/** Snooker Darts setup: the reds of the frame; Start needs exactly one guest seated, in setup order. */
export type SnookerDartsSetupContext =
  SettingsSetupContext<SnookerDartsV2Snapshot>;

/** Battleship Darts setup: the fleet; Start needs a guest seated. */
export type BattleshipDartsSetupContext =
  SettingsSetupContext<BattleshipDartsV2Snapshot>;

/** Neighbours setup: solo or up to three guests, in setup order, and the bulls rule. */
export type NeighboursSetupContext = SettingsSetupContext<NeighboursV2Snapshot>;

/** Tennis Darts and Aces setup: the match length, and in Tennis Darts whether an Ace wins the point; Start needs exactly one guest seated, in setup order. */
export type TennisDartsSetupContext = SettingsSetupContext<
  typeof TENNIS_DARTS_DEFAULTS
> & {
  sets: string;
};

/** Blackjack Darts setup: Start needs one to three guests seated (two to four seats) and a round count. */
export type BlackjackDartsSetupContext =
  SettingsSetupContext<BlackjackDartsV2Snapshot>;

/** Poker Darts setup: Start needs one to three guests seated (two to four seats) and a round count (1–20). */
export type PokerDartsSetupContext = GotchaSetupContext & {
  rounds: number;
};

/** Indy 500 setup: Start needs a guest seated (two to four seats); the pit stop is `BULL` or a double's number as its select writes it. */
export type Indy500SetupContext = SettingsSetupContext<{
  target: Indy500V2Snapshot["target"];
  pitStop: string;
}>;

/** Which targets a Singles Training run plays: 1..20 with or without BULL. */
export type SinglesTargetSet = SinglesV4Snapshot["targetSet"];

/** Every Singles Training config the play page can hold, one per ruleset version. */
export type SinglesConfigSnapshot =
  | SinglesSnapshot
  | SinglesV2Snapshot
  | SinglesV3Snapshot
  | SinglesV4Snapshot
  | SinglesV5Snapshot;

export type SinglesTrainingSetupContext = PresetSetupContext & {
  orderMode: TargetOrderMode;
  targetSet: SinglesTargetSet;
  difficulty: SinglesV4Snapshot["difficulty"];
  scoringMode: SinglesV4Snapshot["scoringMode"];
  durationType: "UNTIMED" | SinglesV5Snapshot["durationType"];
  durationValue: number | string | null;
};

/** One seat's own results stats, replayed from its own completed visits in
 * `turns`. `legsWon` comes from `state().sides`, never counted from
 * `turns` directly — a stage exists per leg *played*, not per leg *won*.
 * `checkoutPercentage` is `null` for a QUICK_SCORE session (Checkout %
 * cannot be computed without per-dart data,
 * `05-Database/06-Spec/04-Runtime-Layer.md`); for VISUAL_BOARD it classifies
 * every dart against the double its remaining score needed
 * (`modules/game/double-attempt.module.ts`), formatted by
 * `checkoutPercentageDisplay` (Pattern 20). Score-band counts are exclusive
 * (D238/D242, Pattern 21) — a visit increments exactly one of
 * `sixtyPlus`/`hundredPlus`/`oneTwentyPlus`/`oneFortyPlus`/`oneEighties`,
 * never more than one. */
export type FiveOhOneSeatResult = {
  participantRef: string;
  sideKey: string;
  legsWon: number;
  threeDartAverage: string;
  checkoutPercentage: string | null;
  sixtyPlus: number;
  hundredPlus: number;
  oneTwentyPlus: number;
  oneFortyPlus: number;
  oneEighties: number;
  bestLeg: string;
  averageDartsPerLeg: string;
};

/** `winningSideKey` is `null` for a solo session — 501 has no tie outcome
 * (double-out racing to a fixed leg count always decides a winner), unlike
 * Score Training's fixed-rounds format. `seats` has one entry per
 * configured seat (1 for solo, 2 for 1v1), in `$store.game.seats` order.
 * `isSpeed` marks a Speed 501 session. */
export type FiveOhOneResultsSnapshot = {
  isSpeed: boolean;
  winningSideKey: string | null;
  legBarCount: number;
  setScore: string;
  setLegScores: string;
  seats: FiveOhOneSeatResult[];
};

export type FiveOhOnePlayContext = PlayLifecycleContext<
  FiveOhOneAnySnapshot,
  FiveOhOneEngine,
  FiveOhOneResultsSnapshot
> & {
  scoreInput: ScoreInputBuffer;
  pendingCheckoutScore: number | null;
  dartsAtDouble: DartCount | null;
  dartsToFinish: DartCount | null;
  pendingDartObservation: DartObservation | null;
  showDoubleConfirm: boolean;
  showMatchFinishConfirm: boolean;
  botThrowing: boolean;
  botFlight: BotFlight | null;
  starterOpen: boolean;
  playAgainStarter: 0 | 1 | null;
  requestPlayAgain(): unknown;
  playAgainStarterOptions(): StarterStepOptions;
  $store: PlayStoreContext<FiveOhOneAnySnapshot> & {
    checkoutHints?: CheckoutHintsStoreContext;
  };
  timer: SegmentTimer | null;
  visitMarkers(this: FiveOhOnePlayContext): BoardMarker[];
  turnsInCurrentLeg(this: FiveOhOnePlayContext): TurnFact[];
  state(this: FiveOhOnePlayContext): FiveOhOneState | null;
  remainingScoreFor(this: FiveOhOnePlayContext, seatRef: string): number;
  remainingScore(this: FiveOhOnePlayContext): number;
  checkoutHintFor(this: FiveOhOnePlayContext, seatRef: string): string;
  checkoutHint(this: FiveOhOnePlayContext): string;
  needsOpening(this: FiveOhOnePlayContext): boolean;
  openingHint(this: FiveOhOnePlayContext): string;
  isSpeed(this: FiveOhOnePlayContext): boolean;
  isMasterOut(this: FiveOhOnePlayContext): boolean;
  remainingLabel(this: FiveOhOnePlayContext): string;
  dartsThrownThisLegFor(this: FiveOhOnePlayContext, seatRef: string): number;
  dartsThrownThisLeg(this: FiveOhOnePlayContext): number;
  averageFor(this: FiveOhOnePlayContext, seatRef: string): string;
  average(this: FiveOhOnePlayContext): string;
  subtitle(this: FiveOhOnePlayContext): string;
  legsToWin(this: FiveOhOnePlayContext): number;
  setsTally(this: FiveOhOnePlayContext): string;
  previousScoreFor(this: FiveOhOnePlayContext, seatRef: string): string;
  previousScore(this: FiveOhOnePlayContext): string;
  legsWonFor(this: FiveOhOnePlayContext, seatRef: string): number;
  checkoutDartOptions(this: FiveOhOnePlayContext): CheckoutDartOptions;
  init(this: FiveOhOnePlayContext): Promise<void>;
  retryReconciliation(this: FiveOhOnePlayContext): Promise<void>;
  submitVisit(this: FiveOhOnePlayContext): Promise<void>;
  confirmDouble(this: FiveOhOnePlayContext): Promise<void>;
  cancelCheckout(this: FiveOhOnePlayContext): void;
  confirmMatchFinish(this: FiveOhOnePlayContext): Promise<void>;
  cancelMatchFinish(this: FiveOhOnePlayContext): void;
  recordVisit(
    this: FiveOhOnePlayContext,
    score: number,
    finishedOnDouble: boolean,
  ): Promise<void>;
  recordDart(
    this: FiveOhOnePlayContext,
    observation: DartObservation,
  ): Promise<void>;
  commitDart(
    this: FiveOhOnePlayContext,
    observation: DartObservation,
  ): Promise<void>;
  undoVisit(this: FiveOhOnePlayContext): void;
  maybeRunBotVisit(this: FiveOhOnePlayContext): Promise<void>;
  uploadAndCompleteSession(this: FiveOhOnePlayContext): Promise<void>;
  resultsTitle(this: FiveOhOnePlayContext): string;
  back(this: FiveOhOnePlayContext): Promise<void>;
  playAgain(this: FiveOhOnePlayContext): Promise<void>;
  abandonAndExit(this: FiveOhOnePlayContext): Promise<void>;
  destroy(this: FiveOhOnePlayContext): void;
  togglePause(this: FiveOhOnePlayContext): void;
};

/** `target` is each seat's own current ladder position at completion. */
export type OneTwentyOneSeatResult = {
  participantRef: string;
  sideKey: string;
  target: number;
  visits: number;
  average: number;
  checkoutPercentage: string | null;
};

/** `attempt` is 1-indexed: which attempt at the winning target succeeded —
 * always the attempt whose 3rd-or-earlier visit checked out at 170.
 * `status` is `"WON"` only for a genuine cap-170 checkout; a ROUNDS/MINUTES
 * session that stopped without reaching the cap reports `"COMPLETE"`. `seats`
 * has one entry per configured seat (1 for solo, 2 for 1v1), in
 * `$store.game.seats` order. */
export type OneTwentyOneResultsSnapshot = {
  target: number;
  status: "WON" | "COMPLETE";
  winningSideKey: string | null;
  seats: OneTwentyOneSeatResult[];
};

export type OneTwentyOnePlayContext = PlayLifecycleContext<
  OneTwentyOneSnapshot | OneTwentyOneV2Snapshot | OneTwentyOneV3Snapshot,
  OneTwentyOneEngine,
  OneTwentyOneResultsSnapshot
> & {
  scoreInput: ScoreInputBuffer;
  pendingCheckoutScore: number | null;
  dartsAtDouble: DartCount | null;
  dartsToFinish: DartCount | null;
  pendingDartObservation: DartObservation | null;
  showDoubleConfirm: boolean;
  showSessionFinishConfirm: boolean;
  botThrowing: boolean;
  botFlight: BotFlight | null;
  starterOpen: boolean;
  playAgainStarter: 0 | 1 | null;
  requestPlayAgain(): unknown;
  playAgainStarterOptions(): StarterStepOptions;
  $store: PlayStoreContext<
    OneTwentyOneSnapshot | OneTwentyOneV2Snapshot | OneTwentyOneV3Snapshot
  > & {
    checkoutHints?: CheckoutHintsStoreContext;
  };
  timer: SegmentTimer | null;
  visitMarkers(this: OneTwentyOnePlayContext): BoardMarker[];
  state(this: OneTwentyOnePlayContext): OneTwentyOneState | null;
  remainingInAttemptFor(this: OneTwentyOnePlayContext, seatRef: string): number;
  remainingInAttempt(this: OneTwentyOnePlayContext): number;
  currentTargetLabelFor(this: OneTwentyOnePlayContext, seatRef: string): string;
  currentTargetLabel(this: OneTwentyOnePlayContext): string;
  checkoutHintFor(this: OneTwentyOnePlayContext, seatRef: string): string;
  checkoutHint(this: OneTwentyOnePlayContext): string;
  dartsThisAttemptFor(this: OneTwentyOnePlayContext, seatRef: string): number;
  dartsThisAttempt(this: OneTwentyOnePlayContext): number;
  subtitle(this: OneTwentyOnePlayContext): string;
  visitsThisAttemptFor(this: OneTwentyOnePlayContext, seatRef: string): number;
  visitsThisAttempt(this: OneTwentyOnePlayContext): number;
  visitsPerAttempt(this: OneTwentyOnePlayContext): number;
  remainingLabel(this: OneTwentyOnePlayContext): string;
  init(this: OneTwentyOnePlayContext): Promise<void>;
  retryReconciliation(this: OneTwentyOnePlayContext): Promise<void>;
  submitVisit(this: OneTwentyOnePlayContext): Promise<void>;
  confirmDouble(this: OneTwentyOnePlayContext): Promise<void>;
  cancelCheckout(this: OneTwentyOnePlayContext): void;
  confirmSessionFinish(this: OneTwentyOnePlayContext): Promise<void>;
  cancelSessionFinish(this: OneTwentyOnePlayContext): void;
  checkoutDartOptions(this: OneTwentyOnePlayContext): CheckoutDartOptions;
  recordVisit(
    this: OneTwentyOnePlayContext,
    score: number,
    finishedOnDouble: boolean,
  ): Promise<void>;
  recordDart(
    this: OneTwentyOnePlayContext,
    observation: DartObservation,
  ): Promise<void>;
  commitDart(
    this: OneTwentyOnePlayContext,
    observation: DartObservation,
  ): Promise<void>;
  undoVisit(this: OneTwentyOnePlayContext): void;
  maybeRunBotVisit(this: OneTwentyOnePlayContext): Promise<void>;
  uploadAndCompleteSession(this: OneTwentyOnePlayContext): Promise<void>;
  resultsTitle(this: OneTwentyOnePlayContext): string;
  back(this: OneTwentyOnePlayContext): Promise<void>;
  playAgain(this: OneTwentyOnePlayContext): Promise<void>;
  abandonAndExit(this: OneTwentyOnePlayContext): Promise<void>;
  destroy(this: OneTwentyOnePlayContext): void;
  togglePause(this: OneTwentyOnePlayContext): void;
};

/** One dart slot in Bob's 27's shared visit preview — a resolved hit/miss mark, or a not-yet-thrown placeholder. */
export type Bobs27PreviewSegment = { status: "hit" | "miss" | "empty" };

export type Bobs27SeatResult = {
  participantRef: string;
  sideKey: string;
  score: number;
  darts: number;
  doubleHitRate: string;
  highestNumberReached: string;
};

/** `status` mirrors the match-level `Bobs27State.status`, not any one seat's
 * own per-seat status — a seat that wins because its opponent busted first
 * never itself transitions to `"WON"`, so match-level status is the only
 * correct source for this field in a 1v1 session. `seats` has one entry per
 * configured seat (1 for solo, 2 for 1v1), in `$store.game.seats` order. */
export type Bobs27ResultsSnapshot = {
  status: "WON" | "LOST" | "COMPLETE" | "TIE";
  winningSideKey: string | null;
  seats: Bobs27SeatResult[];
};

export type Bobs27PlayContext = PlayLifecycleContext<
  Bobs27Snapshot,
  Bobs27Engine,
  Bobs27ResultsSnapshot
> & {
  botThrowing: boolean;
  botFlight: BotFlight | null;
  starterOpen: boolean;
  playAgainStarter: 0 | 1 | null;
  requestPlayAgain(): unknown;
  playAgainStarterOptions(): StarterStepOptions;
  timer: SegmentTimer | null;
  $watch(key: "$store.game.timerExpired", callback: () => void): void;
  isTimed(this: Bobs27PlayContext): boolean;
  remainingLabel(this: Bobs27PlayContext): string;
  finishIfExpired(this: Bobs27PlayContext): Promise<void>;
  togglePause(this: Bobs27PlayContext): void;
  destroy(this: Bobs27PlayContext): void;
  visitMarkers(this: Bobs27PlayContext): BoardMarker[];
  state(this: Bobs27PlayContext): Bobs27State | null;
  subtitle(this: Bobs27PlayContext): string;
  currentTargetLabelFor(this: Bobs27PlayContext, seatRef: string): string;
  currentTargetLabel(this: Bobs27PlayContext): string;
  currentScoreFor(this: Bobs27PlayContext, seatRef: string): string;
  currentScore(this: Bobs27PlayContext): string;
  previewSegments(this: Bobs27PlayContext): Bobs27PreviewSegment[];
  init(this: Bobs27PlayContext): Promise<void>;
  retryReconciliation(this: Bobs27PlayContext): Promise<void>;
  recordTap(this: Bobs27PlayContext, hit: boolean): Promise<void>;
  recordDart(
    this: Bobs27PlayContext,
    observation: DartObservation,
  ): Promise<void>;
  commitDart(
    this: Bobs27PlayContext,
    observation: DartObservation,
  ): Promise<void>;
  maybeRunBotVisit(this: Bobs27PlayContext): Promise<void>;
  undoVisit(this: Bobs27PlayContext): Promise<void>;
  uploadAndCompleteSession(this: Bobs27PlayContext): Promise<void>;
  resultsTitle(this: Bobs27PlayContext): string;
  back(this: Bobs27PlayContext): Promise<void>;
  playAgain(this: Bobs27PlayContext): Promise<void>;
  abandonAndExit(this: Bobs27PlayContext): Promise<void>;
};

/** The ring the Cricket recreational input applies to the next objective tap. */
/** The ring a marks game's recreational input applies to the next number tap. */
export type MarksRing = "SINGLE" | "DOUBLE" | "TREBLE";

export type CricketRing = MarksRing;

/** One row of the Cricket play board. */
export type CricketObjectiveRow = MarksObjectiveRow<number>;

export type CricketSeatResult = {
  participantRef: string;
  sideKey: string;
  darts: number;
  marksPerRound: string;
  trebles: number;
  points: number;
  dartsToClose: (number | null)[];
} & Partial<Pick<MarksRunsResult, "runs" | "bestRun">>;

/** What a marks seat's results add, or replace, when it played against the clock. */
export type MarksRunsResult = {
  runs: number;
  bestRun: number | null;
  darts: number;
  trebles: number;
  dartsToClose: (number | null)[];
};

/** A marks play page's countdown: its timer, the store flag it watches and the finish it triggers. */
export type TimedMarksClock = Pick<
  TimedRunContext,
  "timer" | "$watch" | "finishIfExpired"
>;

/** What the timed marks helpers need of a play page. */
export type TimedMarksPlayContext<
  TEngine extends GameEngine<DartObservation, unknown> = GameEngine<
    DartObservation,
    unknown
  >,
> = PlayLifecycleContext<object, TEngine, unknown> &
  TimedMarksClock & {
    recordDart(observation: DartObservation): Promise<void>;
    commitDart(observation: DartObservation): Promise<void>;
  };

export type CricketResultsSnapshot = {
  status: "COMPLETE";
  winningSideKey: string | null;
  seats: CricketSeatResult[];
};

export type CricketPlayContext = PlayLifecycleContext<
  CricketSnapshot | MarksTimedSnapshot,
  CricketEngine,
  CricketResultsSnapshot
> &
  TimedMarksClock & {
    ring: CricketRing;
    isTimed(this: CricketPlayContext): boolean;
    remainingLabel(this: CricketPlayContext): string;
    starterOpen: boolean;
    playAgainStarter: 0 | 1 | null;
    requestPlayAgain(): unknown;
    playAgainStarterOptions(): StarterStepOptions;
    botThrowing: boolean;
    botFlight: BotFlight | null;
    maybeRunBotVisit(this: CricketPlayContext): Promise<void>;
    visitMarkers(this: CricketPlayContext): BoardMarker[];
    state(this: CricketPlayContext): CricketState | null;
    subtitle(this: CricketPlayContext): string;
    objectiveRowsFor(
      this: CricketPlayContext,
      ref: string | undefined,
    ): CricketObjectiveRow[];
    pointsFor(this: CricketPlayContext, ref: string | undefined): string;
    closedCountFor(this: CricketPlayContext, ref: string | undefined): string;
    dartsThrownFor(this: CricketPlayContext, ref: string | undefined): string;
    dartsThrown(this: CricketPlayContext): string;
    previewSegments(this: CricketPlayContext): Bobs27PreviewSegment[];
    init(this: CricketPlayContext): Promise<void>;
    retryReconciliation(this: CricketPlayContext): Promise<void>;
    setRing(this: CricketPlayContext, ring: CricketRing): void;
    recordObjective(this: CricketPlayContext, objective: number): Promise<void>;
    recordMiss(this: CricketPlayContext): Promise<void>;
    recordDart(
      this: CricketPlayContext,
      observation: DartObservation,
    ): Promise<void>;
    commitDart(
      this: CricketPlayContext,
      observation: DartObservation,
    ): Promise<void>;
    undoVisit(this: CricketPlayContext): Promise<void>;
    uploadAndCompleteSession(this: CricketPlayContext): Promise<void>;
    resultsTitle(this: CricketPlayContext): string;
    back(this: CricketPlayContext): Promise<void>;
    playAgain(this: CricketPlayContext): Promise<void>;
    abandonAndExit(this: CricketPlayContext): Promise<void>;
  };

/** The ring the Tactics recreational input applies to the next number tap. */
export type TacticsRing = MarksRing;

/** One button of the Tactics tap grid: a board number and its label. */
export type TacticsTapTarget = { number: number; label: string };

/** One row of a marks game's play board. */
export type MarksObjectiveRow<TObjective> = {
  label: string;
  objective: TObjective;
  marks: number;
  closed: boolean;
  opponentMarks: number | null;
  scoring: boolean;
  dead: boolean;
};

/** One row of the Tactics play board. */
export type TacticsObjectiveRow = MarksObjectiveRow<TacticsObjective>;

export type TacticsSeatResult = {
  participantRef: string;
  sideKey: string;
  darts: number;
  marksPerRound: string;
  bulls: number;
  points: number;
  dartsToClose: (number | null)[];
} & Partial<Pick<MarksRunsResult, "runs" | "bestRun">>;

export type TacticsResultsSnapshot = {
  status: "COMPLETE";
  winningSideKey: string | null;
  seats: TacticsSeatResult[];
};

export type TacticsPlayContext = PlayLifecycleContext<
  TacticsSnapshot | MarksTimedSnapshot,
  TacticsEngine,
  TacticsResultsSnapshot
> &
  TimedMarksClock & {
    ring: TacticsRing;
    isTimed(this: TacticsPlayContext): boolean;
    remainingLabel(this: TacticsPlayContext): string;
    starterOpen: boolean;
    playAgainStarter: 0 | 1 | null;
    requestPlayAgain(): unknown;
    playAgainStarterOptions(): StarterStepOptions;
    visitMarkers(this: TacticsPlayContext): BoardMarker[];
    state(this: TacticsPlayContext): TacticsState | null;
    subtitle(this: TacticsPlayContext): string;
    objectiveRowsFor(
      this: TacticsPlayContext,
      ref: string | undefined,
    ): TacticsObjectiveRow[];
    pointsFor(this: TacticsPlayContext, ref: string | undefined): string;
    closedCountFor(this: TacticsPlayContext, ref: string | undefined): string;
    dartsThrownFor(this: TacticsPlayContext, ref: string | undefined): string;
    dartsThrown(this: TacticsPlayContext): string;
    previewSegments(this: TacticsPlayContext): Bobs27PreviewSegment[];
    init(this: TacticsPlayContext): Promise<void>;
    retryReconciliation(this: TacticsPlayContext): Promise<void>;
    setRing(this: TacticsPlayContext, ring: TacticsRing): void;
    recordTarget(this: TacticsPlayContext, number: number): Promise<void>;
    tapTargets(this: TacticsPlayContext): TacticsTapTarget[];
    recordMiss(this: TacticsPlayContext): Promise<void>;
    recordDart(
      this: TacticsPlayContext,
      observation: DartObservation,
    ): Promise<void>;
    commitDart(
      this: TacticsPlayContext,
      observation: DartObservation,
    ): Promise<void>;
    undoVisit(this: TacticsPlayContext): Promise<void>;
    uploadAndCompleteSession(this: TacticsPlayContext): Promise<void>;
    resultsTitle(this: TacticsPlayContext): string;
    back(this: TacticsPlayContext): Promise<void>;
    playAgain(this: TacticsPlayContext): Promise<void>;
    abandonAndExit(this: TacticsPlayContext): Promise<void>;
  };

/** The ring the Mickey Mouse recreational input applies to the next number tap. */
export type MickeyMouseRing = MarksRing;

/** One button of the Mickey Mouse tap grid: a board number and its label. */
export type MickeyMouseTapTarget = TacticsTapTarget;

/** One row of the Mickey Mouse play board. */
export type MickeyMouseObjectiveRow = MarksObjectiveRow<MickeyMouseObjective>;

export type MickeyMouseSeatResult = {
  participantRef: string;
  sideKey: string;
  darts: number;
  marksPerRound: string;
  bulls: number;
  points: number;
  dartsToClose: (number | null)[];
};

export type MickeyMouseResultsSnapshot = {
  status: "COMPLETE";
  winningSideKey: string | null;
  seats: MickeyMouseSeatResult[];
};

export type MickeyMousePlayContext = PlayLifecycleContext<
  MickeyMouseSnapshot,
  MickeyMouseEngine,
  MickeyMouseResultsSnapshot
> & {
  ring: MickeyMouseRing;
  starterOpen: boolean;
  playAgainStarter: 0 | 1 | null;
  requestPlayAgain(): unknown;
  playAgainStarterOptions(): StarterStepOptions;
  visitMarkers(this: MickeyMousePlayContext): BoardMarker[];
  state(this: MickeyMousePlayContext): MickeyMouseState | null;
  subtitle(this: MickeyMousePlayContext): string;
  objectiveRowsFor(
    this: MickeyMousePlayContext,
    ref: string | undefined,
  ): MickeyMouseObjectiveRow[];
  pointsFor(this: MickeyMousePlayContext, ref: string | undefined): string;
  closedCountFor(this: MickeyMousePlayContext, ref: string | undefined): string;
  dartsThrownFor(this: MickeyMousePlayContext, ref: string | undefined): string;
  dartsThrown(this: MickeyMousePlayContext): string;
  previewSegments(this: MickeyMousePlayContext): Bobs27PreviewSegment[];
  init(this: MickeyMousePlayContext): Promise<void>;
  retryReconciliation(this: MickeyMousePlayContext): Promise<void>;
  setRing(this: MickeyMousePlayContext, ring: MickeyMouseRing): void;
  recordTarget(this: MickeyMousePlayContext, number: number): Promise<void>;
  tapTargets(this: MickeyMousePlayContext): MickeyMouseTapTarget[];
  recordMiss(this: MickeyMousePlayContext): Promise<void>;
  recordDart(
    this: MickeyMousePlayContext,
    observation: DartObservation,
  ): Promise<void>;
  commitDart(
    this: MickeyMousePlayContext,
    observation: DartObservation,
  ): Promise<void>;
  undoVisit(this: MickeyMousePlayContext): Promise<void>;
  uploadAndCompleteSession(this: MickeyMousePlayContext): Promise<void>;
  resultsTitle(this: MickeyMousePlayContext): string;
  back(this: MickeyMousePlayContext): Promise<void>;
  playAgain(this: MickeyMousePlayContext): Promise<void>;
  abandonAndExit(this: MickeyMousePlayContext): Promise<void>;
};

export type BaseballSetupContext = PresetSetupContext & {
  durationType: "UNTIMED" | "MINUTES";
  durationValue: number | null;
  isTimed(): boolean;
};

/** One seat's results: total runs, hits on the inning's number over darts thrown, the best inning (1-indexed, null with no runs) and runs per inning. */
export type BaseballSeatResult = {
  participantRef: string;
  sideKey: string;
  runs: number;
  accuracy: string;
  bestInning: number | null;
  runsPerInning: number[];
  /** A timed session only: finished games, the best of them (null before one finishes) and every game's runs and darts. */
  gamesCompleted?: number;
  bestGame?: number | null;
  totalRuns?: number;
  totalDarts?: number;
};

export type BaseballResultsSnapshot = {
  status: "COMPLETE" | "TIE";
  winningSideKey: string | null;
  seats: BaseballSeatResult[];
};

export type BaseballPlayContext = PlayLifecycleContext<
  BaseballSnapshot | BaseballV2Snapshot,
  BaseballEngine,
  BaseballResultsSnapshot
> & {
  timer: SegmentTimer | null;
  $watch(key: "$store.game.timerExpired", callback: () => void): void;
  finishIfExpired(): Promise<void>;
  remainingLabel(): string;
  destroy(): void;
  isTimed(this: BaseballPlayContext): boolean;
  bestGameFor(this: BaseballPlayContext, seatRef: string): string;
  bestGame(this: BaseballPlayContext): string;
  starterOpen: boolean;
  playAgainStarter: 0 | 1 | null;
  requestPlayAgain(): unknown;
  playAgainStarterOptions(): StarterStepOptions;
  visitMarkers(this: BaseballPlayContext): BoardMarker[];
  recordDart(
    this: BaseballPlayContext,
    observation: DartObservation,
  ): Promise<void>;
  state(this: BaseballPlayContext): BaseballState | null;
  subtitle(this: BaseballPlayContext): string;
  currentTargetLabelFor(this: BaseballPlayContext, seatRef: string): string;
  currentTargetLabel(this: BaseballPlayContext): string;
  inningLabelFor(this: BaseballPlayContext, seatRef: string): string;
  inningLabel(this: BaseballPlayContext): string;
  currentScoreFor(this: BaseballPlayContext, seatRef: string): string;
  currentScore(this: BaseballPlayContext): string;
  isBullVisit(this: BaseballPlayContext): boolean;
  previewSegments(this: BaseballPlayContext): GamePreviewSegment[];
  init(this: BaseballPlayContext): Promise<void>;
  retryReconciliation(this: BaseballPlayContext): Promise<void>;
  recordTap(
    this: BaseballPlayContext,
    ring: "SINGLE" | "DOUBLE" | "TREBLE" | "MISS",
  ): Promise<void>;
  commitDart(
    this: BaseballPlayContext,
    observation: DartObservation,
  ): Promise<void>;
  undoVisit(this: BaseballPlayContext): Promise<void>;
  uploadAndCompleteSession(this: BaseballPlayContext): Promise<void>;
  resultsTitle(this: BaseballPlayContext): string;
  back(this: BaseballPlayContext): Promise<void>;
  playAgain(this: BaseballPlayContext): Promise<void>;
  abandonAndExit(this: BaseballPlayContext): Promise<void>;
};

/** A 1v1 seat-numbers setup (Killer, Castle): the two seats' numbers and whether the pair can start. */
export type SeatNumbersSetupContext = PresetSetupContext & {
  seatNumbers: [number, number];
  canStart(): boolean;
  startBlockedReason(): string;
};

/** Killer setup: the two seats' target numbers and whether the pair can start. */
export type KillerSetupContext = SeatNumbersSetupContext;

/** English Cricket setup: the wickets, the run threshold and the second innings; Start needs a guest seated. */
export type EnglishCricketSetupContext =
  SettingsSetupContext<EnglishCricketV2Snapshot>;

/** Hare and Hounds setup: the Hound's start and the hits that move a seat on; Start needs a guest seated. */
export type HareAndHoundsSetupContext =
  SettingsSetupContext<HareAndHoundsV2Snapshot>;

/** Football Darts setup: the goals to win and the dart off the board; Start needs a guest seated. */
export type FootballDartsSetupContext =
  SettingsSetupContext<FootballDartsV2Snapshot>;

/** Warfare setup: the player's army is chosen; Start needs a guest seated. */
export type WarfareSetupContext = SettingsSetupContext<
  typeof WARFARE_DEFAULTS
> & {
  playerArmy: "TOP" | "BOTTOM";
};

/** Gold Hunt setup: the round count and the equal-gold rule; Start needs a guest seated. */
export type GoldHuntSetupContext = SettingsSetupContext<
  typeof GOLD_HUNT_DEFAULTS
>;

/** Golf Darts setup: the holes and the inner single; Start needs a guest seated. */
export type GolfDartsSetupContext = SettingsSetupContext<GolfDartsV2Snapshot>;

/** Bowling Darts setup: the alley number (`null` until picked); Start needs a guest seated and a number. */
export type BowlingDartsSetupContext = GotchaSetupContext & {
  alleyNumber: number | null;
};

/** DOLF setup: the holes and the bull bonus; Start needs a guest seated. */
export type DolfSetupContext = SettingsSetupContext<DolfV2Snapshot>;

/** Castle setup: the two seats' castle numbers and whether the pair can start. */
export type CastleSetupContext = SeatNumbersSetupContext & {
  settings: typeof CASTLE_DEFAULTS;
};

/** Fives setup: Start needs a guest seated (the setup screens seat one guest). */
export type FivesSetupContext = SettingsSetupContext<FivesV2Snapshot>;

/** Ace setup: the round count and the equal-totals rule; Start needs a guest seated (the setup screens seat one guest). */
export type AceSetupContext = SettingsSetupContext<typeof ACE_DEFAULTS>;

/** Follow the Leader setup: the lives, the match rule and the off hand; Start needs a guest seated. */
export type FollowTheLeaderSetupContext =
  SettingsSetupContext<FollowTheLeaderV2Snapshot>;

/** Prisoner setup: the ring that moves a seat on; Start needs a guest seated. */
export type PrisonerSetupContext = SettingsSetupContext<PrisonerV2Snapshot>;

/** One seat's Killer result: its number, lives left and taken, darts to become killer (null if never) and whether it went out. */
export type KillerSeatResult = {
  participantRef: string;
  sideKey: string;
  number: number;
  livesLeft: number;
  livesTaken: number;
  dartsToKiller: number | null;
  out: boolean;
};

/** Stored final snapshot of a Killer session; `winningSideKey` is null when no side won. */
export type KillerResultsSnapshot = {
  status: "COMPLETE";
  winningSideKey: string | null;
  outOrder: string[];
  seats: KillerSeatResult[];
};

/** One seat's Fives result: running total, visits taken, scoring visits, voids and busts. */
export type FivesSeatResult = {
  participantRef: string;
  sideKey: string;
  total: number;
  visits: number;
  scoringVisits: number;
  voids: number;
  busts: number;
};

/** Stored final snapshot of a Fives session; `winningSideKey` is null when no side won. */
export type FivesResultsSnapshot = {
  status: "COMPLETE";
  winningSideKey: string | null;
  seats: FivesSeatResult[];
};

/** One seat's Bull 500 result: final total, visits and darts thrown, best visit and the useful unlock rate (whole percent of visits with a bull on dart 1 or 2); a timed session adds its completed runs and best run, both null untimed. */
export type Bull500SeatResult = {
  participantRef: string;
  sideKey: string;
  total: number;
  visits: number;
  darts: number;
  bestVisit: number;
  usefulUnlockRate: string;
  runs: number | null;
  bestRun: string | null;
};

/** Stored final snapshot of a Bull 500 session; `winningSideKey` is the seat that reached 500, null when timed. */
export type Bull500ResultsSnapshot = {
  status: "COMPLETE";
  winningSideKey: string | null;
  seats: Bull500SeatResult[];
};

/** One seat's Gotcha result: final total, visits, busts, and kills made and suffered. */
export type GotchaSeatResult = {
  participantRef: string;
  sideKey: string;
  total: number;
  visits: number;
  busts: number;
  killsMade: number;
  killsSuffered: number;
};

/** One seat's Indy 500 result: final total, visits, pit stops made and busts. */
export type Indy500SeatResult = {
  participantRef: string;
  sideKey: string;
  total: number;
  visits: number;
  pitStops: number;
  busts: number;
};

/** Stored final snapshot of a seated game with one winner: the winning side (null when none) and each seat's result row. */
export type SeatRaceResults<TRow> = {
  status: "COMPLETE";
  winningSideKey: string | null;
  seats: TRow[];
};

/** Stored final snapshot of an Indy 500 session; `winningSideKey` is the seat on exactly 500. */
export type Indy500ResultsSnapshot = SeatRaceResults<Indy500SeatResult>;

/** One seat's Castle result: its number, final bricks, bricks built and removed from the other castle, and visits. */
export type CastleSeatResult = {
  participantRef: string;
  sideKey: string;
  number: number;
  bricks: number;
  built: number;
  removed: number;
  visits: number;
};

/** One seat's English Cricket result: its runs, batting visits, best visit's runs and wickets taken. */
export type EnglishCricketSeatResult = {
  participantRef: string;
  sideKey: string;
  runs: number;
  battingVisits: number;
  bestVisit: number;
  wickets: number;
};

/** Stored final snapshot of an English Cricket session; `winningSideKey` is null on equal runs (a draw). */
export type EnglishCricketResultsSnapshot =
  SeatRaceResults<EnglishCricketSeatResult>;

/** One seat's Hare and Hounds result: its role, steps taken, final ring number and closed visits. */
export type HareAndHoundsSeatResult = {
  participantRef: string;
  sideKey: string;
  role: "HARE" | "HOUND";
  steps: number;
  number: number;
  visits: number;
};

/** Stored final snapshot of a Hare and Hounds session. */
export type HareAndHoundsResultsSnapshot =
  SeatRaceResults<HareAndHoundsSeatResult>;

/** One seat's Football Darts result: its goals, visits it won the ball in, and closed visits. */
export type FootballDartsSeatResult = {
  participantRef: string;
  sideKey: string;
  goals: number;
  possessions: number;
  visits: number;
};

/** Stored final snapshot of a Football Darts session. */
export type FootballDartsResultsSnapshot =
  SeatRaceResults<FootballDartsSeatResult>;

/** One seat's Warfare result: its army, soldiers left, enemy soldiers taken, own lost to friendly fire, and darts thrown. */
export type WarfareSeatResult = {
  participantRef: string;
  sideKey: string;
  army: "TOP" | "BOTTOM";
  soldiers: number;
  taken: number;
  friendlyFire: number;
  darts: number;
};

/** Stored final snapshot of a Warfare session. */
export type WarfareResultsSnapshot = SeatRaceResults<WarfareSeatResult>;

/** One seat's Gold Hunt result: its gold, visits that earned gold, final running score and wraps past 181. */
export type GoldHuntSeatResult = {
  participantRef: string;
  sideKey: string;
  gold: number;
  hits: number;
  running: number;
  wraps: number;
};

/** Stored final snapshot of a Gold Hunt session; no `winningSideKey` on a draw. */
export type GoldHuntResultsSnapshot = SeatRaceResults<GoldHuntSeatResult>;

/** One seat's Golf Darts result: its stroke total over the round, strokes per hole and in lines of five holes, and its playoff counts (`—` when it played none). */
export type GolfDartsSeatResult = {
  participantRef: string;
  sideKey: string;
  strokes: number;
  holeStrokes: number[];
  holeLines: readonly string[];
  playoff: string;
};

/** Stored final snapshot of a Golf Darts session; `winningSideKey` is the lowest total or the playoff winner. */
export type GolfDartsResultsSnapshot = SeatRaceResults<GolfDartsSeatResult>;

/** One seat's Bowling Darts result: its total, each frame's marks and score (`X · 30`), and its tie-break pins (`—` when it threw none). */
export type BowlingDartsSeatResult = {
  participantRef: string;
  sideKey: string;
  total: number;
  frames: string[];
  tieBreak: string;
};

/** Stored final snapshot of a Bowling Darts session; `winningSideKey` is the highest total or the tie-break winner. */
export type BowlingDartsResultsSnapshot =
  SeatRaceResults<BowlingDartsSeatResult>;

/** One seat's DOLF result: its total against par (`+3`, `E`, `−2`), its eagle/birdie/par/bogey counts and bonus darts, and its hole scores in four lines of five. */
export type DolfSeatResult = {
  participantRef: string;
  sideKey: string;
  total: string;
  eagles: number;
  birdies: number;
  pars: number;
  bogeys: number;
  bonusDarts: number;
  holes: readonly string[];
};

/** Stored final snapshot of a DOLF session; `winningSideKey` is the lowest total, null on a tie. */
export type DolfResultsSnapshot = SeatRaceResults<DolfSeatResult>;

/** Stored final snapshot of a Castle session; `winningSideKey` is the seat on 15 bricks. */
export type CastleResultsSnapshot = SeatRaceResults<CastleSeatResult>;

/** Stored final snapshot of a Gotcha session; `winningSideKey` is the seat on exactly 301. */
export type GotchaResultsSnapshot = SeatRaceResults<GotchaSeatResult>;

/** One seat's Overs result: lives left, the round it went out (`—` if never), visits, visit average and highest visit. */
export type OversSeatResult = {
  participantRef: string;
  sideKey: string;
  lives: number;
  out: string;
  visits: number;
  average: string;
  highest: number;
};

/** Stored final snapshot of an Overs session; `winningSideKey` is the last seat with a life. */
export type OversResultsSnapshot = SeatRaceResults<OversSeatResult>;

/** One seat's result in a last-seat-standing game: finishing place (`1st` for the winner, then reverse order out), visits, visit average and highest visit. */
export type PlacedSeatResult = {
  participantRef: string;
  sideKey: string;
  place: string;
  visits: number;
  average: string;
  highest: number;
};

/** One standings row on a results sheet: the stored result plus the seat's name and whether it won. */
export type Standing<R extends { place: string }> = R & {
  name: string;
  winner: boolean;
};

/** One seat's Knockout result: its placed result plus strikes taken. */
export type KnockoutSeatResult = PlacedSeatResult & { strikes: number };

/** One standings row on the Knockout results sheet. */
export type KnockoutStanding = Standing<KnockoutSeatResult>;

/** Stored final snapshot of a Knockout session; `winningSideKey` is the last seat standing. */
export type KnockoutResultsSnapshot = SeatRaceResults<KnockoutSeatResult>;

/** One seat's High and Low result: its placed result plus lives left. */
export type HighAndLowSeatResult = PlacedSeatResult & { lives: number };

/** One standings row on the High and Low results sheet. */
export type HighAndLowStanding = Standing<HighAndLowSeatResult>;

/** Stored final snapshot of a High and Low session; `winningSideKey` is the last seat with a life. */
export type HighAndLowResultsSnapshot = SeatRaceResults<HighAndLowSeatResult>;

/** One seat's Shoot Out result: its total, numbers closed, visits and best visit. */
export type ShootOutSeatResult = {
  participantRef: string;
  sideKey: string;
  total: number;
  closed: number;
  visits: number;
  best: number;
};

/** One standings row on the Shoot Out results sheet: its place by total (tied totals share it). */
export type ShootOutStanding = Standing<ShootOutSeatResult & { place: string }>;

/** Stored final snapshot of a Shoot Out session; `winningSideKey` is the highest total, null on a tie. */
export type ShootOutResultsSnapshot = SeatRaceResults<ShootOutSeatResult>;

/** One seat's Scram result: its Scorer total, best Scorer visit, and the darts it took as Stopper to close the board. */
export type ScramSeatResult = {
  participantRef: string;
  sideKey: string;
  total: number;
  best: number;
  stopDarts: number;
};

/** One standings row on the Scram results sheet: its place by Scorer total (equal totals share it). */
export type ScramStanding = Standing<ScramSeatResult & { place: string }>;

/** Stored final snapshot of a Scram session; `winningSideKey` is the higher Scorer total, null on a tie. */
export type ScramResultsSnapshot = SeatRaceResults<ScramSeatResult>;

/** One seat's Steeplechase result: the segment it reached, segments cleared, its status, when it fell (turn index) and visits taken. */
export type SteeplechaseSeatResult = {
  participantRef: string;
  sideKey: string;
  reached: string;
  cleared: number;
  status: "IN_PROGRESS" | "FINISHED" | "OUT";
  outOrder: number | null;
  visits: number;
};

/** One standings row on the Steeplechase results sheet: furthest first, `state` reads Won, Out or In. */
export type SteeplechaseStanding = Standing<
  SteeplechaseSeatResult & { place: string; state: string }
>;

/** Stored final snapshot of a Steeplechase session; `winningSideKey` is the highest total, null on a tie. */
export type SteeplechaseResultsSnapshot =
  SeatRaceResults<SteeplechaseSeatResult>;

/** One seat's Mulligan result: the target it was on (`Won` once finished), numbers closed, marks on the current number, darts thrown and marks among them. */
export type MulliganSeatResult = {
  participantRef: string;
  sideKey: string;
  reached: string;
  closed: number;
  marks: number;
  marksToClose: number;
  status: "IN_PROGRESS" | "FINISHED";
  darts: number;
  hits: number;
};

/** One standings row on the Mulligan results sheet: furthest first, with `closedLabel` (`4/6`), `marksLabel` (`2/3`) and the mark `rate`. */
export type MulliganStanding = Standing<
  MulliganSeatResult & {
    place: string;
    closedLabel: string;
    marksLabel: string;
    rate: string;
  }
>;

/** Stored final snapshot of a Mulligan session; `winningSideKey` is the seat that hit the bull. */
export type MulliganResultsSnapshot = SeatRaceResults<MulliganSeatResult>;

/** One cell of the Mulligan ladder for the thrower: its label (`17`, `B`), state and marks on it. */
export type MulliganLadderCell = {
  label: string;
  state: "loading" | "closed" | "current" | "ahead";
  marks: number;
};

/** One seat's Bingo Darts result: numbers closed on its card, marks that counted (at most 15), darts thrown, and whether it cleared the card. */
export type BingoDartsSeatResult = {
  participantRef: string;
  sideKey: string;
  closed: number;
  marks: number;
  darts: number;
  status: "IN_PROGRESS" | "COMPLETE";
  size: number;
};

/** One standings row on the Bingo Darts results sheet: furthest first, with `closedLabel` (`4/5`) and `marksLabel` (`13/15`). */
export type BingoDartsStanding = Standing<
  BingoDartsSeatResult & {
    place: string;
    closedLabel: string;
    marksLabel: string;
  }
>;

/** Stored final snapshot of a Bingo Darts session; `winningSideKey` is the seat that cleared its card. */
export type BingoDartsResultsSnapshot = SeatRaceResults<BingoDartsSeatResult>;

/** One seat's Shove Ha'penny result: beds closed (of nine), marks on its beds (at most 27), marks it gifted and lost, darts thrown. */
export type ShoveHapennySeatResult = {
  participantRef: string;
  sideKey: string;
  closed: number;
  marks: number;
  gifted: number;
  lost: number;
  darts: number;
  beds: number;
};

/** One standings row on the Shove Ha'penny results sheet: furthest first, with `closedLabel` (`7/9`) and `marksLabel` (`24/27`). */
export type ShoveHapennyStanding = Standing<
  ShoveHapennySeatResult & {
    place: string;
    closedLabel: string;
    marksLabel: string;
  }
>;

/** Stored final snapshot of a Shove Ha'penny session; `winningSideKey` is the seat that closed all nine beds. */
export type ShoveHapennyResultsSnapshot =
  SeatRaceResults<ShoveHapennySeatResult>;

/** One seat's Blackjack Darts result: its last visit's total, darts thrown and rank, and the rounds it won (null in a game of one round). */
export type BlackjackDartsSeatResult = {
  participantRef: string;
  sideKey: string;
  total: number;
  darts: number;
  rank: BlackjackRank;
  roundsWon: number | null;
};

/** One standings row on the Blackjack Darts results sheet: most rounds won first, or the best hand in a game of one round, with `rankLabel` (`Blackjack`, `21`, `19`, `Bust`, or `3 won`). */
export type BlackjackDartsStanding = Standing<
  BlackjackDartsSeatResult & { place: string; rankLabel: string }
>;

/** Stored final snapshot of a Blackjack Darts session; `winningSideKey` is the single winner, null on a draw. */
export type BlackjackDartsResultsSnapshot =
  SeatRaceResults<BlackjackDartsSeatResult>;

/** One seat's Poker Darts result: points (rounds won), its best round-winning hand as shown (`Full house · 3`, `—` with none) and darts thrown. */
export type PokerDartsSeatResult = {
  participantRef: string;
  sideKey: string;
  points: number;
  bestWin: string;
  darts: number;
};

/** One standings row on the Poker Darts results sheet: most points first. */
export type PokerDartsStanding = Standing<
  PokerDartsSeatResult & { place: string }
>;

/** One seat's Noughts and Crosses result: its mark, whether it made the winning line, squares claimed and darts thrown. */
export type NoughtsAndCrossesSeatResult = {
  participantRef: string;
  sideKey: string;
  mark: "X" | "O";
  won: boolean;
  claimed: number;
  darts: number;
};

/** One standings row on the Noughts and Crosses results sheet: the line's maker first; a draw shares first place. */
export type NoughtsAndCrossesStanding = Standing<
  Omit<NoughtsAndCrossesSeatResult, "mark"> & { mark: string; place: string }
>;

/** Stored final snapshot of a Noughts and Crosses session; `winningSideKey` is the side that made a line, null on a draw. */
export type NoughtsAndCrossesResultsSnapshot =
  SeatRaceResults<NoughtsAndCrossesSeatResult>;

/** One square on the Noughts and Crosses grid bar: its bed, the owner's mark (blank while open) and its state. */
export type NoughtsGridCell = {
  label: string;
  mark: string;
  state: "loading" | "open" | "claimed" | "line";
};

/** One seat's Tennis Darts result: whether it won the match, sets won, each set's games, and its games, points and aces over the match. */
export type TennisDartsSeatResult = {
  participantRef: string;
  sideKey: string;
  won: boolean;
  sets: number;
  setGames: number[];
  gamesWon: number;
  pointsWon: number;
  aces: number;
};

/** One standings row on the Tennis Darts results sheet: the match winner first. */
export type TennisDartsStanding = Standing<
  TennisDartsSeatResult & { place: string }
>;

/** Stored final snapshot of a Tennis Darts session; `winningSideKey` is the side that took the majority of sets. */
export type TennisDartsResultsSnapshot = SeatRaceResults<TennisDartsSeatResult>;

/** One seat's Bowls Darts result: whether it reached the target, its final score, ends won and its best end. */
export type BowlsDartsSeatResult = Pick<
  BowlsDartsSeatState,
  "participantRef" | "sideKey" | "won" | "score" | "endsWon" | "bestEnd"
>;

/** One standings row on the Bowls Darts results sheet: the winner first. */
export type BowlsDartsStanding = Standing<
  BowlsDartsSeatResult & { place: string }
>;

/** Stored final snapshot of a Bowls Darts session; `winningSideKey` is the side that reached the target. */
export type BowlsDartsResultsSnapshot = SeatRaceResults<BowlsDartsSeatResult>;

/** One seat's Lawn Darts result: whether it stood on the winning total, its final total, ringers thrown and busted rounds. */
export type LawnDartsSeatResult = Pick<
  LawnDartsSeatState,
  "participantRef" | "sideKey" | "won" | "score" | "ringers" | "busts"
>;

/** One standings row on the Lawn Darts results sheet: the winner first. */
export type LawnDartsStanding = Standing<
  LawnDartsSeatResult & { place: string }
>;

/** Stored final snapshot of a Lawn Darts session; `winningSideKey` is the side on exactly 21. */
export type LawnDartsResultsSnapshot = SeatRaceResults<LawnDartsSeatResult>;

/** One seat's Snooker Darts result: whether it won, its snooker total, reds and colours potted, fouls conceded and its highest break. */
export type SnookerDartsSeatResult = Pick<
  SnookerDartsSeatState,
  | "participantRef"
  | "sideKey"
  | "won"
  | "score"
  | "reds"
  | "colours"
  | "fouls"
  | "bestBreak"
>;

/** One standings row on the Snooker Darts results sheet: the winner first. */
export type SnookerDartsStanding = Standing<
  SnookerDartsSeatResult & { place: string }
>;

/** Stored final snapshot of a Snooker Darts session; `winningSideKey` is the higher total, null on a tie. */
export type SnookerDartsResultsSnapshot =
  SeatRaceResults<SnookerDartsSeatResult>;

/** Stored final snapshot of a Poker Darts session; `winningSideKey` is the seat with the most points after any sudden-death. */
export type PokerDartsResultsSnapshot = SeatRaceResults<PokerDartsSeatResult>;

/** A seat's last closed visit: its dart total, the fives points it booked and how it scored. */
export type FivesLastVisit = {
  total: number;
  points: number;
  kind: "SCORE" | "ZERO" | "VOID" | "BUST";
};

/** One seat's Ace result: running total, rounds that scored and its best round. */
export type AceSeatResult = {
  participantRef: string;
  sideKey: string;
  total: number;
  scoringVisits: number;
  bestRound: number;
};

/** One Ace round: its 1-based number, the target and each seat's points, in seat order. */
export type AceRoundResult = {
  round: number;
  target: number;
  points: number[];
};

/** Stored final snapshot of an Ace session; `winningSideKey` is null on a shared win. */
export type AceResultsSnapshot = {
  status: "COMPLETE";
  winningSideKey: string | null;
  seats: AceSeatResult[];
  rounds: AceRoundResult[];
};

/** One seat's Follow the Leader result: lives left and whether it went out. */
export type FollowTheLeaderSeatResult = {
  participantRef: string;
  sideKey: string;
  livesLeft: number;
  out: boolean;
};

/** Stored final snapshot of a Follow the Leader session; `winningSideKey` is null when no side won. */
export type FollowTheLeaderResultsSnapshot = {
  status: "COMPLETE";
  winningSideKey: string | null;
  outOrder: string[];
  seats: FollowTheLeaderSeatResult[];
};

/** Alpine context of the Follow the Leader play page: play lifecycle plus keypad, Stop and Keep/Set state. */
export type FollowTheLeaderPlayContext = PlayLifecycleContext<
  FollowTheLeaderSnapshot | FollowTheLeaderV2Snapshot,
  FollowTheLeaderEngine,
  FollowTheLeaderResultsSnapshot
> & {
  starterOpen: boolean;
  playAgainStarter: 0 | 1 | null;
  requestPlayAgain(): unknown;
  playAgainStarterOptions(): StarterStepOptions;
  ring: MarksRing;
  setChosen: boolean;
  setRing(this: FollowTheLeaderPlayContext, ring: MarksRing): void;
  state(this: FollowTheLeaderPlayContext): FollowTheLeaderState | null;
  visitMarkers(this: FollowTheLeaderPlayContext): BoardMarker[];
  recordDart(
    this: FollowTheLeaderPlayContext,
    observation: DartObservation,
  ): Promise<void>;
  commitDart(
    this: FollowTheLeaderPlayContext,
    observation: DartObservation,
  ): Promise<void>;
  commitAction(
    this: FollowTheLeaderPlayContext,
    action: FollowTheLeaderAction,
  ): Promise<void>;
  previewSegments(this: FollowTheLeaderPlayContext): GamePreviewSegment[];
  recordNumber(this: FollowTheLeaderPlayContext, n: number): Promise<void>;
  recordBull(this: FollowTheLeaderPlayContext): Promise<void>;
  recordMiss(this: FollowTheLeaderPlayContext): Promise<void>;
  stop(this: FollowTheLeaderPlayContext): Promise<void>;
  keep(this: FollowTheLeaderPlayContext): Promise<void>;
  chooseSet(this: FollowTheLeaderPlayContext): void;
  phase(this: FollowTheLeaderPlayContext): FollowTheLeaderState["phase"] | "";
  canStop(this: FollowTheLeaderPlayContext): boolean;
  keepAllowed(this: FollowTheLeaderPlayContext): boolean;
  showKeepPrompt(this: FollowTheLeaderPlayContext): boolean;
  showPad(this: FollowTheLeaderPlayContext): boolean;
  usesBoard(this: FollowTheLeaderPlayContext): boolean;
  showTapPad(this: FollowTheLeaderPlayContext): boolean;
  showBoard(this: FollowTheLeaderPlayContext): boolean;
  targetLabel(this: FollowTheLeaderPlayContext): string;
  leaderName(this: FollowTheLeaderPlayContext): string;
  openingNotice(this: FollowTheLeaderPlayContext): string;
  settingNotice(this: FollowTheLeaderPlayContext): string;
  livesLabelFor(this: FollowTheLeaderPlayContext, seatRef: string): string;
  livesLabel(this: FollowTheLeaderPlayContext): string;
  statusLabelFor(this: FollowTheLeaderPlayContext, seatRef: string): string;
  statusLabel(this: FollowTheLeaderPlayContext): string;
  subtitle(this: FollowTheLeaderPlayContext): string;
  init(this: FollowTheLeaderPlayContext): Promise<void>;
  retryReconciliation(this: FollowTheLeaderPlayContext): Promise<void>;
  undoVisit(this: FollowTheLeaderPlayContext): Promise<void>;
  uploadAndCompleteSession(this: FollowTheLeaderPlayContext): Promise<void>;
  resultsTitle(this: FollowTheLeaderPlayContext): string;
  outOrderLabel(this: FollowTheLeaderPlayContext): string;
  back(this: FollowTheLeaderPlayContext): Promise<void>;
  playAgain(this: FollowTheLeaderPlayContext): Promise<void>;
  abandonAndExit(this: FollowTheLeaderPlayContext): Promise<void>;
};

/** One seat's Prisoner result: where its target ended, darts held, prisoners captured, darts imprisoned and whether it went out. */
export type PrisonerSeatResult = {
  participantRef: string;
  sideKey: string;
  target: number;
  held: number;
  captured: number;
  imprisoned: number;
  out: boolean;
};

/** Stored final snapshot of a Prisoner session; `winningSideKey` is null when no side won, `wonBy` names how it was won. */
export type PrisonerResultsSnapshot = {
  status: "COMPLETE";
  winningSideKey: string | null;
  wonBy: PrisonerState["wonBy"];
  outOrder: string[];
  seats: PrisonerSeatResult[];
};

/** One seat's display row in the Prisoner results modal. */
export type PrisonerResultRow = {
  name: string;
  target: string;
  held: number;
  captured: number;
  imprisoned: number;
  out: boolean;
  winner: boolean;
};

/** One number holding prisoners, for the lodged list. */
export type PrisonerLodgedEntry = { number: number; count: number };

/** Alpine context of the Prisoner play page: play lifecycle plus board entry, per-seat labels and the lodged list. */
export type PrisonerPlayContext = PlayLifecycleContext<
  PrisonerSnapshot | PrisonerV2Snapshot,
  PrisonerEngine,
  PrisonerResultsSnapshot
> & {
  starterOpen: boolean;
  playAgainStarter: 0 | 1 | null;
  requestPlayAgain(): unknown;
  playAgainStarterOptions(): StarterStepOptions;
  recordUnseen(this: PrisonerPlayContext): void;
  state(this: PrisonerPlayContext): PrisonerState | null;
  visitMarkers(this: PrisonerPlayContext): BoardMarker[];
  recordDart(
    this: PrisonerPlayContext,
    observation: DartObservation,
  ): Promise<void>;
  commitDart(
    this: PrisonerPlayContext,
    observation: DartObservation,
  ): Promise<void>;
  isBullVisit(this: PrisonerPlayContext): boolean;
  showBoard(this: PrisonerPlayContext): boolean;
  targetLabelFor(this: PrisonerPlayContext, seatRef: string): string;
  targetLabel(this: PrisonerPlayContext): string;
  heldLabelFor(this: PrisonerPlayContext, seatRef: string): string;
  heldLabel(this: PrisonerPlayContext): string;
  sittingLabelFor(this: PrisonerPlayContext, seatRef: string): string;
  sittingLabel(this: PrisonerPlayContext): string;
  capturedLabelFor(this: PrisonerPlayContext, seatRef: string): string;
  imprisonedLabelFor(this: PrisonerPlayContext, seatRef: string): string;
  dartsLeftLabelFor(this: PrisonerPlayContext, seatRef: string): string;
  dartsLeftLabel(this: PrisonerPlayContext): string;
  lodgedList(this: PrisonerPlayContext): PrisonerLodgedEntry[];
  subtitle(this: PrisonerPlayContext): string;
  init(this: PrisonerPlayContext): Promise<void>;
  retryReconciliation(this: PrisonerPlayContext): Promise<void>;
  undoVisit(this: PrisonerPlayContext): Promise<void>;
  uploadAndCompleteSession(this: PrisonerPlayContext): Promise<void>;
  resultsTitle(this: PrisonerPlayContext): string;
  outOrderLabel(this: PrisonerPlayContext): string;
  wonByLabel(this: PrisonerPlayContext): string;
  resultRows(this: PrisonerPlayContext): PrisonerResultRow[];
  back(this: PrisonerPlayContext): Promise<void>;
  playAgain(this: PrisonerPlayContext): Promise<void>;
  abandonAndExit(this: PrisonerPlayContext): Promise<void>;
};

/** Alpine context of the Fives play page: play lifecycle plus starter-step state. */
export type FivesPlayContext = PlayLifecycleContext<
  FivesSnapshot | FivesV2Snapshot,
  FivesEngine,
  FivesResultsSnapshot
> & {
  starterOpen: boolean;
  playAgainStarter: 0 | 1 | null;
  requestPlayAgain(): unknown;
  playAgainStarterOptions(): StarterStepOptions;
  ring: MarksRing;
  setRing(this: FivesPlayContext, ring: MarksRing): void;
  state(this: FivesPlayContext): FivesState | null;
  visitMarkers(this: FivesPlayContext): BoardMarker[];
  recordDart(
    this: FivesPlayContext,
    observation: DartObservation,
  ): Promise<void>;
  commitDart(
    this: FivesPlayContext,
    observation: DartObservation,
  ): Promise<void>;
  isBullVisit(this: FivesPlayContext): boolean;
  previewSegments(this: FivesPlayContext): GamePreviewSegment[];
  recordNumber(this: FivesPlayContext, n: number): Promise<void>;
  recordBull(this: FivesPlayContext): Promise<void>;
  recordMiss(this: FivesPlayContext): Promise<void>;
  totalLabelFor(this: FivesPlayContext, seatRef: string): string;
  totalLabel(this: FivesPlayContext): string;
  visitLabelFor(this: FivesPlayContext, seatRef: string): string;
  visitLabel(this: FivesPlayContext): string;
  lastLabelFor(this: FivesPlayContext, seatRef: string): string;
  lastLabel(this: FivesPlayContext): string;
  subtitle(this: FivesPlayContext): string;
  init(this: FivesPlayContext): Promise<void>;
  retryReconciliation(this: FivesPlayContext): Promise<void>;
  undoVisit(this: FivesPlayContext): Promise<void>;
  uploadAndCompleteSession(this: FivesPlayContext): Promise<void>;
  resultsTitle(this: FivesPlayContext): string;
  back(this: FivesPlayContext): Promise<void>;
  playAgain(this: FivesPlayContext): Promise<void>;
  abandonAndExit(this: FivesPlayContext): Promise<void>;
};

/** Alpine context of the Bull 500 play page: play lifecycle plus the ring picker. */
export type Bull500PlayContext = PlayLifecycleContext<
  Bull500Snapshot | Bull500V2Snapshot | Bull500V3Snapshot,
  Bull500Engine,
  Bull500ResultsSnapshot
> & {
  timer: SegmentTimer | null;
  $watch(key: "$store.game.timerExpired", callback: () => void): void;
  isTimed(this: Bull500PlayContext): boolean;
  remainingLabel(this: Bull500PlayContext): string;
  finishIfExpired(this: Bull500PlayContext): Promise<void>;
  togglePause(this: Bull500PlayContext): void;
  destroy(this: Bull500PlayContext): void;
  starterOpen: boolean;
  playAgainStarter: 0 | 1 | null;
  requestPlayAgain(): unknown;
  playAgainStarterOptions(): StarterStepOptions;
  ring: MarksRing;
  setRing(this: Bull500PlayContext, ring: MarksRing): void;
  state(this: Bull500PlayContext): Bull500State | null;
  visitMarkers(this: Bull500PlayContext): BoardMarker[];
  recordDart(
    this: Bull500PlayContext,
    observation: DartObservation,
  ): Promise<void>;
  commitDart(
    this: Bull500PlayContext,
    observation: DartObservation,
  ): Promise<void>;
  isBullVisit(this: Bull500PlayContext): boolean;
  previewSegments(this: Bull500PlayContext): GamePreviewSegment[];
  recordNumber(this: Bull500PlayContext, n: number): Promise<void>;
  recordBull(this: Bull500PlayContext): Promise<void>;
  recordMiss(this: Bull500PlayContext): Promise<void>;
  totalLabel(this: Bull500PlayContext): string;
  visitLabel(this: Bull500PlayContext): string;
  lastLabel(this: Bull500PlayContext): string;
  lockLabel(this: Bull500PlayContext): string;
  subtitle(this: Bull500PlayContext): string;
  init(this: Bull500PlayContext): Promise<void>;
  retryReconciliation(this: Bull500PlayContext): Promise<void>;
  undoVisit(this: Bull500PlayContext): Promise<void>;
  uploadAndCompleteSession(this: Bull500PlayContext): Promise<void>;
  resultsTitle(this: Bull500PlayContext): string;
  back(this: Bull500PlayContext): Promise<void>;
  playAgain(this: Bull500PlayContext): Promise<void>;
  abandonAndExit(this: Bull500PlayContext): Promise<void>;
};

/**
 * The board-play methods every seated play page gets from `boardPlayActions`,
 * `playScreenActions`, `playAgainStarterData` and the lifecycle, typed for
 * its Alpine context `C`.
 */
export type SeatedBoardPlayMethods<C> = {
  starterOpen: boolean;
  playAgainStarter: 0 | 1 | null;
  requestPlayAgain(): unknown;
  playAgainStarterOptions(): StarterStepOptions;
  visitMarkers(this: C): BoardMarker[];
  recordDart(this: C, observation: DartObservation): Promise<void>;
  commitDart(this: C, observation: DartObservation): Promise<void>;
  retryReconciliation(this: C): Promise<void>;
  undoVisit(this: C): Promise<void>;
  resultsTitle(this: C): string;
  back(this: C): Promise<void>;
  playAgain(this: C): Promise<void>;
  abandonAndExit(this: C): Promise<void>;
};

/** Per-seat readouts `<k>For(seatRef)` and their active-seat `<k>()`, for each key `K`. */
export type SeatReadouts<C, K extends string> = {
  [P in K as `${P}For`]: (this: C, seatRef: string) => string;
} & { [P in K]: (this: C) => string };

/** Per-seat readouts `<k>LabelFor(seatRef)` and their active-seat `<k>Label()`, for each key `K`. */
export type SeatLabelReadouts<C, K extends string> = {
  [P in K as `${P}LabelFor`]: (this: C, seatRef: string) => string;
} & { [P in K as `${P}Label`]: (this: C) => string };

/** Alpine context of the Gotcha play page: play lifecycle, keypad buffer and starter-step state. */
export interface GotchaPlayContext
  extends
    PlayLifecycleContext<
      GotchaSnapshot | GotchaV2Snapshot,
      GotchaEngine,
      GotchaResultsSnapshot
    >,
    SeatedBoardPlayMethods<GotchaPlayContext>,
    SeatLabelReadouts<GotchaPlayContext, "total" | "visit" | "last" | "kills"> {
  scoreInput: ScoreInputBuffer;
  playAgainStarter: 0 | 1 | null;
  state(this: GotchaPlayContext): GotchaState | null;
  submitVisit(this: GotchaPlayContext): Promise<void>;
  subtitle(this: GotchaPlayContext): string;
}

/** Alpine context of the Overs play page: play lifecycle, keypad buffer and starter-step state. */
export interface OversPlayContext
  extends
    PlayLifecycleContext<
      OversSnapshot | OversV2Snapshot,
      OversEngine,
      OversResultsSnapshot
    >,
    SeatedBoardPlayMethods<OversPlayContext>,
    SeatLabelReadouts<OversPlayContext, "lives" | "target" | "last" | "visit"> {
  scoreInput: ScoreInputBuffer;
  playAgainStarter: 0 | 1 | null;
  state(this: OversPlayContext): OversState | null;
  submitVisit(this: OversPlayContext): Promise<void>;
  subtitle(this: OversPlayContext): string;
}

/** Alpine context of the Knockout play page: play lifecycle, keypad buffer, the shared target and the seat readouts. */
export interface KnockoutPlayContext
  extends
    PlayLifecycleContext<
      KnockoutSnapshot | KnockoutV2Snapshot,
      KnockoutEngine,
      KnockoutResultsSnapshot
    >,
    SeatedBoardPlayMethods<KnockoutPlayContext>,
    SeatLabelReadouts<
      KnockoutPlayContext,
      "score" | "strikes" | "last" | "visit"
    > {
  scoreInput: ScoreInputBuffer;
  playAgainStarter: 0 | 1 | null;
  state(this: KnockoutPlayContext): KnockoutState | null;
  targetLabel(this: KnockoutPlayContext): string;
  targetCaption(this: KnockoutPlayContext): string;
  standings(this: KnockoutPlayContext): KnockoutStanding[];
  submitVisit(this: KnockoutPlayContext): Promise<void>;
  subtitle(this: KnockoutPlayContext): string;
}

/** Alpine context of the High and Low play page: play lifecycle, keypad buffer, the shared target and the seat readouts. */
export interface HighAndLowPlayContext
  extends
    PlayLifecycleContext<
      HighAndLowSnapshot | HighAndLowV2Snapshot,
      HighAndLowEngine,
      HighAndLowResultsSnapshot
    >,
    SeatedBoardPlayMethods<HighAndLowPlayContext>,
    SeatLabelReadouts<
      HighAndLowPlayContext,
      "score" | "lives" | "last" | "visit"
    > {
  scoreInput: ScoreInputBuffer;
  playAgainStarter: 0 | 1 | null;
  state(this: HighAndLowPlayContext): HighAndLowState | null;
  targetLabel(this: HighAndLowPlayContext): string;
  targetCaption(this: HighAndLowPlayContext): string;
  standings(this: HighAndLowPlayContext): HighAndLowStanding[];
  submitVisit(this: HighAndLowPlayContext): Promise<void>;
  subtitle(this: HighAndLowPlayContext): string;
}

/** Alpine context of the Shoot Out play page: play lifecycle, ring and tap handlers, the open numbers and standings. */
export interface ShootOutPlayContext
  extends
    NumberBullMissRaceContext<
      ShootOutPlayContext,
      ShootOutSnapshot | ShootOutV2Snapshot,
      ShootOutEngine,
      ShootOutResultsSnapshot,
      ShootOutState
    >,
    SeatLabelReadouts<ShootOutPlayContext, "total" | "visit" | "closed"> {
  openCountLabel(this: ShootOutPlayContext): string;
  bullInPlay(this: ShootOutPlayContext): boolean;
  multiplierCaption(this: ShootOutPlayContext): string;
  isOpen(this: ShootOutPlayContext, number: number): boolean;
  previewSegments(this: ShootOutPlayContext): GamePreviewSegment[];
  standings(this: ShootOutPlayContext): ShootOutStanding[];
}

/** Alpine context of the Scram play page: the phase and roles, the open targets, each seat's Scorer total, role and visit, and the standings. */
export interface ScramPlayContext
  extends
    NumberBullMissRaceContext<
      ScramPlayContext,
      ScramSnapshot | ScramV2Snapshot,
      ScramEngine,
      ScramResultsSnapshot,
      ScramState
    >,
    SeatLabelReadouts<ScramPlayContext, "total" | "role" | "visit"> {
  openCountLabel(this: ScramPlayContext): string;
  rolesCaption(this: ScramPlayContext): string;
  isOpen(this: ScramPlayContext, target: number): boolean;
  marksOn(this: ScramPlayContext, target: number): number;
  previewSegments(this: ScramPlayContext): GamePreviewSegment[];
  standings(this: ScramPlayContext): ScramStanding[];
}

/** Alpine context of the Steeplechase play page: the active seat's segment and course, each seat's segment, strikes and segments cleared. */
export interface SteeplechasePlayContext
  extends
    NumberBullMissRaceContext<
      SteeplechasePlayContext,
      SteeplechaseSnapshot | SteeplechaseV2Snapshot,
      SteeplechaseEngine,
      SteeplechaseResultsSnapshot,
      SteeplechaseState
    >,
    SeatLabelReadouts<
      SteeplechasePlayContext,
      "target" | "strikes" | "cleared"
    > {
  targetCaption(this: SteeplechasePlayContext): string;
  courseCell(this: SteeplechasePlayContext, index: number): string;
  courseFence(this: SteeplechasePlayContext, index: number): boolean;
  previewSegments(this: SteeplechasePlayContext): GamePreviewSegment[];
  standings(this: SteeplechasePlayContext): SteeplechaseStanding[];
}

/** Alpine context of the Mulligan play page: the thrower's target, what marks it, the ladder of the six numbers and the bull, and the standings. */
export interface MulliganPlayContext
  extends
    NumberBullMissRaceContext<
      MulliganPlayContext,
      MulliganSnapshot | MulliganV2Snapshot,
      MulliganEngine,
      MulliganResultsSnapshot,
      MulliganState
    >,
    SeatLabelReadouts<MulliganPlayContext, "target" | "marks" | "closed"> {
  marksToClose(this: MulliganPlayContext): number;
  targetCaption(this: MulliganPlayContext): string;
  ladder(this: MulliganPlayContext): MulliganLadderCell[];
  previewSegments(this: MulliganPlayContext): GamePreviewSegment[];
  standings(this: MulliganPlayContext): MulliganStanding[];
}

/** Alpine context of the Bingo Darts play page: the thrower's card bar, per-seat closed/marks/darts readouts, the marks preview and standings. */
export interface BingoDartsPlayContext
  extends
    NumberBullMissRaceContext<
      BingoDartsPlayContext,
      BingoDartsSnapshot | BingoDartsV2Snapshot,
      BingoDartsEngine,
      BingoDartsResultsSnapshot,
      BingoDartsState
    >,
    SeatLabelReadouts<BingoDartsPlayContext, "closed" | "marks" | "darts"> {
  cardLabel(this: BingoDartsPlayContext): string;
  cardCaption(this: BingoDartsPlayContext): string;
  card(this: BingoDartsPlayContext): MulliganLadderCell[];
  previewSegments(this: BingoDartsPlayContext): GamePreviewSegment[];
  standings(this: BingoDartsPlayContext): BingoDartsStanding[];
}

/** Alpine context of the Shove Ha'penny play page: the thrower's nine-bed bar, per-seat closed/marks/gifted readouts, the marks preview and standings. */
export interface ShoveHapennyPlayContext
  extends
    NumberBullMissRaceContext<
      ShoveHapennyPlayContext,
      ShoveHapennySnapshot | ShoveHapennyV2Snapshot,
      ShoveHapennyEngine,
      ShoveHapennyResultsSnapshot,
      ShoveHapennyState
    >,
    SeatLabelReadouts<ShoveHapennyPlayContext, "closed" | "marks" | "gifted"> {
  targetLabel(this: ShoveHapennyPlayContext): string;
  targetCaption(this: ShoveHapennyPlayContext): string;
  ladder(this: ShoveHapennyPlayContext): MulliganLadderCell[];
  previewSegments(this: ShoveHapennyPlayContext): GamePreviewSegment[];
  standings(this: ShoveHapennyPlayContext): ShoveHapennyStanding[];
}

/** Alpine context of the Blackjack Darts play page: per-seat total/darts/hand readouts, the Stick key and the standings. */
export interface BlackjackDartsPlayContext
  extends
    NumberBullMissRaceContext<
      BlackjackDartsPlayContext,
      BlackjackDartsSnapshot | BlackjackDartsV2Snapshot,
      BlackjackDartsEngine,
      BlackjackDartsResultsSnapshot,
      BlackjackDartsState
    >,
    SeatLabelReadouts<BlackjackDartsPlayContext, "total" | "darts" | "hand"> {
  previewSegments(this: BlackjackDartsPlayContext): GamePreviewSegment[];
  canStop(this: BlackjackDartsPlayContext): boolean;
  stop(this: BlackjackDartsPlayContext): Promise<void>;
  standings(this: BlackjackDartsPlayContext): BlackjackDartsStanding[];
}

/** Alpine context of the Poker Darts play page: per-seat points, hand and best-win readouts, the live-dart preview and the standings. */
export interface PokerDartsPlayContext
  extends
    NumberBullMissRaceContext<
      PokerDartsPlayContext,
      PokerDartsSnapshot,
      PokerDartsEngine,
      PokerDartsResultsSnapshot,
      PokerDartsState
    >,
    SeatLabelReadouts<PokerDartsPlayContext, "points" | "hand" | "best"> {
  previewSegments(this: PokerDartsPlayContext): GamePreviewSegment[];
  standings(this: PokerDartsPlayContext): PokerDartsStanding[];
}

/** Alpine context of the Noughts and Crosses play page: the seat-card grid, per-seat claimed/mark/darts readouts and the standings. */
export interface NoughtsAndCrossesPlayContext
  extends
    NumberBullMissRaceContext<
      NoughtsAndCrossesPlayContext,
      NoughtsAndCrossesSnapshot | NoughtsAndCrossesV2Snapshot,
      NoughtsAndCrossesEngine,
      NoughtsAndCrossesResultsSnapshot,
      NoughtsAndCrossesState
    >,
    SeatLabelReadouts<
      NoughtsAndCrossesPlayContext,
      "claimed" | "mark" | "darts"
    > {
  grid(this: NoughtsAndCrossesPlayContext): NoughtsGridCell[];
  standings(this: NoughtsAndCrossesPlayContext): NoughtsAndCrossesStanding[];
}

/** One chip of the Bowls Darts end panel: a dart's number (`–` when dead), or an unthrown dart. */
export type BowlsEndChip = { label: string; state: "live" | "dead" | "open" };

/** One seat's row of the Bowls Darts end panel. */
export type BowlsEndRow = {
  name: string;
  initial: string;
  chips: BowlsEndChip[];
};

/** Alpine context of the Bowls Darts play page: the end panel (jack, both seats' darts, who holds), per-seat score/ends readouts and the standings. */
export interface BowlsDartsPlayContext
  extends
    NumberBullMissRaceContext<
      BowlsDartsPlayContext,
      BowlsDartsSnapshot | BowlsDartsV2Snapshot,
      BowlsDartsEngine,
      BowlsDartsResultsSnapshot,
      BowlsDartsState
    >,
    SeatLabelReadouts<BowlsDartsPlayContext, "score" | "ends"> {
  jackLabel(this: BowlsDartsPlayContext): string;
  endRows(this: BowlsDartsPlayContext): BowlsEndRow[];
  endCaption(this: BowlsDartsPlayContext): string;
  standings(this: BowlsDartsPlayContext): BowlsDartsStanding[];
}

/** One colour chip in Snooker Darts' table panel: its number, label, value and whether it is the ball on, called, potted (final colours) or idle. */
export type SnookerColourChip = {
  number: number;
  label: string;
  value: number;
  state: "on" | "called" | "potted" | "idle";
};

/** Alpine context of the Snooker Darts play page: per-seat score and best-break readouts, the table panel (reds left, colour chips, caption), the pending call and the standings. */
export interface SnookerDartsPlayContext
  extends
    NumberBullMissRaceContext<
      SnookerDartsPlayContext,
      SnookerDartsSnapshot | SnookerDartsV2Snapshot,
      SnookerDartsEngine,
      SnookerDartsResultsSnapshot,
      SnookerDartsState
    >,
    SeatLabelReadouts<SnookerDartsPlayContext, "score" | "best"> {
  call: number | null;
  hiddenTurnKey: string | null;
  callColour(this: SnookerDartsPlayContext, number: number): void;
  tableLabel(this: SnookerDartsPlayContext): string;
  colourChips(this: SnookerDartsPlayContext): SnookerColourChip[];
  tableCaption(this: SnookerDartsPlayContext): string;
  standings(this: SnookerDartsPlayContext): SnookerDartsStanding[];
}

/** One seat's Battleship Darts result: whether it won, ships sunk, hits declared and darts thrown. */
export type BattleshipDartsSeatResult = Pick<
  BattleshipDartsSeatState,
  "participantRef" | "sideKey" | "won" | "sunk" | "hits" | "darts"
>;

/** Stored final snapshot of a Battleship Darts session; `winningSideKey` is the seat that sank all eight ships. */
export type BattleshipDartsResultsSnapshot =
  SeatRaceResults<BattleshipDartsSeatResult>;

/** One standings row on the Battleship Darts results sheet: the winner first. */
export type BattleshipDartsStanding = Standing<
  BattleshipDartsSeatResult & { place: string }
>;

/** One seat's Neighbours result: whether it won, targets marked out of 23 and darts thrown. */
export type NeighboursSeatResult = Pick<
  NeighboursSeatState,
  "participantRef" | "sideKey" | "won" | "darts"
> & { targets: number };

/** Stored final snapshot of a Neighbours session; `winningSideKey` is the first seat to mark all 23 targets. */
export type NeighboursResultsSnapshot = SeatRaceResults<NeighboursSeatResult>;

/** One standings row on the Neighbours results sheet: the winner first. */
export type NeighboursStanding = Standing<
  NeighboursSeatResult & { place: string }
>;

/** One cell of the Neighbours scorecard: a number 1-20 or a special target, its label, and whether it is marked, open, offered as a pick, or picked. */
export type NeighboursCardCell = {
  target: number | NeighboursSpecialTarget;
  label: string;
  state: "marked" | "open" | "option" | "picked";
};

/** A dart held for the player's pick: the dart, the numbers on offer, how many to pick, and the picks so far. */
export type NeighboursPendingPick = {
  observation: DartObservation;
  options: number[];
  count: number;
  picks: number[];
};

/** Alpine context of the Neighbours play page: per-seat targets and darts readouts, the thrower's scorecard (eyebrow, 23 cells, caption), the dart held for a pick and the standings. */
export interface NeighboursPlayContext
  extends
    NumberBullMissRaceContext<
      NeighboursPlayContext,
      NeighboursSnapshot | NeighboursV2Snapshot,
      NeighboursEngine,
      NeighboursResultsSnapshot,
      NeighboursState
    >,
    SeatLabelReadouts<NeighboursPlayContext, "targets" | "darts"> {
  pending: NeighboursPendingPick | null;
  hiddenTurnKey: string | null;
  tapCell(this: NeighboursPlayContext, target: number): Promise<void>;
  cardLabel(this: NeighboursPlayContext): string;
  cardCells(this: NeighboursPlayContext): NeighboursCardCell[];
  cardCaption(this: NeighboursPlayContext): string;
  standings(this: NeighboursPlayContext): NeighboursStanding[];
}

/** One ship chip in Battleship Darts' fleet panel: the ship, its label, how many are afloat, and whether it is the pending call (hit or sunk), still open to call, or all sunk. */
export type BattleshipShipChip = {
  ship: BattleshipShipKey;
  label: string;
  count: number;
  afloat: number;
  state: "hit" | "sunk" | "open" | "gone";
};

/** Alpine context of the Battleship Darts play page: per-seat ships-sunk and hit-rate readouts, the fleet panel (ships afloat, ship chips, caption), the pending declaration and the standings. */
export interface BattleshipDartsPlayContext
  extends
    NumberBullMissRaceContext<
      BattleshipDartsPlayContext,
      BattleshipDartsSnapshot | BattleshipDartsV2Snapshot,
      BattleshipDartsEngine,
      BattleshipDartsResultsSnapshot,
      BattleshipDartsState
    >,
    SeatLabelReadouts<BattleshipDartsPlayContext, "sunk" | "rate"> {
  standings(this: BattleshipDartsPlayContext): BattleshipDartsStanding[];
  shipChips(this: BattleshipDartsPlayContext): BattleshipShipChip[];
  fleetLabel(this: BattleshipDartsPlayContext): string;
  fleetCaption(this: BattleshipDartsPlayContext): string;
  tapShip(this: BattleshipDartsPlayContext, ship: BattleshipShipKey): void;
  /** The defender's pending call for the next dart: a ship, hit or sunk. */
  call: { ship: BattleshipShipKey; sunk: boolean } | null;
  hiddenTurnKey: string | null;
}

/** Alpine context of the Lawn Darts play page: per-seat score, round ringers and total ringers readouts, and the standings. */
export interface LawnDartsPlayContext
  extends
    NumberBullMissRaceContext<
      LawnDartsPlayContext,
      LawnDartsSnapshot | LawnDartsV2Snapshot,
      LawnDartsEngine,
      LawnDartsResultsSnapshot,
      LawnDartsState
    >,
    SeatLabelReadouts<LawnDartsPlayContext, "score" | "round" | "ringers"> {
  standings(this: LawnDartsPlayContext): LawnDartsStanding[];
}

/** Alpine context of the Tennis Darts and Aces play pages: the thrower's half, per-seat point/games/sets/visit readouts and the standings. */
export interface TennisDartsPlayContext
  extends
    NumberBullMissRaceContext<
      TennisDartsPlayContext,
      TennisDartsSnapshot | TennisDartsV2Snapshot,
      TennisDartsEngine | AcesEngine,
      TennisDartsResultsSnapshot,
      TennisDartsState
    >,
    SeatLabelReadouts<
      TennisDartsPlayContext,
      "point" | "games" | "sets" | "visit"
    > {
  halfLabel(this: TennisDartsPlayContext): string;
  halfNumbers(this: TennisDartsPlayContext): readonly number[];
  pointCaption(this: TennisDartsPlayContext): string;
  standings(this: TennisDartsPlayContext): TennisDartsStanding[];
}

/** The seated board-game methods plus the number/bull/miss taps, a header subtitle and the visit preview (Indy 500, Castle). */
export interface NumberBullMissPlayMethods<
  C,
> extends SeatedBoardPlayMethods<C> {
  ring: MarksRing;
  setRing(this: C, ring: MarksRing): void;
  recordNumber(this: C, n: number): Promise<void>;
  recordBull(this: C): Promise<void>;
  recordMiss(this: C): Promise<void>;
  subtitle(this: C): string;
  previewSegments(this: C): GamePreviewSegment[];
}

/** Alpine context of the Indy 500 play page: play lifecycle, ring and tap handlers, starter-step state. */
export interface Indy500PlayContext
  extends
    PlayLifecycleContext<
      Indy500Snapshot | Indy500V2Snapshot,
      Indy500Engine,
      Indy500ResultsSnapshot
    >,
    NumberBullMissPlayMethods<Indy500PlayContext>,
    SeatLabelReadouts<Indy500PlayContext, "total" | "visit" | "pit" | "last"> {
  playAgainStarter: 0 | 1 | null;
  state(this: Indy500PlayContext): Indy500State | null;
}

/**
 * Alpine context of a seated number/bull/miss race play page (English
 * Cricket, Hare and Hounds, Football Darts, Warfare, Gold Hunt, Golf Darts,
 * Bowling Darts, DOLF):
 * play lifecycle, ring and tap handlers, the starter step and `state()`; each game adds its
 * `SeatLabelReadouts`.
 */
export interface NumberBullMissRaceContext<
  TSelf,
  TSnapshot,
  TEngine extends GameEngine<DartObservation, unknown>,
  TResults,
  TState,
>
  extends
    PlayLifecycleContext<TSnapshot, TEngine, TResults>,
    NumberBullMissPlayMethods<TSelf> {
  playAgainStarter: 0 | 1 | null;
  state(this: TSelf): TState | null;
}

/** Alpine context of the English Cricket play page: play lifecycle, ring and tap handlers, starter-step state. */
export interface EnglishCricketPlayContext
  extends
    NumberBullMissRaceContext<
      EnglishCricketPlayContext,
      EnglishCricketSnapshot | EnglishCricketV2Snapshot,
      EnglishCricketEngine,
      EnglishCricketResultsSnapshot,
      EnglishCricketState
    >,
    SeatLabelReadouts<
      EnglishCricketPlayContext,
      "runs" | "role" | "wickets" | "best"
    > {}

/** Alpine context of the Hare and Hounds play page: play lifecycle, ring and tap handlers, starter-step state. */
export interface HareAndHoundsPlayContext
  extends
    NumberBullMissRaceContext<
      HareAndHoundsPlayContext,
      HareAndHoundsSnapshot | HareAndHoundsV2Snapshot,
      HareAndHoundsEngine,
      HareAndHoundsResultsSnapshot,
      HareAndHoundsState
    >,
    SeatLabelReadouts<
      HareAndHoundsPlayContext,
      "aim" | "role" | "steps" | "gap"
    > {}

/** Alpine context of the Football Darts play page: play lifecycle, ring and tap handlers, starter-step state. */
export interface FootballDartsPlayContext
  extends
    NumberBullMissRaceContext<
      FootballDartsPlayContext,
      FootballDartsSnapshot | FootballDartsV2Snapshot,
      FootballDartsEngine,
      FootballDartsResultsSnapshot,
      FootballDartsState
    >,
    SeatLabelReadouts<
      FootballDartsPlayContext,
      "goals" | "toWin" | "ball" | "won"
    > {}

/** Alpine context of the Warfare play page: play lifecycle, ring and tap handlers, starter-step state. */
export interface WarfarePlayContext
  extends
    NumberBullMissRaceContext<
      WarfarePlayContext,
      WarfareSnapshot | WarfareV2Snapshot,
      WarfareEngine,
      WarfareResultsSnapshot,
      WarfareState
    >,
    SeatLabelReadouts<
      WarfarePlayContext,
      "soldiers" | "army" | "enemy" | "lost"
    > {}

/** Alpine context of the Gold Hunt play page: play lifecycle, ring and tap handlers, starter-step state. */
export interface GoldHuntPlayContext
  extends
    NumberBullMissRaceContext<
      GoldHuntPlayContext,
      GoldHuntSnapshot | GoldHuntV2Snapshot,
      GoldHuntEngine,
      GoldHuntResultsSnapshot,
      GoldHuntState
    >,
    SeatLabelReadouts<
      GoldHuntPlayContext,
      "gold" | "running" | "wraps" | "round"
    > {}

/** Alpine context of the Golf Darts play page: play lifecycle, ring and tap handlers, starter-step state and the Stop key. */
export interface GolfDartsPlayContext
  extends
    NumberBullMissRaceContext<
      GolfDartsPlayContext,
      GolfDartsSnapshot | GolfDartsV2Snapshot,
      GolfDartsEngine,
      GolfDartsResultsSnapshot,
      GolfDartsState
    >,
    SeatLabelReadouts<
      GolfDartsPlayContext,
      "strokes" | "hole" | "counting" | "last"
    > {
  canStop(this: GolfDartsPlayContext): boolean;
  stop(this: GolfDartsPlayContext): Promise<void>;
}

/** Alpine context of the Bowling Darts play page: play lifecycle, board handlers, starter-step state and the frame readouts. */
export interface BowlingDartsPlayContext
  extends
    NumberBullMissRaceContext<
      BowlingDartsPlayContext,
      BowlingDartsSnapshot,
      BowlingDartsEngine,
      BowlingDartsResultsSnapshot,
      BowlingDartsState
    >,
    SeatLabelReadouts<
      BowlingDartsPlayContext,
      "total" | "frame" | "standing" | "last"
    > {}

/** Alpine context of the DOLF play page: play lifecycle, ring and tap handlers, starter-step state and the hole readouts. */
export interface DolfPlayContext
  extends
    NumberBullMissRaceContext<
      DolfPlayContext,
      DolfSnapshot | DolfV2Snapshot,
      DolfEngine,
      DolfResultsSnapshot,
      DolfState
    >,
    SeatLabelReadouts<DolfPlayContext, "total" | "hole" | "left" | "now"> {}

/** Alpine context of the Castle play page: play lifecycle, ring and tap handlers, starter-step state. */
export interface CastlePlayContext
  extends
    PlayLifecycleContext<
      CastleSnapshot | CastleV2Snapshot,
      CastleEngine,
      CastleResultsSnapshot
    >,
    NumberBullMissPlayMethods<CastlePlayContext>,
    SeatLabelReadouts<CastlePlayContext, "bricks" | "number" | "toWin"> {
  playAgainStarter: 0 | 1 | null;
  state(this: CastlePlayContext): CastleState | null;
  rules(this: CastlePlayContext): typeof CASTLE_DEFAULTS;
}

/** Alpine context of the Ace play page: play lifecycle plus starter-step state. */
export type AcePlayContext = PlayLifecycleContext<
  AceSnapshot | AceV2Snapshot,
  AceEngine,
  AceResultsSnapshot
> & {
  starterOpen: boolean;
  playAgainStarter: 0 | 1 | null;
  requestPlayAgain(): unknown;
  playAgainStarterOptions(): StarterStepOptions;
  ring: MarksRing;
  setRing(this: AcePlayContext, ring: MarksRing): void;
  state(this: AcePlayContext): AceState | null;
  visitMarkers(this: AcePlayContext): BoardMarker[];
  recordDart(this: AcePlayContext, observation: DartObservation): Promise<void>;
  commitDart(this: AcePlayContext, observation: DartObservation): Promise<void>;
  isBullVisit(this: AcePlayContext): boolean;
  previewSegments(this: AcePlayContext): GamePreviewSegment[];
  recordNumber(this: AcePlayContext, n: number): Promise<void>;
  recordBull(this: AcePlayContext): Promise<void>;
  recordMiss(this: AcePlayContext): Promise<void>;
  targetLabelFor(this: AcePlayContext, seatRef: string): string;
  targetLabel(this: AcePlayContext): string;
  totalLabelFor(this: AcePlayContext, seatRef: string): string;
  totalLabel(this: AcePlayContext): string;
  visitLabelFor(this: AcePlayContext, seatRef: string): string;
  visitLabel(this: AcePlayContext): string;
  lastLabelFor(this: AcePlayContext, seatRef: string): string;
  lastLabel(this: AcePlayContext): string;
  subtitle(this: AcePlayContext): string;
  init(this: AcePlayContext): Promise<void>;
  retryReconciliation(this: AcePlayContext): Promise<void>;
  undoVisit(this: AcePlayContext): Promise<void>;
  uploadAndCompleteSession(this: AcePlayContext): Promise<void>;
  resultsTitle(this: AcePlayContext): string;
  roundRows(this: AcePlayContext): AceRoundRow[];
  back(this: AcePlayContext): Promise<void>;
  playAgain(this: AcePlayContext): Promise<void>;
  abandonAndExit(this: AcePlayContext): Promise<void>;
};

/** One row of the Ace results' round list: `R3 · 17` beside the seats' points (`3 – 1`). */
export type AceRoundRow = { label: string; points: string };

/** Alpine context of the Killer play page: play lifecycle plus starter-step state. */
export type KillerPlayContext = PlayLifecycleContext<
  KillerSnapshot,
  KillerEngine,
  KillerResultsSnapshot
> & {
  starterOpen: boolean;
  playAgainStarter: 0 | 1 | null;
  requestPlayAgain(): unknown;
  playAgainStarterOptions(): StarterStepOptions;
  ring: MarksRing;
  setRing(this: KillerPlayContext, ring: MarksRing): void;
  state(this: KillerPlayContext): KillerState | null;
  visitMarkers(this: KillerPlayContext): BoardMarker[];
  recordDart(
    this: KillerPlayContext,
    observation: DartObservation,
  ): Promise<void>;
  commitDart(
    this: KillerPlayContext,
    observation: DartObservation,
  ): Promise<void>;
  isBullVisit(this: KillerPlayContext): boolean;
  previewSegments(this: KillerPlayContext): GamePreviewSegment[];
  recordNumber(this: KillerPlayContext, n: number): Promise<void>;
  recordBull(this: KillerPlayContext): Promise<void>;
  recordMiss(this: KillerPlayContext): Promise<void>;
  livesLabelFor(this: KillerPlayContext, seatRef: string): string;
  livesLabel(this: KillerPlayContext): string;
  numberLabelFor(this: KillerPlayContext, seatRef: string): string;
  numberLabel(this: KillerPlayContext): string;
  statusLabelFor(this: KillerPlayContext, seatRef: string): string;
  statusLabel(this: KillerPlayContext): string;
  subtitle(this: KillerPlayContext): string;
  init(this: KillerPlayContext): Promise<void>;
  retryReconciliation(this: KillerPlayContext): Promise<void>;
  undoVisit(this: KillerPlayContext): Promise<void>;
  uploadAndCompleteSession(this: KillerPlayContext): Promise<void>;
  resultsTitle(this: KillerPlayContext): string;
  outOrderLabel(this: KillerPlayContext): string;
  back(this: KillerPlayContext): Promise<void>;
  playAgain(this: KillerPlayContext): Promise<void>;
  abandonAndExit(this: KillerPlayContext): Promise<void>;
};

/** One dart slot in Singles Training's visit preview — a resolved hit/miss mark (by training points, not board score), or a not-yet-thrown placeholder. */
export type SinglesPreviewSegment = { status: "hit" | "miss" | "empty" };

/** `status` is this seat's own outcome — asymmetric under HARD/EXTREME
 * elimination, where one seat can read `"LOST"` while the other reads
 * `"WON"` from the same match. `"COMPLETE"`/`"TIE"` are score-compare
 * outcomes and always agree between both seats. */
export type SinglesTrainingSeatResult = {
  participantRef: string;
  sideKey: string;
  points: number;
  misses: number;
  singles: number;
  doubles: number;
  trebles: number;
  accuracy: string;
  /** A timed run's result; `null` when untimed. */
  timed: SinglesTimedResult | null;
  status: "COMPLETE" | "TIE" | "WON" | "LOST";
};

/** What a timed Singles Training seat did: runs that cleared the last target, the best run's points, and where the clock stopped it. */
export type SinglesTimedResult = {
  runsCompleted: number;
  bestRun: number;
  runNumber: number;
  targetAtEnd: string;
};

export type SinglesTrainingResultsSnapshot = {
  winningSideKey: string | null;
  seats: SinglesTrainingSeatResult[];
};

export type SinglesTrainingPlayContext = PlayLifecycleContext<
  SinglesConfigSnapshot,
  SinglesTrainingEngine,
  SinglesTrainingResultsSnapshot
> & {
  botThrowing: boolean;
  botFlight: BotFlight | null;
  starterOpen: boolean;
  playAgainStarter: 0 | 1 | null;
  requestPlayAgain(): unknown;
  playAgainStarterOptions(): StarterStepOptions;
  timer: SegmentTimer | null;
  $watch(key: "$store.game.timerExpired", callback: () => void): void;
  isTimed(this: SinglesTrainingPlayContext): boolean;
  remainingLabel(this: SinglesTrainingPlayContext): string;
  finishIfExpired(this: SinglesTrainingPlayContext): Promise<void>;
  togglePause(this: SinglesTrainingPlayContext): void;
  destroy(this: SinglesTrainingPlayContext): void;
  bestRun(this: SinglesTrainingPlayContext): string;
  state(this: SinglesTrainingPlayContext): SinglesTrainingState | null;
  subtitle(this: SinglesTrainingPlayContext): string;
  visitMarkers(this: SinglesTrainingPlayContext): BoardMarker[];
  recordDart(
    this: SinglesTrainingPlayContext,
    observation: DartObservation,
  ): Promise<void>;
  currentTargetLabelFor(
    this: SinglesTrainingPlayContext,
    seatRef: string,
  ): string;
  currentTargetLabel(this: SinglesTrainingPlayContext): string;
  currentPointsFor(this: SinglesTrainingPlayContext, seatRef: string): string;
  currentPoints(this: SinglesTrainingPlayContext): string;
  isBullVisit(this: SinglesTrainingPlayContext): boolean;
  previewSegments(this: SinglesTrainingPlayContext): SinglesPreviewSegment[];
  missCountFor(this: SinglesTrainingPlayContext, seatRef: string): string;
  missCount(this: SinglesTrainingPlayContext): string;
  singleCountFor(this: SinglesTrainingPlayContext, seatRef: string): string;
  singleCount(this: SinglesTrainingPlayContext): string;
  doubleCountFor(this: SinglesTrainingPlayContext, seatRef: string): string;
  doubleCount(this: SinglesTrainingPlayContext): string;
  trebleCountFor(this: SinglesTrainingPlayContext, seatRef: string): string;
  trebleCount(this: SinglesTrainingPlayContext): string;
  init(this: SinglesTrainingPlayContext): Promise<void>;
  retryReconciliation(this: SinglesTrainingPlayContext): Promise<void>;
  recordTap(
    this: SinglesTrainingPlayContext,
    ring: "SINGLE" | "DOUBLE" | "TREBLE" | "MISS",
  ): Promise<void>;
  commitDart(
    this: SinglesTrainingPlayContext,
    observation: DartObservation,
  ): Promise<void>;
  maybeRunBotVisit(this: SinglesTrainingPlayContext): Promise<void>;
  undoVisit(this: SinglesTrainingPlayContext): Promise<void>;
  uploadAndCompleteSession(this: SinglesTrainingPlayContext): Promise<void>;
  resultsTitle(this: SinglesTrainingPlayContext): string;
  back(this: SinglesTrainingPlayContext): Promise<void>;
  playAgain(this: SinglesTrainingPlayContext): Promise<void>;
  abandonAndExit(this: SinglesTrainingPlayContext): Promise<void>;
};

/** One dart slot in Doubles Training's visit preview — a resolved hit/miss mark (against the visit's own intended double/bull), or a not-yet-thrown placeholder. */
export type DoublesPreviewSegment = { status: "hit" | "miss" | "empty" };

export type DoublesTrainingSetupContext = PresetSetupContext & {
  mode: DoublesTrainingSnapshot["mode"];
  orderMode: TargetOrderMode;
  durationType: "UNTIMED" | "MINUTES";
  durationValue: number | string | null;
  showsDuration(this: DoublesTrainingSetupContext): boolean;
};

export type ShanghaiSetupContext = PresetSetupContext & {
  difficulty: "NORMAL" | "HARD";
  range: "1-20" | "1-10" | "1-7" | "11-20" | "13-20";
  winRule: "INSTANT" | "SCORE_ONLY";
  durationType: ShanghaiV4Snapshot["durationType"];
  durationValue: number | null;
  isTimed(): boolean;
};

/** The play snapshot of any Shanghai ruleset version. */
export type ShanghaiConfigSnapshot =
  | ShanghaiSnapshot
  | ShanghaiV2Snapshot
  | ShanghaiV3Snapshot
  | ShanghaiV4Snapshot;

/**
 * 121 keeps a hand-written setup context, like `501`/Score Training, rather
 * than `PresetSetupContext`: it needs a TARGET/ROUNDS/MINUTES picker with a
 * clamped `duration_value`, the same shape Score Training's own hand-written
 * context already carries. `dartBudget` is a string because a segment
 * control binds string values.
 */
export type OneTwentyOneSetupContext = SetupSessionContext & {
  presets: ConfigurationPresetData[];
  durationType: OneTwentyOneDurationType;
  durationValue: number | string | null;
  dartBudget: "3" | "6" | "9";
  failRule: OneTwentyOneV3Snapshot["failRule"];
  safehouse: boolean;
  $watch(
    key: "durationType",
    callback: (value: OneTwentyOneDurationType) => void,
  ): void;
  init(this: OneTwentyOneSetupContext): Promise<void>;
  selectMode(
    this: OneTwentyOneSetupContext,
    type: OneTwentyOneDurationType,
  ): void;
  presetForMode(
    this: OneTwentyOneSetupContext,
    type: OneTwentyOneDurationType,
  ): ConfigurationPresetData | undefined;
  addGuest(this: OneTwentyOneSetupContext): void;
  addBot(this: OneTwentyOneSetupContext): void;
  forceTargetIfGuested(this: OneTwentyOneSetupContext): void;
  start(this: OneTwentyOneSetupContext): Promise<void>;
};

/** One Car Rally segment as the setup form edits it; `obstacle` needs two hits. */
export type RallyFormSegment = { number: number; obstacle: boolean };

/**
 * Around the Clock setup: the V5 settings on top of the shared preset
 * controller. A seated bot resolves the session to V1 and hides them;
 * `durationValue` is the raw minutes input (a string while typed). `course`
 * always holds the full-length course, of which `courseLength` segments play.
 */
export type AroundTheClockSetupContext = PresetSetupContext & {
  variant: AroundTheClockV5Snapshot["variant"];
  pathDirection: AroundTheClockV5Snapshot["pathDirection"];
  oddsFirst: boolean;
  segmentRule: AroundTheClockV5Snapshot["segmentRule"];
  difficulty: AroundTheClockV5Snapshot["difficulty"];
  onFail: AroundTheClockV5Snapshot["onFail"];
  durationType: AroundTheClockV5Snapshot["durationType"];
  durationValue: number | string | null;
  lives: boolean;
  bedRule: NonNullable<AroundTheClockV5Snapshot["bedRule"]>;
  course: RallyFormSegment[];
  courseLength: number;
  segmentOptions(this: AroundTheClockSetupContext): {
    value: string;
    label: string;
  }[];
  showsOddsFirst(this: AroundTheClockSetupContext): boolean;
  showsOnFail(this: AroundTheClockSetupContext): boolean;
};

export type DoublesTrainingSeatResult = {
  participantRef: string;
  sideKey: string;
  hits: number;
  on1st: number;
  on2nd: number;
  on3rd: number;
  accuracy: string;
  misses: number;
  /** Present on a seat that ended game over; absent on every other seat. */
  gameOver?: true;
} & Partial<DoublesTrainingTimedResult>;

/** What a timed session adds to its seat's results: completed runs, the best of them in words (null without one), the target it stood on and the darts thrown. */
export type DoublesTrainingTimedResult = {
  runs: number;
  bestRun: string | null;
  reached: string;
  dartsThrown: number;
};

export type DoublesTrainingResultsSnapshot = {
  status: "COMPLETE" | "TIE";
  winningSideKey: string | null;
  seats: DoublesTrainingSeatResult[];
};

export type DoublesTrainingPlayContext = PlayLifecycleContext<
  DoublesTrainingSnapshot,
  DoublesTrainingEngine,
  DoublesTrainingResultsSnapshot
> & {
  botThrowing: boolean;
  botFlight: BotFlight | null;
  starterOpen: boolean;
  playAgainStarter: 0 | 1 | null;
  requestPlayAgain(): unknown;
  playAgainStarterOptions(): StarterStepOptions;
  state(this: DoublesTrainingPlayContext): DoublesTrainingState | null;
  subtitle(this: DoublesTrainingPlayContext): string;
  timer: SegmentTimer | null;
  $watch(key: "$store.game.timerExpired", callback: () => void): void;
  isTimed(this: DoublesTrainingPlayContext): boolean;
  runCount(this: DoublesTrainingPlayContext): string;
  remainingLabel(this: DoublesTrainingPlayContext): string;
  finishIfExpired(): Promise<void>;
  togglePause(this: DoublesTrainingPlayContext): void;
  destroy(this: DoublesTrainingPlayContext): void;
  visitMarkers(this: DoublesTrainingPlayContext): BoardMarker[];
  recordDart(
    this: DoublesTrainingPlayContext,
    observation: DartObservation,
  ): Promise<void>;
  currentTargetLabelFor(
    this: DoublesTrainingPlayContext,
    seatRef: string,
  ): string;
  currentTargetLabel(this: DoublesTrainingPlayContext): string;
  hitCountFor(this: DoublesTrainingPlayContext, seatRef: string): string;
  hitCount(this: DoublesTrainingPlayContext): string;
  missCountFor(this: DoublesTrainingPlayContext, seatRef: string): string;
  missCount(this: DoublesTrainingPlayContext): string;
  previewSegments(this: DoublesTrainingPlayContext): DoublesPreviewSegment[];
  init(this: DoublesTrainingPlayContext): Promise<void>;
  retryReconciliation(this: DoublesTrainingPlayContext): Promise<void>;
  recordTap(this: DoublesTrainingPlayContext, hit: boolean): Promise<void>;
  commitDart(
    this: DoublesTrainingPlayContext,
    observation: DartObservation,
  ): Promise<void>;
  maybeRunBotVisit(this: DoublesTrainingPlayContext): Promise<void>;
  undoVisit(this: DoublesTrainingPlayContext): Promise<void>;
  uploadAndCompleteSession(this: DoublesTrainingPlayContext): Promise<void>;
  resultsTitle(this: DoublesTrainingPlayContext): string;
  back(this: DoublesTrainingPlayContext): Promise<void>;
  playAgain(this: DoublesTrainingPlayContext): Promise<void>;
  abandonAndExit(this: DoublesTrainingPlayContext): Promise<void>;
};

/** One dart slot in Shanghai's visit preview — a resolved hit/miss mark (against the round's own number), or a not-yet-thrown placeholder. */
export type ShanghaiPreviewSegment = { status: "hit" | "miss" | "empty" };

/** One seat's own results stats. `round` is 1-indexed: the round that seat
 * ended on — always 20 for a `COMPLETE`/`TIE` session, the round the
 * Shanghai landed on for a `SHANGHAI` one (the losing seat in a
 * Shanghai-ending 1v1 session may show an earlier round, if the match ended
 * before its own turn came back around). `accuracy` is that seat's hits
 * (darts landing on its own round's assigned number) over darts thrown,
 * formatted as a percentage, `"0%"` when it never threw a dart (e.g. the
 * losing seat in a 1v1 session that ended on the opening seat's own
 * round-1 Shanghai). `trebles`/`doubles`/`singles` are raw zone tallies
 * over every dart that seat threw, independent of whether it hit that
 * round's own target — a bull hit or a miss increments none of the three. */
export type ShanghaiSeatResult = {
  participantRef: string;
  sideKey: string;
  score: number;
  round: number;
  accuracy: string;
  trebles: number;
  doubles: number;
  singles: number;
  /** Finished runs, the best of them and the number reached: a timed game only. */
  runs?: number;
  bestRun?: string;
  targetAtEnd?: string;
};

/** `status` mirrors the match-level `ShanghaiState.status`, not any one
 * seat's own status — a solo session's own status and the match status
 * always coincide, but only the match status can read `TIE`. `seats` has
 * one entry per configured seat (1 for solo, 2 for 1v1), in the same order
 * `$store.game.seats` is already in. */
export type ShanghaiResultsSnapshot = {
  status: "SHANGHAI" | "COMPLETE" | "TIE";
  winningSideKey: string | null;
  seats: ShanghaiSeatResult[];
};

export type ShanghaiPlayContext = PlayLifecycleContext<
  ShanghaiConfigSnapshot,
  ShanghaiEngine,
  ShanghaiResultsSnapshot
> & {
  botThrowing: boolean;
  botFlight: BotFlight | null;
  starterOpen: boolean;
  playAgainStarter: 0 | 1 | null;
  requestPlayAgain(): unknown;
  playAgainStarterOptions(): StarterStepOptions;
  timer: SegmentTimer | null;
  $watch(key: "$store.game.timerExpired", callback: () => void): void;
  remainingLabel(this: ShanghaiPlayContext): string;
  finishIfExpired(): Promise<void>;
  isTimed(this: ShanghaiPlayContext): boolean;
  bestRunFor(this: ShanghaiPlayContext, seatRef: string): string;
  bestRun(this: ShanghaiPlayContext): string;
  visitMarkers(this: ShanghaiPlayContext): BoardMarker[];
  recordDart(
    this: ShanghaiPlayContext,
    observation: DartObservation,
  ): Promise<void>;
  state(this: ShanghaiPlayContext): ShanghaiState | null;
  subtitle(this: ShanghaiPlayContext): string;
  currentTargetLabelFor(this: ShanghaiPlayContext, seatRef: string): string;
  currentTargetLabel(this: ShanghaiPlayContext): string;
  roundLabelFor(this: ShanghaiPlayContext, seatRef: string): string;
  roundLabel(this: ShanghaiPlayContext): string;
  currentScoreFor(this: ShanghaiPlayContext, seatRef: string): string;
  currentScore(this: ShanghaiPlayContext): string;
  isBullVisit(this: ShanghaiPlayContext): boolean;
  previewSegments(this: ShanghaiPlayContext): ShanghaiPreviewSegment[];
  init(this: ShanghaiPlayContext): Promise<void>;
  retryReconciliation(this: ShanghaiPlayContext): Promise<void>;
  recordTap(
    this: ShanghaiPlayContext,
    ring: "SINGLE" | "DOUBLE" | "TREBLE" | "MISS",
  ): Promise<void>;
  commitDart(
    this: ShanghaiPlayContext,
    observation: DartObservation,
  ): Promise<void>;
  maybeRunBotVisit(this: ShanghaiPlayContext): Promise<void>;
  undoVisit(this: ShanghaiPlayContext): Promise<void>;
  uploadAndCompleteSession(this: ShanghaiPlayContext): Promise<void>;
  resultsTitle(this: ShanghaiPlayContext): string;
  back(this: ShanghaiPlayContext): Promise<void>;
  playAgain(this: ShanghaiPlayContext): Promise<void>;
  abandonAndExit(this: ShanghaiPlayContext): Promise<void>;
};

/** One dart slot in Around the Clock's visit preview — a resolved hit/miss mark, or a not-yet-thrown placeholder. Every tap this game's recreational input renders is relative to whatever target was active the instant it was thrown, so a non-MISS tap is always a hit — but a VISUAL_BOARD dart can land on any number, so hit/miss is resolved by replaying the target-progression rules (`isAroundTheClockHit`), the same way Shanghai's preview does. */
export type AroundTheClockPreviewSegment = {
  status: "hit" | "miss" | "empty";
};

/** One seat's own results stats, replayed from its own completed turns.
 * `accuracy` is genuine target hits over darts thrown, formatted as a
 * percentage rounded to 2 decimals. */
/** `laps` is set for a timed run only, null otherwise. `targetAtEnd` is set where a seat can end short of its path's end: timed, lives, game over, a race or Three in a Bed. `lives` are those left in a Nine Lives run; `out` marks a seat that ended on zero lives or a failed visit. */
export type AroundTheClockSeatResult = {
  participantRef: string;
  sideKey: string;
  turns: number;
  accuracy: string;
  totalDarts: number;
  laps: number | null;
  targetAtEnd: string | null;
  lives?: number;
  out?: boolean;
};

/** `winningSideKey` is resolved by the engine under the session's own ending;
 * `null` for a solo session or a TIE. `status` mirrors the engine's own
 * completion state: `COMPLETE` for a solo session or a decided 1v1 match,
 * `TIE` when the seats finished level — the only way
 * callers can tell a genuine tie apart from a solo session, since both leave
 * `winningSideKey` `null`. `seats` has one entry per configured seat (1 for
 * solo, 2 for 1v1), in `$store.game.seats` order. */
export type AroundTheClockResultsSnapshot = {
  status: "COMPLETE" | "TIE";
  winningSideKey: string | null;
  seats: AroundTheClockSeatResult[];
};

/** The config snapshots the Around the Clock play page serves. */
export type AroundTheClockConfigSnapshot =
  | AroundTheClockSnapshot
  | AroundTheClockV2Snapshot
  | AroundTheClockV3Snapshot
  | AroundTheClockV5Snapshot;

export type AroundTheClockPlayContext = PlayLifecycleContext<
  AroundTheClockConfigSnapshot,
  AroundTheClockEngine,
  AroundTheClockResultsSnapshot
> & {
  botThrowing: boolean;
  botFlight: BotFlight | null;
  starterOpen: boolean;
  playAgainStarter: 0 | 1 | null;
  requestPlayAgain(): unknown;
  playAgainStarterOptions(): StarterStepOptions;
  timer: SegmentTimer | null;
  $watch(key: "$store.game.timerExpired", callback: () => void): void;
  hasLives(this: AroundTheClockPlayContext): boolean;
  showsReached(this: AroundTheClockPlayContext): boolean;
  isTimed(this: AroundTheClockPlayContext): boolean;
  laps(this: AroundTheClockPlayContext): number;
  livesLeftFor(this: AroundTheClockPlayContext, seatRef: string): string;
  livesLeft(this: AroundTheClockPlayContext): string;
  remainingLabel(this: AroundTheClockPlayContext): string;
  title(this: AroundTheClockPlayContext): string;
  subtitle(this: AroundTheClockPlayContext): string;
  hitsToGoFor(this: AroundTheClockPlayContext, seatRef: string): string;
  hitsToGo(this: AroundTheClockPlayContext): string;
  hitsToClearFor(this: AroundTheClockPlayContext, seatRef: string): string;
  hitsToClear(this: AroundTheClockPlayContext): string;
  finishIfExpired(this: AroundTheClockPlayContext): Promise<void>;
  togglePause(this: AroundTheClockPlayContext): void;
  destroy(this: AroundTheClockPlayContext): void;
  visitMarkers(this: AroundTheClockPlayContext): BoardMarker[];
  recordDart(
    this: AroundTheClockPlayContext,
    observation: DartObservation,
  ): Promise<void>;
  state(this: AroundTheClockPlayContext): AroundTheClockState | null;
  activeSeatState(
    this: AroundTheClockPlayContext,
  ): AroundTheClockSeatState | null;
  currentTargetLabelFor(
    this: AroundTheClockPlayContext,
    seatRef: string,
  ): string;
  currentTargetLabel(this: AroundTheClockPlayContext): string;
  currentTargetNumber(this: AroundTheClockPlayContext): string;
  turnsSoFarFor(this: AroundTheClockPlayContext, seatRef: string): string;
  turnsSoFar(this: AroundTheClockPlayContext): string;
  accuracyFor(this: AroundTheClockPlayContext, seatRef: string): string;
  accuracy(this: AroundTheClockPlayContext): string;
  isBullVisit(this: AroundTheClockPlayContext): boolean;
  previewSegments(
    this: AroundTheClockPlayContext,
  ): AroundTheClockPreviewSegment[];
  init(this: AroundTheClockPlayContext): Promise<void>;
  retryReconciliation(this: AroundTheClockPlayContext): Promise<void>;
  recordTap(
    this: AroundTheClockPlayContext,
    ring: "SINGLE" | "DOUBLE" | "TREBLE" | "MISS",
  ): Promise<void>;
  commitDart(
    this: AroundTheClockPlayContext,
    observation: DartObservation,
  ): Promise<void>;
  maybeRunBotVisit(this: AroundTheClockPlayContext): Promise<void>;
  undoVisit(this: AroundTheClockPlayContext): Promise<void>;
  uploadAndCompleteSession(this: AroundTheClockPlayContext): Promise<void>;
  resultsTitle(this: AroundTheClockPlayContext): string;
  back(this: AroundTheClockPlayContext): Promise<void>;
  playAgain(this: AroundTheClockPlayContext): Promise<void>;
  abandonAndExit(this: AroundTheClockPlayContext): Promise<void>;
};

/** How many people the games-page filter seats. */
export type PlayerCount = 1 | 2 | 3 | 4;

/** An opponent the games-page filter asks a game to seat. */
export type OpponentKey = "GUEST" | "DARTBOT";

/** How the games page orders its cards: grouped by section, or one flat list. */
export type GamesOrder = "SUGGESTED" | "A_Z" | "EASIEST";

/** The games-page filter: every set facet must hold; within a facet, any value does. */
export type GamesFilter = {
  players: PlayerCount | null;
  opponents: OpponentKey[];
  levels: DifficultyLevel[];
  skills: string[];
  order: GamesOrder;
};

/** What the filter reads about one card: seat range from code, difficulty and skills from the catalog tags. */
export type GameCardFacts = {
  title: string;
  range: PlayerRange;
  level: DifficultyLevel | null;
  skills: string[];
};

/** One pressable option of a filter-sheet facet; `value` is a JS literal (`null`, `2`, `'GUEST'`). */
export type FilterOption = {
  value: string;
  name: string;
  icon?: "person" | "people" | "bot";
  level?: DifficultyLevel;
  ariaLabel?: string;
};

/** One filter-sheet facet; `$value` in the expressions stands for an option's `value`. */
export type FilterSheetGroup = {
  label: string;
  layout: "track" | "chips";
  options: FilterOption[];
  selectedExpr: string;
  selectExpr: string;
};

/** One applied-filter chip: `key` names the facet value it removes. */
export type FilterChip = { key: string; label: string };

/**
 * Games-page state. `activeRulesetKeys` holds every ACTIVE session's ruleset,
 * not one: the single-active-session index keys on `(player_id, game_type_id)`,
 * so one session per game type can be running at the same time.
 */
export type GamesIndexContext = {
  activeRulesetKeys: string[];
  filter: GamesFilter;
  draft: GamesFilter;
  sheetOpen: boolean;
  sessionsLoading: boolean;
  catalogTags: CatalogTagsResponse | null;
  tagsLoading: boolean;
  $store: {
    settings: {
      captureModeKey: string;
      inputModeKey: string;
      loading?: boolean;
    };
    activeSessions: ActiveSessionsStore;
  };
  init(this: GamesIndexContext): Promise<void>;
  loading(this: GamesIndexContext): boolean;
  gameTags(
    this: GamesIndexContext,
    gameTypeKey: string,
    cardKey?: string,
  ): CatalogTag[];
  gameLevel(
    this: GamesIndexContext,
    gameTypeKey: string,
    cardKey?: string,
  ): DifficultyLevel | null;
  isVisible(
    this: GamesIndexContext,
    rulesetVersionKey: RulesetVersionKey,
  ): boolean;
  analyticsMode(this: GamesIndexContext): boolean;
  groupVisible(this: GamesIndexContext, groupKey: GameGroupKey): boolean;
  groupStyle(
    this: GamesIndexContext,
    groupKey: GameGroupKey,
  ): Record<string, string>;
  noneVisible(this: GamesIndexContext): boolean;
  facts(this: GamesIndexContext, rulesetVersionKey: string): GameCardFacts;
  isShown(
    this: GamesIndexContext,
    rulesetVersionKey: RulesetVersionKey,
  ): boolean;
  sectionVisible(this: GamesIndexContext, sectionKey: GameSectionKey): boolean;
  sorted(this: GamesIndexContext): boolean;
  rankStyle(
    this: GamesIndexContext,
    rulesetVersionKey: string,
  ): { order: string };
  leadRow(this: GamesIndexContext, rulesetVersionKey: string): boolean;
  shownCount(this: GamesIndexContext): number;
  visibleCount(this: GamesIndexContext): number;
  noMatches(this: GamesIndexContext): boolean;
  filterCount(this: GamesIndexContext): number;
  filterChips(this: GamesIndexContext): FilterChip[];
  removeChip(this: GamesIndexContext, key: string): void;
  clearFilter(this: GamesIndexContext): void;
  openSheet(this: GamesIndexContext): void;
  closeSheet(this: GamesIndexContext): void;
  applySheet(this: GamesIndexContext): void;
  resetDraft(this: GamesIndexContext): void;
  setDraftPlayers(this: GamesIndexContext, players: PlayerCount | null): void;
  toggleDraftOpponent(this: GamesIndexContext, opponent: OpponentKey): void;
  toggleDraftLevel(this: GamesIndexContext, level: DifficultyLevel): void;
  toggleDraftSkill(this: GamesIndexContext, skill: string): void;
  setDraftOrder(this: GamesIndexContext, order: GamesOrder): void;
  draftCount(this: GamesIndexContext): number;
};

/** One card of the home resume deck: a session's title, setup route and progress; `local` is true when this device holds the session and can resume it. */
export type ResumeCard = {
  sessionId: string;
  title: string;
  href: string;
  started: string;
  local: boolean;
  detail: string;
  big: { value: string; label: string } | null;
};

/** Animation phase of the resume deck: at rest, top card leaving, next card rising, previous card entering. */
export type ResumeDeckPhase = "idle" | "go" | "snap" | "back";

/** Which way the resume deck is stepping. */
export type DeckDirection = "next" | "prev";

/**
 * How one rendered deck card is moving. `leaving`/`parked`/`entering` carry a
 * `next` step's old top off-left and back into the back slot; `exiting`/
 * `staged`/`entering` carry a `prev` step's card out of the back slot and in
 * on top.
 */
export type DeckSlotState =
  "rest" | "leaving" | "parked" | "exiting" | "staged" | "entering";

/** One rendered resume-deck card: its depth slot (0 = front) and motion. */
export type DeckSlot = {
  card: ResumeCard;
  depth: 0 | 1 | 2;
  state: DeckSlotState;
};

/** The `activeSessions` store: the page's one shared active-sessions fetch. */
export type ActiveSessionsStore = {
  sessions: SessionActiveData[];
  loaded: boolean;
  failed: boolean;
  load(this: ActiveSessionsStore): Promise<void>;
};

/** The `game` store's per-session record lookup that reconciliation drives. */
export type DeviceSessionRecords = {
  recordFor(gameTypeKey: string): { sessionId: string } | null;
  select(sessionId: string): boolean;
  drop(sessionId: string): void;
};

/** The `game` store's records as the active-sessions load reads and drops them. */
export type DeviceRecordsAccess = {
  records(): Readonly<Record<string, LocalGame>>;
  drop(sessionId: string): void;
};

/** One `game` store record, as the resume deck overlays it onto its server-fetched cards. */
export type LocalGame = {
  sessionId: string | null;
  rulesetVersionKey: string | null;
  configSnapshot: unknown;
  stages: StageFact[];
  turns: TurnFact[];
};

/** Home resume-deck state and methods, as bound to `this` by the `resumeDeck` factory. */
export type ResumeDeckContext = {
  cards: ResumeCard[];
  index: number;
  phase: ResumeDeckPhase;
  loading: boolean;
  failed: boolean;
  swipeX: number | null;
  swipeY: number | null;
  from: number | null;
  direction: DeckDirection | null;
  animTimers: ReturnType<typeof setTimeout>[];
  $store: {
    game: { records: Readonly<Record<string, LocalGame>> };
    activeSessions: ActiveSessionsStore;
  };
  init(this: ResumeDeckContext): Promise<void>;
  top(this: ResumeDeckContext): ResumeCard | null;
  position(this: ResumeDeckContext): string;
  deckSlots(this: ResumeDeckContext): DeckSlot[];
  deckView(this: ResumeDeckContext): DeckSlot[];
  visible(this: ResumeDeckContext): boolean;
  next(this: ResumeDeckContext): void;
  prev(this: ResumeDeckContext): void;
  swipeStart(this: ResumeDeckContext, event: PointerEvent): void;
  swipeEnd(this: ResumeDeckContext, event: PointerEvent): void;
  swipeCancel(this: ResumeDeckContext): void;
  resume(this: ResumeDeckContext): void;
  navigate(this: ResumeDeckContext, path: string): void;
};

/**
 * The opponent-slot state a setup screen's guest/DartBot modal drives.
 * `bot` and a guest are mutually exclusive. `pendingBotLevel` is the
 * chooser's slider value; `showBotLevelPicker` selects which step of the
 * chooser is shown. All four fields are optional — only DartBot-enabled
 * screens set them.
 */
export type GuestListContext = {
  guests: { displayName: string }[];
  newGuestName: string;
  showAddGuestModal: boolean;
  bot?: { level: number } | null;
  showOpponentChooser?: boolean;
  pendingBotLevel?: number;
  showBotLevelPicker?: boolean;
};

/** A play-screen value written once; expanded per scoreboard by `SeatedPlayScreen` (#915). */
export type Expr = (c: Call) => string;

/** How the who-throws-first step decides: a bull-off or a coin toss. */
export type StarterMethod = "bull" | "coin";

/** Where a bull-off stands: entering darts, Dartbot's throw, measuring, result. */
export type BullOffPhase =
  "enter" | "wait" | "aim" | "fly" | "hit" | "land" | "measure" | "result";

/** Where a coin toss stands: waiting for the call, in the air, landed. */
export type CoinPhase = "pick" | "flip" | "result";

/** What the step is told by the page that hosts it. */
export type StarterStepOptions = {
  sides: () => [string, string];
  opponentIsBot: () => boolean;
  onResolve: (starterIndex: 0 | 1) => void;
  onCancel: () => void;
  random?: () => number;
  wait?: (ms: number) => Promise<void>;
  storage?: Pick<Storage, "getItem" | "setItem">;
};

/** What `attemptCheckoutHints` reads from a play page. */
export type AttemptHintContext = {
  $store: {
    game: {
      turns: TurnFact[];
      configSnapshot: { maxDartsPerTurn: number } | null;
    };
    checkoutHints?: { enabled: boolean };
  };
  state(): { activeParticipantRef: string } | null;
  remainingInAttemptFor(seatRef: string): number;
  checkoutHintFor(seatRef: string): string;
};

/** What a failed upload or completion call can carry: an API or auth error code, and a message. */
export type SaveFailure = { code?: unknown; message?: string };

/** The configuration a 121 session was created with, of whichever ruleset version. */
export type OneTwentyOneSessionConfig = NonNullable<
  OneTwentyOnePlayContext["$store"]["game"]["configSnapshot"]
>;
