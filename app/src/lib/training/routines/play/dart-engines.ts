import { armHiddenTimer, clearHiddenTimer } from "@lib/game/play-lifecycle";
import type { DartObservation } from "@modules/types";
import type { DartEngineSlot, RoutinePlayContext } from "@lib/types";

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
export function dartRecorders(): Record<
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

/** The open dart exercise's engine slot and recorder; undefined between dart exercises. */
export const openDartEngine = (ctx: RoutinePlayContext) =>
  DART_ENGINE_RECORDERS.find(([slot]) => ctx[slot]);

/** Tells every open engine that the step's time is up. */
export function expireDartEngines(ctx: RoutinePlayContext): void {
  for (const [slot] of DART_ENGINE_RECORDERS) ctx[slot]?.expireTimer();
}

/** The open dart engine and what the board does to it. */
export const dartEngineMethods = {
  activeDartEngine(
    this: RoutinePlayContext,
  ): RoutinePlayContext[DartEngineSlot] {
    const open = openDartEngine(this);
    return open ? this[open[0]] : null;
  },

  dartsThrown(this: RoutinePlayContext): number {
    return this.activeDartEngine()?.state().dartsThrown ?? 0;
  },

  undoVisit(this: RoutinePlayContext) {
    this.activeDartEngine()?.undo();
    clearHiddenTimer(this);
  },
};

/** One empty slot per step engine; a step fills the slot its exercise plays in. */
export function emptyEngineSlots() {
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
