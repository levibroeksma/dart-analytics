import {
  startTraining,
  startTrainingStep,
  resumeTraining,
  completeTraining as apiCompleteTraining,
  abandonTraining,
} from "@client/api/training-sessions";
import { appendBatch, completeSession } from "@client/api/sessions";
import { trainingEngine } from "@modules/training/routines/training.module";
import { resolveWarmUpPhaseDurations } from "@modules/training/exercises/warm-up.engine.module";
import {
  dartboardDimPath,
  dartboardHighlightPath,
  sectionRingPaths,
} from "@lib/game/board/board-highlight.module";
import { SegmentTimer } from "@modules/ui/segment-timer.module";
import { SessionClock } from "@modules/ui/session-clock.module";
import { playAudioCue, unlockAudioCues } from "@modules/ui/audio-cue.module";
import { boardInputData, markersForTurns } from "@lib/game/board-input.data";
import { armHiddenTimer, clearHiddenTimer } from "@lib/game/play-lifecycle";
import { formatRemaining } from "@lib/game/play-countdown";
import { resolveSoloParticipantRef } from "@lib/training/exercises/solo-participant-upload";
import { buildEventsBatch } from "@modules/game/events.payload.module";
import {
  stepAdapterKey,
  resolveStepAdapter,
} from "./adapters/step-adapter.registry";
import {
  bullUpPreview,
  exerciseFamily,
  judgeDart,
  visitLabelsFor,
  visitPreview,
  chipPage,
  windowIndex,
  windowPage,
  randomTargetLabel,
} from "./exercise-preview";
import { routineIdFromLocation } from "./routine-route";
import { LOADING_STEPS, clock, readyGate } from "./ready-gate";
import { routineHeader } from "./routine-header";
import { routineStartErrorMessage } from "./routine-start-error";
import { stepAdvanceErrorMessage } from "./step-advance-error";
import {
  activeRoutineConflict,
  activeSessionConflict,
} from "./step-session-conflict";
import type { TrainingEngine } from "@modules/interfaces";
import type {
  BoardTarget,
  DartObservation,
  SessionContextRow,
  TrackTarget,
} from "@modules/types";
import type {
  BoardMarker,
  DoublePatternConfigData,
  ExerciseRulesetVersionKey,
  PreviewSegment,
  SectionRingPaths,
  SwitchingChainConfigData,
  SwitchingConfigData,
  WarmUpEngineInput,
} from "@lib/types";
import type {
  ResumeTrainingResponseData,
  StartTrainingResponseData,
  StartTrainingStepResponseData,
} from "@client/api/types";
import type { StepAdapter } from "@lib/interfaces";
import type {
  DartEngineSlot,
  DartJudgement,
  ReadyGateView,
  WarmUpSectionView,
  RoutineHeader,
  PathChipReadouts,
  RoutinePlayContext,
  TrainingStepResolved,
} from "./types";
import type { SwitchingEngine } from "@modules/training/exercises/switching.engine.module";
import type { DoublePatternEngine } from "@modules/training/exercises/double-pattern.engine.module";
import {
  targetScoringTargetLabel,
  type TargetScoringEngine,
} from "@modules/training/exercises/target-scoring.engine.module";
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
import { HALVE_IT_PATH } from "@modules/training/exercises/halve-it.engine.module";
import type { SnakesLaddersEngine } from "@modules/training/exercises/snakes-ladders.engine.module";
import type { VisitPathEngine } from "@modules/training/exercises/visit-path.engine.module";
import type { DoublesCountdownEngine } from "@modules/training/exercises/doubles-countdown.engine.module";
import type { MarksToCloseEngine } from "@modules/training/exercises/marks-to-close.engine.module";
import type { BullRunEngine } from "@modules/training/exercises/bull-run.engine.module";
import type { CheckoutPyramidEngine } from "@modules/training/exercises/checkout-pyramid.engine.module";
import { CHECKOUT_PYRAMID_LEVELS } from "@modules/training/exercises/checkout-pyramid.engine.module";
import type { SetupFinishEngine } from "@modules/training/exercises/setup-finish.engine.module";
import { SETUP_FINISH_PATH } from "@modules/training/exercises/setup-finish.engine.module";
import type { HalvingDoublesEngine } from "@modules/training/exercises/halving-doubles.engine.module";
import { HALVING_DOUBLES_PATH } from "@modules/training/exercises/halving-doubles.engine.module";
import type { CheckoutTiersEngine } from "@modules/training/exercises/checkout-tiers.engine.module";
import { CHECKOUT_TIERS_OUTSHOTS } from "@modules/training/exercises/checkout-tiers.engine.module";
import type { JdcChallengeEngine } from "@modules/training/exercises/jdc-challenge.engine.module";
import { JDC_CHALLENGE_TARGETS } from "@modules/training/exercises/jdc-challenge.engine.module";
import type { CloseSequenceEngine } from "@modules/training/exercises/close-sequence.engine.module";
import type { ExactTotalEngine } from "@modules/training/exercises/exact-total.engine.module";
import type { CricketNumbersEngine } from "@modules/training/exercises/cricket-numbers.engine.module";
import type { DoubleDownEngine } from "@modules/training/exercises/double-down.engine.module";
import type { RandomTargetsEngine } from "@modules/training/exercises/random-targets.engine.module";
import {
  CRICKET_NUMBERS_MARKS,
  CRICKET_NUMBERS_PATH,
} from "@modules/training/exercises/cricket-numbers.engine.module";
import {
  CLOSE_SEQUENCE_PATH,
  HITS_TO_CLOSE,
} from "@modules/training/exercises/close-sequence.engine.module";
import {
  MARKS_TO_CLOSE,
  MARKS_TO_CLOSE_TARGETS,
} from "@modules/training/exercises/marks-to-close.engine.module";
import {
  DOUBLES_COUNTDOWN_PATH,
  DOUBLES_COUNTDOWN_START,
} from "@modules/training/exercises/doubles-countdown.engine.module";
import { SNAKES_LADDERS_PATH } from "@modules/training/exercises/snakes-ladders.engine.module";
import { boardTargetLabel } from "@modules/game/board-progression.module";
import {
  checkoutPercentageDisplay,
  dartsPerSuccessDisplay,
  marksPerVisitDisplay,
  wholePercentageDisplay,
} from "@lib/game/play-visit-stats";
import type { DartFact } from "@modules/types";

const SESSION_ALREADY_COMPLETED = "SESSION_ALREADY_COMPLETED";

function startedDateLabel(startedAt: string | null | undefined): string {
  if (!startedAt) return "";
  const started = new Date(startedAt);
  return Number.isNaN(started.getTime())
    ? ""
    : started.toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

/** Warm-Up ring radius: clears the 220mm board face inside `SectionRing`. */
const WARM_UP_RING_RADIUS_MM = 232;

/**
 * Each dart exercise's engine slot and the method that records a board dart
 * into it, in the order `activeDartEngine()` and the board dispatch probe
 * them. At most one slot is open at a time.
 */
const DART_ENGINE_RECORDERS = [
  ["switchingEngine", "recordSwitchingDart"],
  ["doublePatternEngine", "recordDoublePatternDart"],
  ["targetScoringEngine", "recordTargetScoringDart"],
  ["switchingChainEngine", "recordSwitchingChainDart"],
  ["scoreThresholdEngine", "recordScoreThresholdDart"],
  ["bullseyeCheckoutEngine", "recordBullseyeCheckoutDart"],
  ["bullUpEngine", "recordBullUpDart"],
  ["checkoutSequenceEngine", "recordCheckoutSequenceDart"],
  ["randomCheckoutEngine", "recordRandomCheckoutDart"],
  ["hitCountEngine", "recordHitCountDart"],
  ["switchbladeEngine", "recordSwitchbladeDart"],
  ["doublesLockEngine", "recordDoublesLockDart"],
  ["halveItEngine", "recordHalveItDart"],
  ["snakesLaddersEngine", "recordSnakesLaddersDart"],
  ["visitPathEngine", "recordVisitPathDart"],
  ["doublesCountdownEngine", "recordDoublesCountdownDart"],
  ["marksToCloseEngine", "recordMarksToCloseDart"],
  ["bullRunEngine", "recordBullRunDart"],
  ["checkoutPyramidEngine", "recordCheckoutPyramidDart"],
  ["setupFinishEngine", "recordSetupFinishDart"],
  ["halvingDoublesEngine", "recordHalvingDoublesDart"],
  ["checkoutTiersEngine", "recordCheckoutTiersDart"],
  ["jdcChallengeEngine", "recordJdcChallengeDart"],
  ["closeSequenceEngine", "recordCloseSequenceDart"],
  ["exactTotalEngine", "recordExactTotalDart"],
  ["cricketNumbersEngine", "recordCricketNumbersDart"],
  ["doubleDownEngine", "recordDoubleDownDart"],
  ["randomTargetsEngine", "recordRandomTargetsDart"],
] as const satisfies readonly (readonly [
  DartEngineSlot,
  keyof RoutinePlayContext,
])[];

type DartRecorderName = (typeof DART_ENGINE_RECORDERS)[number][1];

/** Slots whose engine ends on its own dart, so the step completes before its deadline (Catch 40's last outshot, Snakes & Ladders' three bullseyes, 420's round 21, A1 Routine's ninth close, Bullseye 500's goal, Finishing Pyramid's summit, Frustration's bullseye, Halving Doubles' D2, Hubbe's 130, JDC Challenge's last 20, Mikko's Megatrain's bullseye). */
const COMPLETES_ON_DART: ReadonlySet<DartEngineSlot> = new Set([
  "checkoutSequenceEngine",
  "snakesLaddersEngine",
  "doublesCountdownEngine",
  "marksToCloseEngine",
  "bullRunEngine",
  "checkoutPyramidEngine",
  "setupFinishEngine",
  "halvingDoublesEngine",
  "checkoutTiersEngine",
  "jdcChallengeEngine",
  "closeSequenceEngine",
]);

function recordInto(
  ctx: RoutinePlayContext,
  slot: DartEngineSlot,
  observation: DartObservation,
): void {
  const engine = ctx[slot];
  if (!engine || ctx.timerPaused) return;
  engine.record(observation);
  armHiddenTimer(ctx, engine.facts().turns);
  if (COMPLETES_ON_DART.has(slot) && engine.isComplete())
    void ctx.completeCurrentStep();
}

/** One `record…Dart(observation)` method per `DART_ENGINE_RECORDERS` row; a no-op while its slot is empty. */
function dartRecorders(): Record<
  DartRecorderName,
  (this: RoutinePlayContext, observation: DartObservation) => void
> {
  return Object.fromEntries(
    DART_ENGINE_RECORDERS.map(([slot, name]) => [
      name,
      function (this: RoutinePlayContext, observation: DartObservation) {
        recordInto(this, slot, observation);
      },
    ]),
  ) as Record<
    DartRecorderName,
    (this: RoutinePlayContext, observation: DartObservation) => void
  >;
}

/** Chips per page for three-character labels (Finishing Pyramid's and Hubbe's `100`s, `D10` for Frustration, Halving Doubles and Mikko's Megatrain): four fit the play column. */
const WIDE_CHIPS = 4;

/** Chips per page for JDC Challenge: three keep each of its parts on pages of its own. */
const JDC_CHIPS = 3;

/** One stop on a chip route: a board target, a score to check out, or a ready label. */
type ChipStop = TrackTarget | number | string;

/** A stop's chip text: `RouteChips` splits on spaces, so a zone's words join with a no-break space. */
function chipLabel(target: ChipStop): string {
  if (typeof target !== "object") return String(target);
  return boardTargetLabel(target).replace(" ", "\u00a0");
}

/** A path's chips paged around `index` (`chipPage`), space-joined for `RouteChips`. */
function routeChipsOf(
  path: readonly ChipStop[],
  index: number,
  maxChips?: number,
): string {
  return chipPage(path.map(chipLabel), index, maxChips).chips.join(" ");
}

/** The chip at `index` within `routeChipsOf()`'s page. */
function routeChipIndexOf(
  path: readonly ChipStop[],
  index: number,
  maxChips?: number,
): number {
  return chipPage(path.map(chipLabel), index, maxChips).index;
}

/**
 * A path exercise's two chip readouts: the path paged around the current
 * entry (`routeChipsOf`) and that entry's chip (`routeChipIndexOf`), both
 * read at `indexOf(this)`, at most `maxChips` to a page.
 */
function pathChipReadouts<P extends string>(
  prefix: P,
  path:
    readonly ChipStop[] | ((ctx: RoutinePlayContext) => readonly ChipStop[]),
  indexOf: (ctx: RoutinePlayContext) => number,
  maxChips?: number,
): PathChipReadouts<P> {
  const pathOf = (ctx: RoutinePlayContext) =>
    typeof path === "function" ? path(ctx) : path;
  return {
    [`${prefix}Route`](this: RoutinePlayContext) {
      return routeChipsOf(pathOf(this), indexOf(this), maxChips);
    },
    [`${prefix}ChipIndex`](this: RoutinePlayContext) {
      return routeChipIndexOf(pathOf(this), indexOf(this), maxChips);
    },
  } as PathChipReadouts<P>;
}

/** The targets the open Frustration run clears; the full path while none is open. */
function setupFinishPathOf(ctx: RoutinePlayContext): readonly BoardTarget[] {
  return SETUP_FINISH_PATH.slice(
    0,
    ctx.setupFinishEngine?.state().pathLength ?? SETUP_FINISH_PATH.length,
  );
}

/** The state an open engine slot derives. */
type SlotState<S extends DartEngineSlot> = ReturnType<
  NonNullable<RoutinePlayContext[S]>["state"]
>;

/** Readouts that each show one numeric field of the slot's engine state, 0 while no engine is open. */
function countReadouts<S extends DartEngineSlot, N extends string>(
  slot: S,
  fields: Record<N, keyof SlotState<S>>,
): Record<N, (this: RoutinePlayContext) => number> {
  const readout = (field: keyof SlotState<S>) =>
    function (this: RoutinePlayContext): number {
      const state = this[slot]?.state() as SlotState<S> | undefined;
      return Number(state?.[field] ?? 0);
    };
  return Object.fromEntries(
    Object.entries<keyof SlotState<S>>(fields).map(([name, field]) => [
      name,
      readout(field),
    ]),
  ) as Record<N, (this: RoutinePlayContext) => number>;
}

/** Readouts that each show one count over another as a percentage, zero while no engine is open. */
function rateReadouts<S extends DartEngineSlot, N extends string>(
  slot: S,
  rates: Record<N, readonly [keyof SlotState<S>, keyof SlotState<S>]>,
  display = checkoutPercentageDisplay,
): Record<N, (this: RoutinePlayContext) => string> {
  const readout = ([part, whole]: readonly [
    keyof SlotState<S>,
    keyof SlotState<S>,
  ]) =>
    function (this: RoutinePlayContext): string {
      const state = this[slot]?.state() as SlotState<S> | undefined;
      return display(Number(state?.[part] ?? 0), Number(state?.[whole] ?? 0));
    };
  return Object.fromEntries(
    Object.entries<readonly [keyof SlotState<S>, keyof SlotState<S>]>(
      rates,
    ).map(([name, pair]) => [name, readout(pair)]),
  ) as Record<N, (this: RoutinePlayContext) => string>;
}

/** Hits over darts as a percentage display; zero while no engine is open. */
function hitRateOf(
  state: { hits: number; dartsThrown: number } | undefined,
): string {
  return checkoutPercentageDisplay(state?.hits ?? 0, state?.dartsThrown ?? 0);
}

/** Context getters that label an engine's current target, tried in order. */
const TARGET_LABEL_GETTERS = [
  "hitCountTargetLabel",
  "doublesLockTargetLabel",
  "snakesLaddersTargetLabel",
  "marksToCloseTargetLabel",
  "bullRunTargetLabel",
  "setupFinishTargetLabel",
  "halvingDoublesTargetLabel",
  "closeSequenceTargetLabel",
  "cricketNumbersTargetLabel",
] as const;

/** What the last attempt added, signed; a dash before the first one. */
function signedPoints(points: number | null | undefined): string {
  if (points === undefined || points === null) return "—";
  return points > 0 ? `+${points}` : String(points);
}

/** How the last attempt ended, as a tick or a cross; a dash before the first one. */
function checkoutMark(last: "CHECKOUT" | "FAILED" | null | undefined): string {
  if (!last) return "—";
  return last === "CHECKOUT" ? "✓" : "✗";
}

/** A path target's label, or "" while no engine is open. */
function targetLabelOf(target: BoardTarget | undefined): string {
  return target === undefined ? "" : boardTargetLabel(target);
}

const STEP_CHANGE_CUE_HZ = 660;
const STEP_CHANGE_CUE_SECONDS = 0.25;

let self: RoutinePlayContext;

async function advanceAfterStepCompletion(
  ctx: RoutinePlayContext,
  sessionId: string,
  training: TrainingEngine,
): Promise<void> {
  await ctx.uploadCurrentStepFacts();
  if (!ctx.adapter?.completesOwnSession) {
    await completeSession(sessionId, "COMPLETED");
  }
  ctx.captureStepSummary();
  ctx.currentSessionId = null;
  ctx.currentParticipantRef = null;
  ctx.adapter?.close(ctx);
  ctx.adapter = null;
  ctx.stepDetail = "";
  const state = training.completeStep();
  if (state.status === "COMPLETE") {
    ctx.stopSessionClock();
    ctx.$store.trainingSession.markComplete();
    ctx.routineFinished = true;
    await ctx.completeRoutine();
    return;
  }
  await ctx.startCurrentStep();
}

/** Freezes or resumes the running exercise or warm-up step's timer. */
function toggleStepTimer(ctx: RoutinePlayContext): void {
  ctx.timerPaused = !ctx.timerPaused;
  const timer = ctx.stepTimer ?? ctx.warmUpTimer;
  if (ctx.timerPaused) timer?.pause();
  else timer?.resume();
}

/** `routinePlay`'s methods; each reads its instance through `this`. */
const routinePlayMethods = {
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
    | null {
    const open = DART_ENGINE_RECORDERS.find(([slot]) => this[slot]);
    return open ? this[open[0]] : null;
  },

  visitMarkers(this: RoutinePlayContext): BoardMarker[] {
    const turns = this.activeDartEngine()?.facts().turns ?? [];
    if (turns.at(-1)?.clientKey === this.hiddenTurnKey) return [];
    return markersForTurns(turns);
  },

  /**
   * The latest visit's darts as labelled preview slots. Bull Up Practice
   * shows only the throw about to be made; every other exercise shows one
   * slot per dart of the visit, judged by `judgeExerciseDart()` and
   * captioned by `exerciseVisitLabels()`.
   */
  previewSegments(this: RoutinePlayContext): PreviewSegment[] {
    if (this.bullUpEngine)
      return bullUpPreview(this.bullUpEngine.state().throws);
    const turns = this.activeDartEngine()?.facts().turns ?? [];
    return visitPreview({
      turns,
      visitLabels: (visitIndex) => this.exerciseVisitLabels(visitIndex),
      judge: (dart, _index, visitIndex) =>
        this.judgeExerciseDart(dart, visitIndex),
      captionHits: this.randomTargetsEngine !== null,
    });
  },

  /** Hit, miss or free-aim value for one dart (`judgeDart()`). */
  judgeExerciseDart(
    this: RoutinePlayContext,
    dart: DartFact,
    visitIndex = 0,
  ): DartJudgement {
    return judgeDart(exerciseFamily(this) ?? "switching", dart, visitIndex);
  },

  /** One caption per dart slot of the latest visit (`visitLabelsFor()`). */
  exerciseVisitLabels(
    this: RoutinePlayContext,
    visitIndex: number,
  ): (string | undefined)[] {
    const progress = (
      this.targetScoringEngine ?? this.switchingChainEngine
    )?.state();
    return visitLabelsFor(exerciseFamily(this), {
      config: this.stepConfiguration,
      visitIndex,
      currentTargetNumber: progress?.currentTargetNumber,
      currentTargetLabel: TARGET_LABEL_GETTERS.map((getter) =>
        this[getter](),
      ).find(Boolean),
      targetIndex: progress?.targetIndex ?? 0,
      dartsInOpenVisit:
        this.activeDartEngine()?.facts().turns.at(-1)?.darts.length ?? 0,
    });
  },

  /** The Switching step's targets, in throw order, paged around the current one (`windowPage`). */
  switchingSequence(this: RoutinePlayContext): string {
    const config = this.stepConfiguration as SwitchingConfigData | null;
    if (!config) return "";
    const index = this.switchingEngine?.state().targetIndex ?? 0;
    return windowPage(config.targets, index).map(String).join(" ");
  },

  /** The doubles of Double Pattern's current pattern. */
  doublePatternSequence(this: RoutinePlayContext): string {
    const config = this.stepConfiguration as DoublePatternConfigData | null;
    const index = this.doublePatternEngine?.state().patternIndex ?? 0;
    return config?.patterns[index]?.map((n) => `D${n}`).join(" ") ?? "";
  },

  /** Switching Chain's targets, in sequence order. */
  switchingChainSequence(this: RoutinePlayContext): string {
    const config = this.stepConfiguration as SwitchingChainConfigData | null;
    return config?.targets.map(targetScoringTargetLabel).join(" ") ?? "";
  },

  async init(this: RoutinePlayContext) {
    self = this;
    this.loading = true;
    this.error = "";
    try {
      await this.startRequestedRoutine();
    } catch (err) {
      this.error = routineStartErrorMessage(err);
    } finally {
      this.loading = false;
    }
  },

  /**
   * Starts the routine the URL names. A routine the player already has open
   * is not an error: it is held in `openRoutine` for the modal, which offers
   * to resume or abandon it before anything new starts.
   */
  async startRequestedRoutine(this: RoutinePlayContext) {
    const routineTemplateId = routineIdFromLocation();
    if (!routineTemplateId) {
      this.error = "No routine selected.";
      return;
    }
    let result: StartTrainingResponseData;
    try {
      result = await startTraining({ routineTemplateId });
    } catch (err: unknown) {
      const open = activeRoutineConflict(err);
      if (!open) throw err;
      this.openRoutine = open;
      return;
    }
    await this.beginRoutine(result);
  },

  /**
   * Builds the routine engine from a started or reopened routine and
   * shows the ready gate, which starts the step it stands on;
   * `completedStepCount` is how many leading steps already finished.
   */
  async beginRoutine(
    this: RoutinePlayContext,
    result: StartTrainingResponseData,
    completedStepCount = 0,
  ) {
    this.activityId = result.activityId;
    this.routineName = result.routineName;
    this.steps = result.steps;
    this.training = trainingEngine.create(
      {
        routineName: result.routineName,
        steps: this.steps.map((step) => ({
          sequenceNumber: step.sequenceNumber,
          exerciseName: step.exerciseTypeKey,
          exerciseRulesetVersionKey:
            step.exerciseTypeKey === "GAME"
              ? ("WARM_UP_V1" as const)
              : (step.exerciseRulesetVersionKey as ExerciseRulesetVersionKey),
          configuration: step.configuration,
        })),
      },
      completedStepCount,
    );
    this.routineReady = false;
  },

  /**
   * The routine's one ready gate. Runs inside the slide's gesture, which is
   * what lets `unlockAudioCues()` unlock the `AudioContext` — every later
   * cue (step change, Warm-Up section beeps, countdown end) plays from a
   * timer, which alone can never satisfy browser autoplay policy. No
   * server step starts before this, so the gate costs no step time. The
   * gate stays up until the step has started, so a failed start leaves
   * the slide there to retry.
   */
  async confirmRoutineReady(this: RoutinePlayContext) {
    if (this.routineReady || this.confirmingReady) return;
    this.confirmingReady = true;
    this.error = "";
    unlockAudioCues();
    try {
      await this.startCurrentStep();
      this.routineReady = true;
    } catch (err: unknown) {
      this.error = routineStartErrorMessage(err);
    } finally {
      this.confirmingReady = false;
    }
  },

  /**
   * Between two steps: the last one is closed and the next has not opened.
   * An error, a blocking game or the results take the screen instead.
   */
  stepLoading(this: RoutinePlayContext): boolean {
    return (
      this.routineReady &&
      !this.adapter &&
      !this.routineFinished &&
      !this.error &&
      !this.blockingSession
    );
  },

  /** The gate's copy; stand-in steps while the routine loads. */
  readyGateView(this: RoutinePlayContext): ReadyGateView {
    if (this.loading) return readyGate(LOADING_STEPS);
    return readyGate(
      this.steps.map((step) => ({
        title:
          resolveStepAdapter(stepAdapterKey(step))?.title ??
          step.exerciseTypeKey,
        durationSeconds: step.durationSeconds,
      })),
    );
  },

  /**
   * When the open routine started, for the modal's own copy. Empty when the
   * server named no usable start time, so the sentence reads without it.
   */
  openRoutineStartedLabel(this: RoutinePlayContext): string {
    return startedDateLabel(this.openRoutine?.startedAt);
  },

  /**
   * Continues the open routine at its first unfinished step; the step that
   * was half played starts again. A routine whose steps had all finished is
   * closed by the server, so the requested one starts fresh instead. A
   * failed resume keeps the offer on screen for a retry.
   */
  async resumeOpenRoutine(this: RoutinePlayContext) {
    const open = this.openRoutine;
    if (!open || this.resolvingOpenRoutine) return;
    this.resolvingOpenRoutine = true;
    this.openRoutineError = "";
    let result: ResumeTrainingResponseData | null = null;
    try {
      result = await resumeTraining(open.activityId);
    } catch (err: unknown) {
      if ((err as { code?: string }).code !== SESSION_ALREADY_COMPLETED) {
        this.openRoutineError =
          "Could not resume that routine. Check your connection and try again.";
        this.resolvingOpenRoutine = false;
        return;
      }
    }
    this.openRoutine = null;
    try {
      if (result && result.completedStepCount < result.steps.length) {
        await this.beginRoutine(result, result.completedStepCount);
      } else {
        await this.startRequestedRoutine();
      }
    } catch (err: unknown) {
      this.error = routineStartErrorMessage(err);
    } finally {
      this.resolvingOpenRoutine = false;
    }
  },

  /**
   * Abandons the open routine and starts the requested one. Only the player
   * may end it — it can hold real darts — so nothing here runs on its own.
   * A failed abandon keeps the offer on screen for a retry.
   */
  async abandonOpenRoutine(this: RoutinePlayContext) {
    const open = this.openRoutine;
    if (!open || this.resolvingOpenRoutine) return;
    this.resolvingOpenRoutine = true;
    this.openRoutineError = "";
    try {
      await abandonTraining(open.activityId);
    } catch (err: unknown) {
      if ((err as { code?: string }).code !== SESSION_ALREADY_COMPLETED) {
        this.openRoutineError =
          "Could not abandon that routine. Check your connection and try again.";
        this.resolvingOpenRoutine = false;
        return;
      }
    }
    this.openRoutine = null;
    try {
      await this.startRequestedRoutine();
    } catch (err: unknown) {
      this.error = routineStartErrorMessage(err);
    } finally {
      this.resolvingOpenRoutine = false;
    }
  },

  currentStep(this: RoutinePlayContext): TrainingStepResolved | null {
    if (!this.training) return null;
    const stepIndex = this.training.state().stepIndex;
    return this.steps[stepIndex] ?? null;
  },

  /** The paused-screen tips key of the current step (#1210). */
  tipKey(this: RoutinePlayContext): string | null {
    const step = this.currentStep();
    return step ? stepAdapterKey(step) : null;
  },

  header(this: RoutinePlayContext): RoutineHeader {
    const step = this.currentStep();
    return routineHeader({
      routineName: this.loading ? "Routine" : this.routineName,
      ready: this.routineReady,
      finished: this.routineFinished,
      stepIndex: step ? this.steps.indexOf(step) : -1,
      stepCount: this.steps.length,
      adapter: (step && resolveStepAdapter(stepAdapterKey(step))) ?? null,
      stepRemaining: this.stepTimer ? this.formattedStepRemaining() : null,
      warmUpElapsed: this.formattedWarmUpElapsed(),
    });
  },

  headerTitle(this: RoutinePlayContext): string {
    return this.header().title;
  },

  headerSubtitle(this: RoutinePlayContext): string {
    return this.header().subtitle;
  },

  headerClock(this: RoutinePlayContext): string {
    return this.header().clock;
  },

  headerClockLabel(this: RoutinePlayContext): string {
    return this.header().clockLabel;
  },

  /**
   * Whether the active step runs a clock the header pause pill can
   * freeze: a game step's MINUTES countdown, or an exercise or warm-up
   * `SegmentTimer`.
   */
  pausable(this: RoutinePlayContext): boolean {
    if (this.routineFinished) return false;
    if (this.game) {
      return (
        this.game.hasActiveSession === true &&
        this.game.finished !== true &&
        this.$store.game.configSnapshot?.durationType === "MINUTES"
      );
    }
    return this.stepTimer !== null || this.warmUpTimer !== null;
  },

  paused(this: RoutinePlayContext): boolean {
    if (this.game) return this.$store.game.timerPaused === true;
    return this.timerPaused;
  },

  /**
   * The header pill's clock. A game step reads the store itself: the header
   * renders before the game mounts, when the game's own `remainingLabel` has
   * no `$store` to read.
   */
  pauseLabel(this: RoutinePlayContext): string {
    return this.game
      ? formatRemaining(this.$store.game.timerRemainingMs)
      : this.headerClock();
  },

  clearPause(this: RoutinePlayContext) {
    this.timerPaused = false;
    this.sessionClock?.resume();
  },

  /**
   * One pause for every timed step. A game step keeps its own pause
   * (`$store.game.timerPaused`); an exercise or warm-up step freezes its
   * `SegmentTimer`. The routine's `SessionClock` follows either, so paused
   * time never counts toward the session.
   */
  togglePause(this: RoutinePlayContext) {
    if (!this.pausable()) return;
    if (this.game) this.game.togglePause?.();
    else toggleStepTimer(this);
    if (this.paused()) this.sessionClock?.pause();
    else this.sessionClock?.resume();
  },

  /**
   * The context row a routine finish confirm shows: routine name and step
   * position, then the step game's round and value.
   */
  stepContextRow(this: RoutinePlayContext): SessionContextRow | null {
    if (!this.training) return null;
    const gameRow = this.$store.game.contextRow(
      this.$store.trainingSession.gameSessionId,
    );
    return {
      title: this.routineName || null,
      stage: `Step ${this.training.state().stepIndex + 1} of ${this.steps.length}`,
      round: gameRow?.round ?? null,
      value: gameRow?.value ?? null,
    };
  },

  /**
   * Starts the step the engine is on. An already-active game is the one
   * failure the player can resolve without leaving the routine, so it is
   * held in `blockingSession` for the modal rather than thrown — every
   * other failure still reaches the caller's own handling.
   */
  async startCurrentStep(this: RoutinePlayContext) {
    const step = this.currentStep();
    if (!this.activityId || !step) return;
    let result: StartTrainingStepResponseData;
    try {
      result = await startTrainingStep(this.activityId, step.sequenceNumber);
    } catch (err: unknown) {
      const conflict = activeSessionConflict(err);
      if (!conflict) throw err;
      this.blockingSession = conflict;
      return;
    }
    this.blockingSession = null;
    this.openStep(result, step.durationSeconds);
  },

  /**
   * Binds a started step's server session to the screen: its engine, its
   * clock and the `trainingSession` store's step label. All three come
   * from `stepAdapterKey()`'s resolved adapter; this method does not
   * branch on the step kind.
   */
  openStep(
    this: RoutinePlayContext,
    result: StartTrainingStepResponseData,
    durationSeconds: number,
  ) {
    const step = this.currentStep();
    const adapter = step ? resolveStepAdapter(stepAdapterKey(step)) : null;
    if (!step || !adapter) {
      this.error = "This step kind is not supported on this device.";
      return;
    }
    this.currentSessionId = result.sessionId;
    this.currentParticipantRef = result.participant.ref;
    this.stepConfiguration = result.configuration;
    if (this.$store.trainingSession.active) {
      playAudioCue(STEP_CHANGE_CUE_HZ, STEP_CHANGE_CUE_SECONDS);
    }
    this.adapter = adapter;
    this.$store.trainingSession.setStep(adapter.headerLabel);
    adapter.open(this, result, durationSeconds);
  },

  /**
   * When the blocking game started, for the modal's own copy. Empty when
   * the server named no start time, so the sentence reads without it.
   */
  blockingStartedLabel(this: RoutinePlayContext): string {
    return startedDateLabel(this.blockingSession?.startedAt);
  },

  /**
   * Abandons the game that blocks the current step and starts that step
   * again, so a forgotten Ten Up One Down costs the player one tap instead
   * of the whole routine (issue #357). Only the player may end that game —
   * it can hold real darts — which is why nothing here runs automatically.
   * A retry that hits the conflict again re-arms the modal on whatever
   * session the server now names.
   */
  async resolveBlockingSession(this: RoutinePlayContext) {
    const blocking = this.blockingSession;
    if (!blocking || this.resolvingBlockingSession) return;
    this.resolvingBlockingSession = true;
    this.blockingError = "";
    try {
      await completeSession(blocking.sessionId, "ABANDONED");
    } catch {
      this.blockingError =
        "Could not abandon that game. Check your connection and try again.";
      this.resolvingBlockingSession = false;
      return;
    }
    this.blockingSession = null;
    try {
      await this.startCurrentStep();
    } catch (err: unknown) {
      this.error = stepAdvanceErrorMessage(err);
    } finally {
      this.resolvingBlockingSession = false;
    }
  },

  /**
   * The routine's own clock: one count-up spanning every step, started by
   * whichever step runs first and stopped only when the last one ends.
   * Idempotent — each step calls it, the first call wins.
   */
  startSessionClock(this: RoutinePlayContext) {
    if (this.sessionClock) return;
    this.$store.trainingSession.startSession();
    this.sessionClock = new SessionClock({
      onTick: (elapsed) => {
        this.$store.trainingSession.tick(elapsed);
      },
    });
    this.sessionClock.start();
  },

  stopSessionClock(this: RoutinePlayContext) {
    this.sessionClock?.stop();
    this.sessionClock = null;
  },

  /**
   * Called from the warm-up adapter's `open()`. Audio was unlocked by the
   * routine ready gate's gesture (`confirmRoutineReady`); `unlockAudio()`
   * here is a harmless repeat.
   */
  startWarmUpTimer(
    this: RoutinePlayContext,
    configuration: Record<string, unknown>,
  ) {
    this.clearPause();
    this.warmUpElapsedSeconds = 0;
    this.warmUpTimer = new SegmentTimer({
      direction: "countup",
      segmentDurationsSeconds: resolveWarmUpPhaseDurations(
        configuration as WarmUpEngineInput,
      ),
      onTick: (elapsed) => {
        this.warmUpElapsedSeconds = elapsed;
      },
      onSegmentChange: () => {
        this.warmUpEngine?.advance();
      },
      onComplete: () => {
        this.warmUpEngine?.advance();
        void this.completeCurrentStep();
      },
    });
    this.warmUpTimer.unlockAudio();
    this.warmUpTimer.start();
    this.startSessionClock();
  },

  formattedWarmUpElapsed(this: RoutinePlayContext): string {
    const minutes = Math.floor(this.warmUpElapsedSeconds / 60);
    const seconds = this.warmUpElapsedSeconds % 60;
    return `${minutes}:${seconds.toString().padStart(2, "0")}`;
  },

  warmUpSection(this: RoutinePlayContext): WarmUpSectionView {
    const state = this.warmUpEngine?.state();
    const configuration = this.warmUpConfiguration as WarmUpEngineInput | null;
    if (!state || !configuration) {
      return { name: "", position: "", targets: "", next: "", remaining: "" };
    }
    const endsAt = resolveWarmUpPhaseDurations(configuration)
      .slice(0, state.phaseIndex + 1)
      .reduce((sum, seconds) => sum + seconds, 0);
    return {
      name: state.phaseName,
      position: `SECTION ${state.phaseIndex + 1} OF ${state.phaseCount}`,
      targets: state.targets
        .map((target) => targetScoringTargetLabel(target).toUpperCase())
        .join(" "),
      next: configuration.phases[state.phaseIndex + 1]?.name ?? "Done",
      remaining: clock(Math.max(0, endsAt - this.warmUpElapsedSeconds)),
    };
  },

  warmUpHighlightPath(this: RoutinePlayContext): string {
    return dartboardHighlightPath(this.warmUpEngine?.state().targets ?? []);
  },

  warmUpDimPath(this: RoutinePlayContext): string {
    return dartboardDimPath(this.warmUpEngine?.state().targets ?? []);
  },

  warmUpRing(this: RoutinePlayContext): SectionRingPaths {
    const configuration = this.warmUpConfiguration as WarmUpEngineInput | null;
    if (!configuration) return { track: "", fill: "" };
    return sectionRingPaths(
      resolveWarmUpPhaseDurations(configuration),
      this.warmUpElapsedSeconds,
      WARM_UP_RING_RADIUS_MM,
    );
  },

  warmUpRingTrack(this: RoutinePlayContext): string {
    return this.warmUpRing().track;
  },

  warmUpRingFill(this: RoutinePlayContext): string {
    return this.warmUpRing().fill;
  },

  /**
   * The step's own clock. `SegmentTimer` drives both the on-screen
   * countdown and expiry, so there is no second scheduler to drift
   * against it. The engines stay clockless (D264): expiry reaches them
   * as `expireTimer()`.
   */
  startStepTimer(this: RoutinePlayContext, durationSeconds: number) {
    this.clearPause();
    this.stepRemainingSeconds = durationSeconds;
    this.stepTimer = new SegmentTimer({
      segmentDurationsSeconds: [durationSeconds],
      direction: "countdown",
      onTick: (remaining) => {
        this.stepRemainingSeconds = remaining;
      },
      onComplete: () => {
        for (const [slot] of DART_ENGINE_RECORDERS) this[slot]?.expireTimer();
        void this.completeCurrentStep();
      },
    });
    this.stepTimer.start();
    this.startSessionClock();
  },

  formattedStepRemaining(this: RoutinePlayContext): string {
    const remaining = Math.max(0, this.stepRemainingSeconds);
    const minutes = Math.floor(remaining / 60);
    const seconds = remaining % 60;
    return `${minutes}:${seconds.toString().padStart(2, "0")}`;
  },

  /**
   * Catch 40 ends on its own once the last outshot is attempted, so the
   * step completes without waiting for its deadline.
   */
  switchingPoints(this: RoutinePlayContext): number {
    return this.switchingEngine?.state().totalPoints ?? 0;
  },

  switchingTargetLabel(this: RoutinePlayContext): string {
    const target = this.switchingEngine?.state().currentTargetNumber;
    return target === undefined ? "" : String(target);
  },

  /** The current target's chip within `switchingSequence()`'s page. */
  switchingChipIndex(this: RoutinePlayContext): number {
    return windowIndex(this.switchingEngine?.state().targetIndex ?? 0);
  },

  doublePatternPoints(this: RoutinePlayContext): number {
    return this.doublePatternEngine?.state().totalPoints ?? 0;
  },

  doublePatternLabel(this: RoutinePlayContext): string {
    const double = this.doublePatternEngine?.state().currentDoubleNumber;
    return double === undefined ? "" : `D${double}`;
  },

  /** The current double's chip within `doublePatternSequence()`. */
  doublePatternChipIndex(this: RoutinePlayContext): number {
    return this.doublePatternEngine?.state().targetWithinPattern ?? 0;
  },

  targetScoringChain(this: RoutinePlayContext): number {
    return this.targetScoringEngine?.state().currentChain ?? 0;
  },

  targetScoringTargetLabel(this: RoutinePlayContext): string {
    const target = this.targetScoringEngine?.state().currentTargetNumber;
    return target === undefined ? "" : targetScoringTargetLabel(target);
  },

  targetScoringBestChain(this: RoutinePlayContext): number {
    return this.targetScoringEngine?.state().bestChain ?? 0;
  },

  targetScoringMarkToBeat(this: RoutinePlayContext): number | null {
    return this.targetScoringEngine?.state().markToBeat ?? null;
  },

  switchingChainChain(this: RoutinePlayContext): number {
    return this.switchingChainEngine?.state().currentChain ?? 0;
  },

  switchingChainTargetLabel(this: RoutinePlayContext): string {
    const target = this.switchingChainEngine?.state().currentTargetNumber;
    return target === undefined ? "" : targetScoringTargetLabel(target);
  },

  /** The current target's chip within `switchingChainSequence()`. */
  switchingChainChipIndex(this: RoutinePlayContext): number {
    return this.switchingChainEngine?.state().targetIndex ?? 0;
  },

  switchingChainBestChain(this: RoutinePlayContext): number {
    return this.switchingChainEngine?.state().bestChain ?? 0;
  },

  switchingChainMarkToBeat(this: RoutinePlayContext): number | null {
    return this.switchingChainEngine?.state().markToBeat ?? null;
  },

  scoreThresholdBeats(this: RoutinePlayContext): number {
    return this.scoreThresholdEngine?.state().beats ?? 0;
  },

  scoreThresholdVisits(this: RoutinePlayContext): number {
    return this.scoreThresholdEngine?.state().visits ?? 0;
  },

  scoreThresholdVisitTotal(this: RoutinePlayContext): number {
    return this.scoreThresholdEngine?.state().currentVisitTotal ?? 0;
  },

  scoreThresholdLastVisitTotal(this: RoutinePlayContext): number | null {
    return this.scoreThresholdEngine?.state().lastVisitTotal ?? null;
  },

  bullseyeCheckoutLastResult(this: RoutinePlayContext): string {
    const last = this.bullseyeCheckoutEngine?.state().lastVisitCheckout;
    if (last === undefined || last === null) return "—";
    return last ? "✓" : "✗";
  },

  bullUpLastResult(this: RoutinePlayContext): string {
    const last = this.bullUpEngine?.state().lastTier ?? null;
    if (last === null) return "—";
    return last === "BULLSEYE"
      ? "Bullseye"
      : last === "OUTER_BULL"
        ? "Outer bull"
        : "Miss";
  },

  checkoutSequenceOutshot(this: RoutinePlayContext): string {
    const outshot = this.checkoutSequenceEngine?.state().currentOutshot;
    return outshot === undefined || outshot === null ? "—" : String(outshot);
  },

  checkoutSequenceLastResult(this: RoutinePlayContext): string {
    return signedPoints(this.checkoutSequenceEngine?.state().lastAttemptPoints);
  },

  randomCheckoutLastResult(this: RoutinePlayContext): string {
    return checkoutMark(this.randomCheckoutEngine?.state().lastAttempt);
  },

  hitCountHits(this: RoutinePlayContext): number {
    return this.hitCountEngine?.state().hits ?? 0;
  },

  hitCountTargetLabel(this: RoutinePlayContext): string {
    return targetLabelOf(this.hitCountEngine?.state().currentTarget);
  },

  hitCountDartsLeft(this: RoutinePlayContext): number {
    return this.hitCountEngine?.state().dartsLeftOnTarget ?? 0;
  },

  hitCountPasses(this: RoutinePlayContext): number {
    return this.hitCountEngine?.state().passes ?? 0;
  },

  hitCountRate(this: RoutinePlayContext): string {
    return hitRateOf(this.hitCountEngine?.state());
  },

  switchbladeTotal(this: RoutinePlayContext): number {
    return this.switchbladeEngine?.state().total ?? 0;
  },

  switchbladeSlotLabel(this: RoutinePlayContext): string {
    return targetLabelOf(this.switchbladeEngine?.state().currentSlot);
  },

  switchbladeRound(this: RoutinePlayContext): number {
    return this.switchbladeEngine?.state().round ?? 1;
  },

  switchbladePasses(this: RoutinePlayContext): number {
    return this.switchbladeEngine?.state().passes ?? 0;
  },

  doublesLockBonus(this: RoutinePlayContext): number {
    return this.doublesLockEngine?.state().bonus ?? 0;
  },

  doublesLockTargetLabel(this: RoutinePlayContext): string {
    return targetLabelOf(this.doublesLockEngine?.state().currentDouble);
  },

  doublesLockLastLockLabel(this: RoutinePlayContext): string {
    const lock = this.doublesLockEngine?.state().lastLock;
    return lock ? boardTargetLabel(lock) : "—";
  },

  doublesLockPasses(this: RoutinePlayContext): number {
    return this.doublesLockEngine?.state().passes ?? 0;
  },

  doublesLockBestPass(this: RoutinePlayContext): string {
    const best = this.doublesLockEngine?.state().bestPassDarts;
    return best == null ? "—" : `${best} darts`;
  },

  halveItTotal(this: RoutinePlayContext): number {
    return this.halveItEngine?.state().total ?? 0;
  },

  halveItRound(this: RoutinePlayContext): number {
    return this.halveItEngine?.state().round ?? 1;
  },

  halveItPasses(this: RoutinePlayContext): number {
    return this.halveItEngine?.state().passes ?? 0;
  },

  halveItRate(this: RoutinePlayContext): string {
    return hitRateOf(this.halveItEngine?.state());
  },

  /** Snakes & Ladders' LEVEL score: 1 for D1 up to 21 for the bull. */
  snakesLaddersLevel(this: RoutinePlayContext): number {
    return (this.snakesLaddersEngine?.state().levelIndex ?? 0) + 1;
  },

  snakesLaddersTargetLabel(this: RoutinePlayContext): string {
    return targetLabelOf(this.snakesLaddersEngine?.state().currentLevel);
  },

  snakesLaddersHighest(this: RoutinePlayContext): string {
    return targetLabelOf(this.snakesLaddersEngine?.state().highestLevel);
  },

  snakesLaddersRounds(this: RoutinePlayContext): number {
    return this.snakesLaddersEngine?.state().rounds ?? 0;
  },

  snakesLaddersRate(this: RoutinePlayContext): string {
    return hitRateOf(this.snakesLaddersEngine?.state());
  },

  visitPathCheckouts(this: RoutinePlayContext): number {
    return this.visitPathEngine?.state().checkouts ?? 0;
  },

  visitPathAttempts(this: RoutinePlayContext): number {
    return this.visitPathEngine?.state().attempts ?? 0;
  },

  /** The last judged attempt's darts on target, as "2/3"; "—" before the first. */
  visitPathLastResult(this: RoutinePlayContext): string {
    const last = this.visitPathEngine?.state().lastAttempt;
    return last === undefined || last === null ? "—" : `${last}/3`;
  },

  doublesCountdownRemaining(this: RoutinePlayContext): number {
    return (
      this.doublesCountdownEngine?.state().remaining ?? DOUBLES_COUNTDOWN_START
    );
  },

  /** The round in play out of the path's 21, as "7/21". */
  doublesCountdownRound(this: RoutinePlayContext): string {
    const state = this.doublesCountdownEngine?.state();
    const round = Math.min(
      (state?.targetIndex ?? 0) + 1,
      DOUBLES_COUNTDOWN_PATH.length,
    );
    return `${round}/${DOUBLES_COUNTDOWN_PATH.length}`;
  },

  doublesCountdownHits(this: RoutinePlayContext): number {
    return this.doublesCountdownEngine?.state().hits ?? 0;
  },

  doublesCountdownRate(this: RoutinePlayContext): string {
    return hitRateOf(this.doublesCountdownEngine?.state());
  },

  marksToCloseMarks(this: RoutinePlayContext): number {
    return this.marksToCloseEngine?.state().marks ?? 0;
  },

  marksToCloseRound(this: RoutinePlayContext): number {
    return this.marksToCloseEngine?.state().round ?? 1;
  },

  /** The current target's marks out of five, as "3/5". */
  /** The current target's label (`20`, `25`), or "" while no engine is open. */
  marksToCloseTargetLabel(this: RoutinePlayContext): string {
    const index = this.marksToCloseEngine?.state().targetIndex;
    return targetLabelOf(
      index === undefined ? undefined : MARKS_TO_CLOSE_TARGETS[index],
    );
  },

  marksToCloseTargetMarks(this: RoutinePlayContext): string {
    const state = this.marksToCloseEngine?.state();
    const marks = state?.marksPerTarget[state.targetIndex] ?? 0;
    return `${marks}/${MARKS_TO_CLOSE}`;
  },

  /** Closed targets out of nine, as "4/9". */
  marksToCloseClosed(this: RoutinePlayContext): string {
    const closed = this.marksToCloseEngine?.state().closed ?? 0;
    return `${closed}/${MARKS_TO_CLOSE_TARGETS.length}`;
  },

  bullRunTargetLabel(this: RoutinePlayContext): string {
    return targetLabelOf(this.bullRunEngine ? { kind: "BULL" } : undefined);
  },

  /** Darts in either bull over darts thrown. */
  bullRunRate(this: RoutinePlayContext): string {
    return hitRateOf(this.bullRunEngine?.state());
  },

  /** The highest level checked out, or a dash before the first. */
  checkoutPyramidHighest(this: RoutinePlayContext): string {
    return String(this.checkoutPyramidEngine?.state().highestLevel || "—");
  },

  setupFinishTargetLabel(this: RoutinePlayContext): string {
    const index = this.setupFinishEngine?.state().targetIndex;
    return targetLabelOf(
      index === undefined ? undefined : SETUP_FINISH_PATH[index],
    );
  },

  /** Targets cleared out of the run's path, as "3/21". */
  setupFinishCleared(this: RoutinePlayContext): string {
    const cleared = this.setupFinishEngine?.state().cleared ?? 0;
    return `${cleared}/${setupFinishPathOf(this).length}`;
  },

  /** The double in play: half of what is left. */
  halvingDoublesTargetLabel(this: RoutinePlayContext): string {
    const remaining = this.halvingDoublesEngine?.state().remaining;
    return remaining === undefined ? "" : `D${remaining / 2}`;
  },

  /** Listed doubles checked out of the ten, as "3/10". */
  halvingDoublesHit(this: RoutinePlayContext): string {
    const checkouts = this.halvingDoublesEngine?.state().checkouts ?? 0;
    return `${checkouts}/${HALVING_DOUBLES_PATH.length}`;
  },

  halvingDoublesLastResult(this: RoutinePlayContext): string {
    return signedPoints(this.halvingDoublesEngine?.state().lastPoints);
  },

  checkoutTiersLastResult(this: RoutinePlayContext): string {
    return signedPoints(this.checkoutTiersEngine?.state().lastPoints);
  },

  ...rateReadouts("scoreThresholdEngine", {
    scoreThresholdBeatRate: ["beats", "visits"],
  }),
  ...rateReadouts("bullseyeCheckoutEngine", {
    bullseyeCheckoutRate: ["checkouts", "visits"],
  }),
  ...rateReadouts(
    "bullUpEngine",
    {
      bullUpBullseyeRate: ["bullseyes", "throws"],
      bullUpBullRate: ["bulls", "throws"],
    },
    wholePercentageDisplay,
  ),
  ...rateReadouts("randomCheckoutEngine", {
    randomCheckoutRate: ["checkouts", "attempts"],
  }),
  ...rateReadouts("setupFinishEngine", {
    setupFinishSetupRate: ["setups", "attempts"],
  }),
  ...rateReadouts("visitPathEngine", {
    visitPathTrebleRate: ["trebleHits", "trebleDarts"],
    visitPathBullRate: ["bullseyes", "bullDarts"],
  }),
  ...countReadouts("bullseyeCheckoutEngine", {
    bullseyeCheckoutCheckouts: "checkouts",
    bullseyeCheckoutVisits: "visits",
    bullseyeCheckoutLeft: "currentLeft",
  }),
  ...countReadouts("checkoutSequenceEngine", {
    checkoutSequencePoints: "points",
    checkoutSequenceLeft: "remaining",
    checkoutSequenceAttemptDart: "attemptDart",
    checkoutSequenceCheckouts: "checkouts",
  }),
  ...countReadouts("bullUpEngine", {
    bullUpThrows: "throws",
    bullUpBullseyes: "bullseyes",
    bullUpBulls: "bulls",
  }),
  ...countReadouts("randomCheckoutEngine", {
    randomCheckoutCheckouts: "checkouts",
    randomCheckoutStart: "startScore",
    randomCheckoutLeft: "remaining",
    randomCheckoutAttemptDart: "dartsInVisit",
  }),
  ...countReadouts("bullRunEngine", {
    bullRunTotal: "total",
    bullRunBest: "bestTotal",
    bullRunResets: "resets",
  }),
  ...countReadouts("checkoutPyramidEngine", {
    checkoutPyramidLeft: "remaining",
    checkoutPyramidAttempts: "attempts",
    checkoutPyramidDarts: "dartsThrown",
  }),
  ...countReadouts("setupFinishEngine", {
    setupFinishTotal: "setupTotal",
    setupFinishAttempts: "attempts",
  }),
  ...countReadouts("halvingDoublesEngine", {
    halvingDoublesPoints: "points",
    halvingDoublesLeft: "remaining",
  }),
  ...countReadouts("checkoutTiersEngine", {
    checkoutTiersPoints: "points",
    checkoutTiersLeft: "remaining",
    checkoutTiersCheckouts: "checkouts",
  }),
  ...countReadouts("jdcChallengeEngine", {
    jdcChallengeTotal: "total",
    jdcChallengeLowNumbers: "lowNumbers",
    jdcChallengeDoubles: "doubles",
    jdcChallengeHighNumbers: "highNumbers",
  }),

  /** The bed being closed, "T20", "D8" or "BULL". */
  closeSequenceTargetLabel(this: RoutinePlayContext): string {
    return targetLabelOf(this.closeSequenceEngine?.state().currentTarget);
  },

  /** Hits towards closing the target, "1/2"; a carried hit counts. */
  closeSequenceTargetHits(this: RoutinePlayContext): string {
    const hits = this.closeSequenceEngine?.state().targetHits ?? 0;
    return `${hits}/${HITS_TO_CLOSE}`;
  },

  /** Targets closed, "3/20". */
  closeSequenceClosed(this: RoutinePlayContext): string {
    const closed = this.closeSequenceEngine?.state().closed ?? 0;
    return `${closed}/${CLOSE_SEQUENCE_PATH.length}`;
  },
  ...rateReadouts("closeSequenceEngine", {
    closeSequenceRate: ["hits", "dartsThrown"],
  }),

  /** How the last attempt ended: "100", "OVER" or "UNDER", a dash before the first. */
  exactTotalLastResult(this: RoutinePlayContext): string {
    const last = this.exactTotalEngine?.state().lastAttempt;
    if (!last) return "—";
    return last === "SUCCESS" ? "100" : last;
  },

  /** Successes over judged attempts, "2/5". */
  exactTotalSuccesses(this: RoutinePlayContext): string {
    const state = this.exactTotalEngine?.state();
    return `${state?.successes ?? 0}/${state?.attempts ?? 0}`;
  },

  exactTotalDartsPerSuccess(this: RoutinePlayContext): string {
    const state = this.exactTotalEngine?.state();
    return dartsPerSuccessDisplay(
      state?.successDarts ?? 0,
      state?.successes ?? 0,
    );
  },
  ...countReadouts("exactTotalEngine", {
    exactTotalTotal: "total",
    exactTotalLeft: "remaining",
    exactTotalAttemptDart: "attemptDart",
  }),

  /** The number in play (`20`, `25`), or "" while no engine is open. */
  cricketNumbersTargetLabel(this: RoutinePlayContext): string {
    const index = this.cricketNumbersEngine?.state().targetIndex;
    return targetLabelOf(
      index === undefined ? undefined : CRICKET_NUMBERS_PATH[index],
    );
  },

  /** Marks on the number in play, "2/3". */
  cricketNumbersTargetMarks(this: RoutinePlayContext): string {
    const marks = this.cricketNumbersEngine?.state().targetMarks ?? 0;
    return `${marks}/${CRICKET_NUMBERS_MARKS}`;
  },

  cricketNumbersMarksPerVisit(this: RoutinePlayContext): string {
    const state = this.cricketNumbersEngine?.state();
    return marksPerVisitDisplay(state?.marks ?? 0, state?.dartsThrown ?? 0);
  },
  ...countReadouts("cricketNumbersEngine", {
    cricketNumbersMarks: "marks",
    cricketNumbersLaps: "laps",
  }),
  ...pathChipReadouts(
    "cricketNumbers",
    CRICKET_NUMBERS_PATH,
    (ctx) => ctx.cricketNumbersEngine?.state().targetIndex ?? 0,
    WIDE_CHIPS,
  ),

  doubleDownLastResult(this: RoutinePlayContext): string {
    return checkoutMark(this.doubleDownEngine?.state().lastAttempt);
  },
  ...countReadouts("doubleDownEngine", {
    doubleDownLeft: "remaining",
    doubleDownOutshot: "outshot",
    doubleDownTry: "currentTry",
    doubleDownCheckouts: "checkouts",
  }),
  ...rateReadouts("doubleDownEngine", {
    doubleDownRate: ["checkouts", "attempts"],
  }),

  /** The bed the next dart goes at, "T13", "S3", "25" or "BULL". */
  randomTargetsTargetLabel(this: RoutinePlayContext): string {
    const state = this.randomTargetsEngine?.state();
    return state ? randomTargetLabel(state.targets[state.targetIndex]) : "";
  },
  ...countReadouts("randomTargetsEngine", {
    randomTargetsHits: "hits",
    randomTargetsPerfect: "perfectVisits",
  }),
  ...rateReadouts("randomTargetsEngine", {
    randomTargetsRate: ["hits", "dartsThrown"],
  }),
  ...pathChipReadouts(
    "randomTargets",
    (ctx) =>
      ctx.randomTargetsEngine?.state().targets.map(randomTargetLabel) ?? [],
    (ctx) => ctx.randomTargetsEngine?.state().targetIndex ?? 0,
  ),

  /** Halve-It's list as chips; a zone keeps its words with a no-break space. */
  ...pathChipReadouts(
    "halveIt",
    HALVE_IT_PATH,
    (ctx) => ctx.halveItEngine?.state().targetIndex ?? 0,
  ),
  ...pathChipReadouts(
    "snakesLadders",
    SNAKES_LADDERS_PATH,
    (ctx) => ctx.snakesLaddersEngine?.state().levelIndex ?? 0,
  ),
  ...pathChipReadouts(
    "doublesCountdown",
    DOUBLES_COUNTDOWN_PATH,
    (ctx) => ctx.doublesCountdownEngine?.state().targetIndex ?? 0,
  ),
  ...pathChipReadouts(
    "marksToClose",
    MARKS_TO_CLOSE_TARGETS,
    (ctx) => ctx.marksToCloseEngine?.state().targetIndex ?? 0,
  ),
  ...pathChipReadouts(
    "checkoutPyramid",
    CHECKOUT_PYRAMID_LEVELS,
    (ctx) =>
      CHECKOUT_PYRAMID_LEVELS.indexOf(
        ctx.checkoutPyramidEngine?.state().level ?? CHECKOUT_PYRAMID_LEVELS[0],
      ),
    WIDE_CHIPS,
  ),
  ...pathChipReadouts(
    "setupFinish",
    setupFinishPathOf,
    (ctx) => ctx.setupFinishEngine?.state().targetIndex ?? 0,
    WIDE_CHIPS,
  ),
  ...pathChipReadouts(
    "halvingDoubles",
    HALVING_DOUBLES_PATH,
    (ctx) => ctx.halvingDoublesEngine?.state().targetIndex ?? 0,
    WIDE_CHIPS,
  ),
  ...pathChipReadouts(
    "checkoutTiers",
    CHECKOUT_TIERS_OUTSHOTS,
    (ctx) => ctx.checkoutTiersEngine?.state().targetIndex ?? 0,
    WIDE_CHIPS,
  ),
  ...pathChipReadouts(
    "jdcChallenge",
    JDC_CHALLENGE_TARGETS,
    (ctx) => ctx.jdcChallengeEngine?.state().targetIndex ?? 0,
    JDC_CHIPS,
  ),
  ...pathChipReadouts(
    "closeSequence",
    CLOSE_SEQUENCE_PATH,
    (ctx) => ctx.closeSequenceEngine?.state().targetIndex ?? 0,
    WIDE_CHIPS,
  ),

  dartsThrown(this: RoutinePlayContext): number {
    return this.activeDartEngine()?.state().dartsThrown ?? 0;
  },

  undoVisit(this: RoutinePlayContext) {
    this.activeDartEngine()?.undo();
    clearHiddenTimer(this);
  },

  async uploadCurrentStepFacts(this: RoutinePlayContext) {
    const facts = this.adapter?.facts(this);
    if (!facts || !this.currentSessionId || !this.currentParticipantRef) {
      return;
    }
    const resolved = resolveSoloParticipantRef(
      facts,
      this.currentParticipantRef,
    );
    const batch = buildEventsBatch(resolved);
    const idempotencyKey = crypto.randomUUID();
    await appendBatch(this.currentSessionId, idempotencyKey, batch);
  },

  /**
   * Snapshots the step that just finished while its engine/game store is
   * still in memory — `advanceAfterStepCompletion` closes the adapter a
   * few lines later, and nothing re-reads it afterwards. Warm-Up's own
   * adapter always returns `null`, since it throws no darts.
   */
  captureStepSummary(this: RoutinePlayContext) {
    const summary = this.adapter?.summarise(this);
    if (summary) this.stepSummaries.push(summary);
  },

  /**
   * Marks the routine complete server-side. Separate from the summary's
   * own visibility so a failed call leaves the player looking at their
   * results with a retry, rather than at a dead screen.
   */
  async completeRoutine(this: RoutinePlayContext) {
    if (!this.activityId) return;
    this.completionStatus = "saving";
    this.completionError = "";
    try {
      await apiCompleteTraining(this.activityId);
      this.completionStatus = "succeeded";
    } catch {
      this.completionError =
        "Could not save your session. Check your connection and retry.";
      this.completionStatus = "failed";
    }
  },

  dismissSummary(this: RoutinePlayContext) {
    this.$store.trainingSession.reset();
    globalThis.location.href = "/training";
  },

  async completeCurrentStep(this: RoutinePlayContext) {
    if (!this.currentSessionId || !this.training || !this.activityId) {
      return;
    }
    this.clearPause();
    clearHiddenTimer(this);
    if (this.stepTimer) {
      this.stepTimer.stop();
      this.stepTimer = null;
    }
    if (this.warmUpTimer) {
      this.warmUpTimer.stop();
      this.warmUpTimer = null;
    }
    try {
      await advanceAfterStepCompletion(
        this,
        this.currentSessionId,
        this.training,
      );
    } catch (err: unknown) {
      this.error = stepAdvanceErrorMessage(err);
    }
  },

  /**
   * A GAME step's own game store carries its engine and facts on
   * `$store.game` (via the adapter's `open`), so its wrapped
   * `abandonAndExit` (`game-step.data.ts`) already uploads any partial
   * darts, marks that session ABANDONED, abandons the routine, and
   * redirects to `/training`. Every earlier step has no `GameEngine`, so
   * it abandons the current step's session directly and never touches
   * `$store.game`.
   */
  async abandonAndExit(this: RoutinePlayContext) {
    if (this.game) {
      if (this.stepTimer) {
        this.stepTimer.stop();
        this.stepTimer = null;
      }
      this.stopSessionClock();
      this.$store.trainingSession.reset();
      return this.game.abandonAndExit();
    }
    if (this.$store.game.loading) return;
    this.$store.game.loading = true;
    this.error = "";
    try {
      if (this.stepTimer) {
        this.stepTimer.stop();
        this.stepTimer = null;
      }
      if (this.warmUpTimer) {
        this.warmUpTimer.stop();
        this.warmUpTimer = null;
      }
      this.stopSessionClock();
      this.$store.trainingSession.reset();
      if (this.currentSessionId) {
        await this.uploadCurrentStepFacts();
        await completeSession(this.currentSessionId, "ABANDONED");
      }
      if (this.activityId) {
        await abandonTraining(this.activityId);
      }
      globalThis.location.href = "/training";
    } catch {
      this.error = "Could not leave. Try again.";
      this.$store.game.loading = false;
    }
  },
};

/** One empty slot per step engine; a step fills the slot its exercise plays in. */
function emptyEngineSlots() {
  return {
    warmUpEngine: null,
    switchingEngine: null,
    doublePatternEngine: null,
    targetScoringEngine: null,
    switchingChainEngine: null,
    scoreThresholdEngine: null,
    bullseyeCheckoutEngine: null,
    bullUpEngine: null,
    checkoutSequenceEngine: null,
    randomCheckoutEngine: null,
    hitCountEngine: null,
    switchbladeEngine: null,
    doublesLockEngine: null,
    halveItEngine: null,
    snakesLaddersEngine: null,
    visitPathEngine: null,
    doublesCountdownEngine: null,
    marksToCloseEngine: null,
    bullRunEngine: null,
    checkoutPyramidEngine: null,
    setupFinishEngine: null,
    halvingDoublesEngine: null,
    checkoutTiersEngine: null,
    jdcChallengeEngine: null,
    closeSequenceEngine: null,
    exactTotalEngine: null,
    cricketNumbersEngine: null,
    doubleDownEngine: null,
    randomTargetsEngine: null,
  };
}

export function routinePlay() {
  return {
    loading: false,
    error: "",
    activityId: null,
    routineName: "",
    steps: [],
    currentSessionId: null,
    currentParticipantRef: null,
    training: null,
    ...emptyEngineSlots(),
    stepTimer: null,
    stepRemainingSeconds: 0,
    warmUpTimer: null,
    timerPaused: false,
    hiddenTurnKey: null as string | null,
    hiddenTimer: null as ReturnType<typeof setTimeout> | null,
    warmUpElapsedSeconds: 0,
    warmUpConfiguration: null,
    stepConfiguration: null,
    stepDetail: "",
    adapter: null as StepAdapter | null,
    game: null,
    sessionClock: null,
    blockingSession: null,
    blockingError: "",
    resolvingBlockingSession: false,
    openRoutine: null,
    openRoutineError: "",
    resolvingOpenRoutine: false,
    stepSummaries: [],
    routineFinished: false,
    routineReady: false,
    confirmingReady: false,
    completionStatus: "pending" as
      "pending" | "saving" | "succeeded" | "failed",
    completionError: "",
    ...dartRecorders(),
    ...boardInputData(
      (observation) => {
        const open = DART_ENGINE_RECORDERS.find(([slot]) => self[slot]);
        if (open) self[open[1]](observation);
      },
      () => self.activeDartEngine()?.facts().turns ?? [],
    ),
    ...routinePlayMethods,
  };
}
