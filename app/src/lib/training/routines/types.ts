import type { TrainingEngine, ExerciseEngine } from "@modules/interfaces";
import type {
  WarmUpState,
  RoutineStepSummary,
  RoutineDurationResult,
  SessionContextRow,
} from "@modules/types";
import type { SegmentTimer } from "@modules/ui/segment-timer.module";
import type { SessionClock } from "@modules/ui/session-clock.module";
import type {
  StartTrainingResponseData,
  StartTrainingStepResponseData,
  RoutineSummaryData,
  RoutineExecutionData,
  ExerciseTemplateCatalogEntryData,
} from "@client/api/types";
import type { SwitchingEngine } from "@modules/training/exercises/switching.engine.module";
import type { DoublePatternEngine } from "@modules/training/exercises/double-pattern.engine.module";
import type { TargetScoringEngine } from "@modules/training/exercises/target-scoring.engine.module";
import type { SwitchingChainEngine } from "@modules/training/exercises/switching-chain.engine.module";
import type { ScoreThresholdEngine } from "@modules/training/exercises/score-threshold.engine.module";
import type { BullseyeCheckoutEngine } from "@modules/training/exercises/bullseye-checkout.engine.module";
import type { BullUpEngine } from "@modules/training/exercises/bull-up.engine.module";
import type { CheckoutSequenceEngine } from "@modules/training/exercises/checkout-sequence.engine.module";
import type { RandomCheckoutEngine } from "@modules/training/exercises/random-checkout.engine.module";
import type { HitCountEngine } from "@modules/training/exercises/hit-count.engine.module";
import type { SwitchbladeEngine } from "@modules/training/exercises/switchblade.engine.module";
import type { DoublesLockEngine } from "@modules/training/exercises/doubles-lock.engine.module";
import type { HalveItEngine } from "@modules/training/exercises/halve-it.engine.module";
import type { SnakesLaddersEngine } from "@modules/training/exercises/snakes-ladders.engine.module";
import type { VisitPathEngine } from "@modules/training/exercises/visit-path.engine.module";
import type { DoublesCountdownEngine } from "@modules/training/exercises/doubles-countdown.engine.module";
import type { MarksToCloseEngine } from "@modules/training/exercises/marks-to-close.engine.module";
import type { BullRunEngine } from "@modules/training/exercises/bull-run.engine.module";
import type { CheckoutPyramidEngine } from "@modules/training/exercises/checkout-pyramid.engine.module";
import type { SetupFinishEngine } from "@modules/training/exercises/setup-finish.engine.module";
import type { HalvingDoublesEngine } from "@modules/training/exercises/halving-doubles.engine.module";
import type { CheckoutTiersEngine } from "@modules/training/exercises/checkout-tiers.engine.module";
import type { JdcChallengeEngine } from "@modules/training/exercises/jdc-challenge.engine.module";
import type { CloseSequenceEngine } from "@modules/training/exercises/close-sequence.engine.module";
import type { ExactTotalEngine } from "@modules/training/exercises/exact-total.engine.module";
import type { CricketNumbersEngine } from "@modules/training/exercises/cricket-numbers.engine.module";
import type { DoubleDownEngine } from "@modules/training/exercises/double-down.engine.module";
import type { RandomTargetsEngine } from "@modules/training/exercises/random-targets.engine.module";
import type { DartFact, DartObservation } from "@modules/types";
import type {
  BoardMarker,
  CatalogTag,
  CatalogTagsResponse,
  DifficultyLevel,
  FilterChip,
  PreviewSegment,
  SectionRingPaths,
} from "@lib/types";
import type { gameStep } from "./game-step.data";
import type { StepAdapter } from "./adapters/interfaces";
import type { trainingSessionStore } from "@stores/training-session.store";
import type { routineStatsStore } from "@stores/routine-stats.store";

export * from "./adapters/types";

/** How a thrown exercise dart reads in the visit preview. */
export type DartJudgement = "hit" | "miss" | "value";

/** The preview rules an exercise follows: how its darts are judged and its empty slots captioned. */
export type ExercisePreviewFamily =
  | "switching"
  | "doublePattern"
  | "targetScoring"
  | "switchingChain"
  | "freeAim"
  | "bullseye"
  | "hitCount"
  | "switchblade"
  | "doublesLock"
  | "halveIt"
  | "marks"
  | "setupFinish"
  | "halvingDoubles"
  | "jdcChallenge"
  | "randomTargets";

/** The engine slots `exerciseFamily()` reads. */
export type ExerciseEngineSlots = Pick<
  RoutinePlayContext,
  | "switchingEngine"
  | "doublePatternEngine"
  | "targetScoringEngine"
  | "switchingChainEngine"
  | "scoreThresholdEngine"
  | "bullseyeCheckoutEngine"
  | "checkoutSequenceEngine"
  | "randomCheckoutEngine"
  | "hitCountEngine"
  | "switchbladeEngine"
  | "doublesLockEngine"
  | "halveItEngine"
  | "snakesLaddersEngine"
  | "visitPathEngine"
  | "doublesCountdownEngine"
  | "marksToCloseEngine"
  | "bullRunEngine"
  | "checkoutPyramidEngine"
  | "setupFinishEngine"
  | "halvingDoublesEngine"
  | "checkoutTiersEngine"
  | "jdcChallengeEngine"
  | "closeSequenceEngine"
  | "exactTotalEngine"
  | "cricketNumbersEngine"
  | "doubleDownEngine"
  | "randomTargetsEngine"
>;

/** Every dart exercise's engine slot on the routine play context. */
export type DartEngineSlot = keyof ExerciseEngineSlots | "bullUpEngine";

/** What `visitLabelsFor()` reads: the step's configuration and where the visit stands. */
export type VisitLabelInput = {
  config: Record<string, unknown> | null;
  visitIndex: number;
  currentTargetNumber: number | undefined;
  currentTargetLabel?: string;
  targetIndex: number;
  dartsInOpenVisit: number;
};

export type TrainingStepResolved = StartTrainingResponseData["steps"][number];

export type BlockingSession = {
  sessionId: string;
  startedAt: string | null;
};

export type OpenRoutine = {
  activityId: string;
  startedAt: string | null;
  routineName: string;
};

/**
 * What `gameStep()` needs from whichever game's own play store it wraps —
 * the record → mirror → complete cycle's completion status, the countdown
 * (some games run no timer), and the two lifecycle methods it overrides.
 * Deliberately narrower than `PlayLifecycleContext`: `gameStep` is generic
 * over every routine-eligible game, and this is the only shape all three
 * (TUOD, Score Training, 121) actually share at the type level.
 */
export type GameStepPlayContext = {
  completionStatus: string;
  timer?: { stop(): void } | null;
  hasActiveSession?: boolean;
  finished?: boolean;
  togglePause?(): void;
  uploadAndCompleteSession(): Promise<void>;
  abandonAndExit(): Promise<void>;
};

/** A play-panel readout: an Alpine method that reads the routine play scope. */
type Readout<T> = (this: RoutinePlayContext) => T;

/** A step's dart recorder: feeds one observed dart to its open engine. */
type DartRecorder = (
  this: RoutinePlayContext,
  observation: DartObservation,
) => void;

/** A path exercise's `<prefix>Route()` and `<prefix>ChipIndex()` readouts. */
export type PathChipReadouts<P extends string> = Record<
  `${P}Route`,
  Readout<string>
> &
  Record<`${P}ChipIndex`, Readout<number>>;

/** Panel readouts that show a number: exercise prefix to readout names. */
type NumberReadouts = {
  switchingChain: "Chain" | "ChipIndex" | "BestChain";
  switching: "Points" | "ChipIndex";
  doublePattern: "Points" | "ChipIndex";
  targetScoring: "Chain" | "BestChain";
  scoreThreshold: "Beats" | "Visits" | "VisitTotal";
  bullseyeCheckout: "Checkouts" | "Visits" | "Left";
  bullUp: "Throws" | "Bullseyes" | "Bulls";
  checkoutSequence: "Points" | "Left" | "AttemptDart" | "Checkouts";
  randomCheckout: "Checkouts" | "Start" | "Left" | "AttemptDart";
  hitCount: "Hits" | "DartsLeft" | "Passes";
  switchblade: "Total" | "Round" | "Passes";
  doublesLock: "Bonus" | "Passes";
  halveIt: "Total" | "Round" | "Passes";
  snakesLadders: "Level" | "Rounds";
  visitPath: "Checkouts" | "Attempts";
  doublesCountdown: "Remaining" | "Hits";
  marksToClose: "Marks" | "Round";
  bullRun: "Total" | "Best" | "Resets";
  checkoutPyramid: "Left" | "Attempts" | "Darts";
  setupFinish: "Total" | "Attempts";
  halvingDoubles: "Points" | "Left";
  checkoutTiers: "Points" | "Left" | "Checkouts";
  jdcChallenge: "Total" | "LowNumbers" | "Doubles" | "HighNumbers";
  exactTotal: "Total" | "Left" | "AttemptDart";
  cricketNumbers: "Marks" | "Laps";
  doubleDown: "Left" | "Outshot" | "Try" | "Checkouts";
  randomTargets: "Hits" | "Perfect";
};

/** Panel readouts that show a label: exercise prefix to readout names. */
type LabelReadouts = {
  switchingChain: "TargetLabel" | "Sequence";
  switching: "TargetLabel" | "Sequence";
  doublePattern: "Label" | "Sequence";
  targetScoring: "TargetLabel";
  scoreThreshold: "BeatRate";
  bullseyeCheckout: "LastResult" | "Rate";
  bullUp: "LastResult" | "BullseyeRate" | "BullRate";
  checkoutSequence: "Outshot" | "LastResult";
  randomCheckout: "LastResult" | "Rate";
  hitCount: "TargetLabel" | "Rate";
  switchblade: "SlotLabel";
  doublesLock: "TargetLabel" | "LastLockLabel" | "BestPass";
  halveIt: "Rate";
  snakesLadders: "TargetLabel" | "Highest" | "Rate";
  visitPath: "LastResult" | "TrebleRate" | "BullRate";
  doublesCountdown: "Round" | "Rate";
  marksToClose: "TargetLabel" | "TargetMarks" | "Closed";
  bullRun: "TargetLabel" | "Rate";
  checkoutPyramid: "Highest";
  setupFinish: "TargetLabel" | "Cleared" | "SetupRate";
  halvingDoubles: "TargetLabel" | "Hit" | "LastResult";
  checkoutTiers: "LastResult";
  closeSequence: "TargetLabel" | "TargetHits" | "Closed" | "Rate";
  exactTotal: "LastResult" | "Successes" | "DartsPerSuccess";
  cricketNumbers: "TargetLabel" | "TargetMarks" | "MarksPerVisit";
  doubleDown: "LastResult" | "Rate";
  randomTargets: "TargetLabel" | "Rate";
};

/** The full readout names of such a map, `bullRunTotal` for `bullRun: "Total"`. */
type ReadoutName<M extends Record<keyof M, string>> = {
  [P in keyof M & string]: `${P}${M[P]}`;
}[keyof M & string];

/** Exercises that walk a path shown as chips, by readout prefix. */
export type PathExercise =
  | "halveIt"
  | "snakesLadders"
  | "doublesCountdown"
  | "marksToClose"
  | "checkoutPyramid"
  | "setupFinish"
  | "halvingDoubles"
  | "checkoutTiers"
  | "jdcChallenge"
  | "closeSequence"
  | "cricketNumbers"
  | "randomTargets";

/** Every exercise panel's readouts and dart recorders, by name. */
type ExerciseReadouts = PathChipReadouts<PathExercise> &
  Record<ReadoutName<NumberReadouts>, Readout<number>> &
  Record<ReadoutName<LabelReadouts>, Readout<string>> &
  Record<
    `record${"HitCount" | "Switchblade" | "DoublesLock" | "HalveIt" | "SnakesLadders" | "Switching" | "DoublePattern" | "TargetScoring" | "SwitchingChain" | "ScoreThreshold" | "BullseyeCheckout" | "BullUp" | "CheckoutSequence" | "RandomCheckout" | "VisitPath" | "DoublesCountdown" | "MarksToClose" | "BullRun" | "CheckoutPyramid" | "SetupFinish" | "HalvingDoubles" | "CheckoutTiers" | "JdcChallenge" | "CloseSequence" | "ExactTotal" | "CricketNumbers" | "DoubleDown" | "RandomTargets"}Dart`,
    DartRecorder
  >;

export type RoutinePlayContext = ExerciseReadouts & {
  loading: boolean;
  error: string;
  activityId: string | null;
  steps: TrainingStepResolved[];
  currentSessionId: string | null;
  currentParticipantRef: string | null;
  training: TrainingEngine | null;
  warmUpEngine: ExerciseEngine<WarmUpState> | null;
  switchingEngine: SwitchingEngine | null;
  doublePatternEngine: DoublePatternEngine | null;
  targetScoringEngine: TargetScoringEngine | null;
  switchingChainEngine: SwitchingChainEngine | null;
  scoreThresholdEngine: ScoreThresholdEngine | null;
  bullseyeCheckoutEngine: BullseyeCheckoutEngine | null;
  bullUpEngine: BullUpEngine | null;
  checkoutSequenceEngine: CheckoutSequenceEngine | null;
  randomCheckoutEngine: RandomCheckoutEngine | null;
  hitCountEngine: HitCountEngine | null;
  switchbladeEngine: SwitchbladeEngine | null;
  doublesLockEngine: DoublesLockEngine | null;
  halveItEngine: HalveItEngine | null;
  snakesLaddersEngine: SnakesLaddersEngine | null;
  visitPathEngine: VisitPathEngine | null;
  doublesCountdownEngine: DoublesCountdownEngine | null;
  marksToCloseEngine: MarksToCloseEngine | null;
  bullRunEngine: BullRunEngine | null;
  checkoutPyramidEngine: CheckoutPyramidEngine | null;
  setupFinishEngine: SetupFinishEngine | null;
  halvingDoublesEngine: HalvingDoublesEngine | null;
  checkoutTiersEngine: CheckoutTiersEngine | null;
  jdcChallengeEngine: JdcChallengeEngine | null;
  closeSequenceEngine: CloseSequenceEngine | null;
  exactTotalEngine: ExactTotalEngine | null;
  cricketNumbersEngine: CricketNumbersEngine | null;
  doubleDownEngine: DoubleDownEngine | null;
  randomTargetsEngine: RandomTargetsEngine | null;
  stepTimer: SegmentTimer | null;
  stepRemainingSeconds: number;
  warmUpTimer: SegmentTimer | null;
  timerPaused: boolean;
  hiddenTurnKey: string | null;
  hiddenTimer: ReturnType<typeof setTimeout> | null;
  warmUpElapsedSeconds: number;
  warmUpConfiguration: Record<string, unknown> | null;
  stepConfiguration: Record<string, unknown> | null;
  /** The open game step's subtitle, for the header of a phone on its side. */
  stepDetail: string;
  adapter: StepAdapter | null;
  game: ReturnType<typeof gameStep> | null;
  sessionClock: SessionClock | null;
  blockingSession: BlockingSession | null;
  blockingError: string;
  resolvingBlockingSession: boolean;
  routineName: string;
  openRoutine: OpenRoutine | null;
  openRoutineError: string;
  resolvingOpenRoutine: boolean;
  stepSummaries: RoutineStepSummary[];
  routineFinished: boolean;
  routineReady: boolean;
  confirmingReady: boolean;
  completionStatus: "pending" | "saving" | "succeeded" | "failed";
  completionError: string;
  $store: {
    game: {
      loading: boolean;
      timerPaused?: boolean;
      timerRemainingMs?: number | null;
      configSnapshot?: { durationType?: string } | null;
      reset(): void;
      startSession(input: unknown): void;
      contextRow(
        expectedSessionId?: string | null,
        fallbackTitle?: string | null,
      ): SessionContextRow | null;
    };
    trainingSession: TrainingSessionStoreContext;
  };
  init(this: RoutinePlayContext): Promise<void>;
  currentStep(this: RoutinePlayContext): TrainingStepResolved | null;
  header(this: RoutinePlayContext): RoutineHeader;
  headerTitle(this: RoutinePlayContext): string;
  headerSubtitle(this: RoutinePlayContext): string;
  headerClock(this: RoutinePlayContext): string;
  headerClockLabel(this: RoutinePlayContext): string;
  clearPause(this: RoutinePlayContext): void;
  pausable(this: RoutinePlayContext): boolean;
  paused(this: RoutinePlayContext): boolean;
  pauseLabel(this: RoutinePlayContext): string;
  togglePause(this: RoutinePlayContext): void;
  stepContextRow(this: RoutinePlayContext): SessionContextRow | null;
  tipKey(this: RoutinePlayContext): string | null;
  startCurrentStep(this: RoutinePlayContext): Promise<void>;
  openStep(
    this: RoutinePlayContext,
    result: StartTrainingStepResponseData,
    durationSeconds: number,
  ): void;
  resolveBlockingSession(this: RoutinePlayContext): Promise<void>;
  blockingStartedLabel(this: RoutinePlayContext): string;
  beginRoutine(
    this: RoutinePlayContext,
    result: StartTrainingResponseData,
    completedStepCount?: number,
  ): Promise<void>;
  startRequestedRoutine(this: RoutinePlayContext): Promise<void>;
  resumeOpenRoutine(this: RoutinePlayContext): Promise<void>;
  abandonOpenRoutine(this: RoutinePlayContext): Promise<void>;
  openRoutineStartedLabel(this: RoutinePlayContext): string;
  startSessionClock(this: RoutinePlayContext): void;
  stopSessionClock(this: RoutinePlayContext): void;
  confirmRoutineReady(this: RoutinePlayContext): Promise<void>;
  readyGateView(this: RoutinePlayContext): ReadyGateView;
  stepLoading(this: RoutinePlayContext): boolean;
  startWarmUpTimer(
    this: RoutinePlayContext,
    configuration: Record<string, unknown>,
  ): void;
  formattedWarmUpElapsed(this: RoutinePlayContext): string;
  warmUpSection(this: RoutinePlayContext): WarmUpSectionView;
  warmUpHighlightPath(this: RoutinePlayContext): string;
  warmUpDimPath(this: RoutinePlayContext): string;
  warmUpRing(this: RoutinePlayContext): SectionRingPaths;
  warmUpRingTrack(this: RoutinePlayContext): string;
  warmUpRingFill(this: RoutinePlayContext): string;
  startStepTimer(this: RoutinePlayContext, durationSeconds: number): void;
  formattedStepRemaining(this: RoutinePlayContext): string;
  targetScoringMarkToBeat(this: RoutinePlayContext): number | null;
  switchingChainMarkToBeat(this: RoutinePlayContext): number | null;
  scoreThresholdLastVisitTotal(this: RoutinePlayContext): number | null;
  dartsThrown(this: RoutinePlayContext): number;
  activeDartEngine(
    this: RoutinePlayContext,
  ):
    | SwitchingEngine
    | DoublePatternEngine
    | TargetScoringEngine
    | SwitchingChainEngine
    | ScoreThresholdEngine
    | BullseyeCheckoutEngine
    | BullUpEngine
    | CheckoutSequenceEngine
    | RandomCheckoutEngine
    | HitCountEngine
    | SwitchbladeEngine
    | DoublesLockEngine
    | HalveItEngine
    | SnakesLaddersEngine
    | VisitPathEngine
    | DoublesCountdownEngine
    | MarksToCloseEngine
    | BullRunEngine
    | CheckoutPyramidEngine
    | SetupFinishEngine
    | HalvingDoublesEngine
    | CheckoutTiersEngine
    | JdcChallengeEngine
    | CloseSequenceEngine
    | ExactTotalEngine
    | CricketNumbersEngine
    | DoubleDownEngine
    | RandomTargetsEngine
    | null;
  visitMarkers(this: RoutinePlayContext): BoardMarker[];
  previewSegments(this: RoutinePlayContext): PreviewSegment[];
  judgeExerciseDart(
    this: RoutinePlayContext,
    dart: DartFact,
    visitIndex?: number,
  ): DartJudgement;
  exerciseVisitLabels(
    this: RoutinePlayContext,
    visitIndex: number,
  ): (string | undefined)[];
  undoVisit(this: RoutinePlayContext): void;
  uploadCurrentStepFacts(this: RoutinePlayContext): Promise<void>;
  completeCurrentStep(this: RoutinePlayContext): Promise<void>;
  captureStepSummary(this: RoutinePlayContext): void;
  completeRoutine(this: RoutinePlayContext): Promise<void>;
  dismissSummary(this: RoutinePlayContext): void;
  abandonAndExit(this: RoutinePlayContext): Promise<void>;
};

export type RoutineHeaderInput = {
  routineName: string;
  ready: boolean;
  finished: boolean;
  stepIndex: number;
  stepCount: number;
  adapter: { title: string; panel: string } | null;
  stepRemaining: string | null;
  warmUpElapsed: string;
};

export type ReadyGateRow = { number: string; title: string; duration: string };

export type ReadyGateView = { eyebrow: string; rows: ReadyGateRow[] };

/** The running Warm-Up section, as its card shows it; blank before it opens. */
export type WarmUpSectionView = {
  name: string;
  position: string;
  targets: string;
  next: string;
  remaining: string;
};

export type RoutineHeader = {
  title: string;
  subtitle: string;
  clock: string;
  clockLabel: string;
};

export type TrainingSessionStoreContext = ReturnType<
  typeof trainingSessionStore
>;

/** One `Select` option, as the glass dropdown renders it. */
export type SelectOption = { value: string; label: string };

export type TrainingIndexContext = {
  loading: boolean;
  error: string;
  /** Open flag for the page's `RoutineFormModal`. */
  showModal: boolean;
  showScheduleModal: boolean;
  routines: RoutineSummaryData[];
  init(this: TrainingIndexContext): Promise<void>;
  /** The seeded default routines. */
  systemRoutines(this: TrainingIndexContext): RoutineSummaryData[];
  /** The user's own saved routines. */
  personalRoutines(this: TrainingIndexContext): RoutineSummaryData[];
  durationLabel(routine: RoutineSummaryData): string;
  detailHref(routine: RoutineSummaryData): string;
  /** The routine's player, for the row's play button. */
  playHref(routine: RoutineSummaryData): string;
};

export type StatisticsRoutinesContext = {
  $store: {
    routineStats: Pick<
      ReturnType<typeof routineStatsStore>,
      "routines" | "routineKey" | "selectRoutine"
    >;
  };
  /** The picked routine's `routineKey`, read from and written to the `routineStats` store; seeded to the first option, "" when none. */
  routine: string;
  /** Every trained routine as a `Select` option, most recently trained first. */
  routineOptions(): SelectOption[];
};

export type RoutineDetailContext = {
  loading: boolean;
  error: string;
  routine: RoutineExecutionData | null;
  deleting: boolean;
  deleteBusy: boolean;
  starting: boolean;
  /** Catalog tag sets for step pills; `null` until loaded or when the fetch fails. */
  catalogTags: CatalogTagsResponse | null;
  navigate(path: string): void;
  init(this: RoutineDetailContext): Promise<void>;
  /** Sum of the MINUTES steps' durations. */
  totalMinutes(this: RoutineDetailContext): number;
  durationLabel(this: RoutineDetailContext): string;
  /** A step's share of the timeline bar: its minutes, else 1. */
  stepWeight(step: RoutineExecutionData["steps"][number]): number;
  /** Tailwind class for the step at `index`, cycling four accent tones. */
  stepTone(index: number, part: "bg" | "border"): string;
  /** The step's lead exercise tag name, or `null` without a tag set. */
  stepTag(
    this: RoutineDetailContext,
    step: RoutineExecutionData["steps"][number],
  ): string | null;
  stepDuration(step: RoutineExecutionData["steps"][number]): string;
  canEdit(this: RoutineDetailContext): boolean;
  playPath(this: RoutineDetailContext): string;
  editPath(this: RoutineDetailContext): string;
  start(this: RoutineDetailContext): void;
  requestDelete(this: RoutineDetailContext): void;
  cancelDelete(this: RoutineDetailContext): void;
  confirmDelete(this: RoutineDetailContext): Promise<void>;
};

/** One row of `routineBuilder()`'s ordered step list. */
export type BuilderStep = {
  /** Draft-local identity, so duplicate exercises stay distinct while sorting. */
  key: string;
  exerciseTemplateId: string;
  name: string;
  exerciseTypeKey: string;
  durationValue: number;
};

/** One picker card: a type's templates under its name, blurb and tags. */
export type CatalogGroup = {
  key: string;
  name: string;
  blurb: string | null;
  tags: CatalogTag[];
  entries: (ExerciseTemplateCatalogEntryData & {
    level: 1 | 2 | 3 | 4 | null;
    label: string;
  })[];
};

/** How the exercise picker orders its cards. */
export type ExerciseOrder = "A_Z" | "EASIEST" | "HARDEST";

/** The exercise picker's filter: every set facet must hold; within a facet, any value does. */
export type ExerciseFilter = {
  roles: string[];
  levels: DifficultyLevel[];
  skills: string[];
  order: ExerciseOrder;
};

/**
 * Hand-written rather than `ReturnType<typeof routineBuilder>`: every method
 * below already types its own `this` as `RoutineBuilderContext`, so deriving
 * the type from the factory's return value is circular (ts(2456)).
 */
export type RoutineBuilderContext = {
  mode: "create" | "edit";
  routineId: string | null;
  loading: boolean;
  saving: boolean;
  attemptedSave: boolean;
  /** Live-region text for the last reorder, read out by assistive tech. */
  moveAnnouncement: string;
  error: string;
  serverIssues: string[];
  name: string;
  description: string;
  catalog: ExerciseTemplateCatalogEntryData[];
  catalogTags: CatalogTagsResponse | null;
  steps: BuilderStep[];
  minMinutes: number;
  maxMinutes: number;
  maxSteps: number;
  stepMinMinutes: number;
  stepMaxMinutes: number;
  maxNameLength: number;
  maxDescriptionLength: number;
  /** The applied exercise filter. */
  filter: ExerciseFilter;
  /** The filter sheet's working copy, applied by `applySheet`. */
  draft: ExerciseFilter;
  sheetOpen: boolean;
  groups(this: RoutineBuilderContext): CatalogGroup[];
  /** `groups()` that pass the applied filter, in its order. */
  shownGroups(this: RoutineBuilderContext): CatalogGroup[];
  noMatches(this: RoutineBuilderContext): boolean;
  /** "35 exercises", or "4 of 35 exercises" while a filter is applied. */
  countLabel(this: RoutineBuilderContext): string;
  filterCount(this: RoutineBuilderContext): number;
  filterChips(this: RoutineBuilderContext): FilterChip[];
  removeChip(this: RoutineBuilderContext, key: string): void;
  clearFilter(this: RoutineBuilderContext): void;
  openSheet(this: RoutineBuilderContext): void;
  closeSheet(this: RoutineBuilderContext): void;
  applySheet(this: RoutineBuilderContext): void;
  resetDraft(this: RoutineBuilderContext): void;
  toggleDraftRole(this: RoutineBuilderContext, role: string): void;
  toggleDraftLevel(this: RoutineBuilderContext, level: DifficultyLevel): void;
  toggleDraftSkill(this: RoutineBuilderContext, skill: string): void;
  setDraftOrder(this: RoutineBuilderContext, order: ExerciseOrder): void;
  draftCount(this: RoutineBuilderContext): number;
  clearServerIssues(): void;
  navigate(path: string): void;
  init(this: RoutineBuilderContext): Promise<void>;
  loadExisting(this: RoutineBuilderContext): Promise<void>;
  /** Clears a create draft, or reloads the saved routine in edit mode. */
  resetForm(this: RoutineBuilderContext): Promise<void>;
  addStep(
    this: RoutineBuilderContext,
    entry: ExerciseTemplateCatalogEntryData,
  ): void;
  removeStep(this: RoutineBuilderContext, index: number): void;
  moveStep(this: RoutineBuilderContext, key: string, position: number): void;
  /** Moves a step `delta` places; the keyboard path to `moveStep`. */
  nudgeStep(this: RoutineBuilderContext, key: string, delta: number): void;
  setMinutes(this: RoutineBuilderContext, index: number, value: number): void;
  durationResult(this: RoutineBuilderContext): RoutineDurationResult;
  totalMinutes(this: RoutineBuilderContext): number;
  stepMinFor(this: RoutineBuilderContext, step: BuilderStep): number;
  stepMaxFor(this: RoutineBuilderContext, step: BuilderStep): number;
  gameStepIssues(this: RoutineBuilderContext): string[];
  durationIssues(this: RoutineBuilderContext): string[];
  nameValid(this: RoutineBuilderContext): boolean;
  canSave(this: RoutineBuilderContext): boolean;
  saveDisabled(this: RoutineBuilderContext): boolean;
  payload(this: RoutineBuilderContext): {
    name: string;
    description: string | null;
    steps: {
      exerciseTemplateId: string;
      durationTypeKey: "MINUTES";
      durationValue: number;
    }[];
  };
  save(this: RoutineBuilderContext): Promise<void>;
  cancel(this: RoutineBuilderContext): void;
};
