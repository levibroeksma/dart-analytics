import {
  accuracyDisplay,
  checkoutPercentageDisplay,
  dartsPerSuccessDisplay,
  marksPerVisitDisplay,
} from "@lib/game/play-visit-stats";
import { boardTargetLabel } from "@modules/game/board-progression.module";
import { targetScoringTargetLabel } from "@modules/training/exercises/target-scoring.engine.module";
import { stepMetrics } from "@modules/stats/step-metrics.module";
import type {
  EngineFacts,
  SwitchingState,
  DoublePatternState,
  TargetScoringState,
  SwitchingChainState,
  ScoreThresholdState,
  BullseyeCheckoutState,
  BullUpState,
  CheckoutSequenceState,
  RandomCheckoutState,
  HitCountState,
  SwitchbladeState,
  DoublesLockState,
  HalveItState,
  SnakesLaddersState,
  VisitPathState,
  DoublesCountdownState,
  MarksToCloseState,
  BullRunState,
  CheckoutPyramidState,
  SetupFinishState,
  HalvingDoublesState,
  CheckoutTiersState,
  JdcChallengeState,
  CloseSequenceState,
  ExactTotalState,
  CricketNumbersState,
  DoubleDownState,
  RoutineStatRow,
  RoutineStepSummary,
} from "@modules/types";
import type {
  TuodSeatResult,
  ScoreTrainingSeatResult,
  OneTwentyOneSeatResult,
  AroundTheClockSeatResult,
  BaseballSeatResult,
  ShanghaiSeatResult,
  Bobs27SeatResult,
  FiveOhOneSeatResult,
  SinglesTrainingSeatResult,
  Bull500SeatResult,
  DoublesTrainingSeatResult,
} from "@lib/types";

const NO_VALUE = "—";

/**
 * Stands in for `facts` on every kind but Switching Standard, whose hit
 * count is the only one `stepMetrics` derives by replaying dart facts rather than
 * reading engine state alone (`stepMetrics`'s `switchingHits`). Every other
 * `summarise*` function takes its engine state only, so it has no real
 * facts to pass and none of its metrics needs them.
 */
const NO_FACTS: EngineFacts = { stages: [], turns: [] };

/**
 * A rate over no darts is not 0% — it is nothing to report, so an
 * untouched exercise reads as a dash rather than a failed one.
 */
function hitRateRow(hits: number, darts: number): RoutineStatRow {
  return {
    label: "Hit rate",
    value: checkoutPercentageDisplay(hits, darts),
  };
}

/** Whether a run that can end on its own did. */
function finishedRow({ finishes }: Record<string, number>): RoutineStatRow {
  return { label: "Finished", value: finishes === 1 ? "Yes" : "No" };
}

/** A finishing run's closing rows (Snakes & Ladders, 420): rounds, whether it finished, darts, then hit rate. */
function finishRunRows(metrics: Record<string, number>): RoutineStatRow[] {
  return [
    { label: "Rounds", value: String(metrics.rounds) },
    finishedRow(metrics),
    { label: "Darts", value: String(metrics.darts) },
    hitRateRow(metrics.hits, metrics.darts),
  ];
}

/** A multi-pass exercise's closing rows: passes, any `afterPasses` rows, darts, then hit rate. */
function passRows(
  passes: number,
  darts: number,
  hits: number,
  afterPasses: readonly RoutineStatRow[] = [],
): RoutineStatRow[] {
  return [
    { label: "Passes", value: String(passes) },
    ...afterPasses,
    { label: "Darts", value: String(darts) },
    hitRateRow(hits, darts),
  ];
}

/**
 * Switching Standard scores a dart only when it lands on the target that dart was
 * thrown at, and every `DartFact` carries both numbers, so the hit count
 * needs neither the config nor the ruleset's scoring table.
 */
export function summariseSwitching(
  state: SwitchingState,
  facts: EngineFacts,
): RoutineStepSummary {
  const { points, darts, hits } = stepMetrics(
    "SWITCHING:STANDARD",
    state,
    facts,
  );
  return {
    stepKey: "SWITCHING:STANDARD",
    label: "Switching",
    rows: [
      { label: "Points", value: String(points) },
      { label: "Darts", value: String(darts) },
      hitRateRow(hits, darts),
    ],
  };
}

/**
 * Double Pattern awards exactly one point per double hit, so the engine's
 * `totalPoints` is the hit count and the rate needs no fact replay.
 */
export function summariseDoublePattern(
  state: DoublePatternState,
): RoutineStepSummary {
  const { hits, darts } = stepMetrics("DOUBLE_PATTERN", state, NO_FACTS);
  return {
    stepKey: "DOUBLE_PATTERN",
    label: "Doubles",
    rows: [
      { label: "Doubles hit", value: String(hits) },
      { label: "Darts", value: String(darts) },
      hitRateRow(hits, darts),
    ],
  };
}

/**
 * Target Scoring's result is its best chain — overall, then per target in
 * list order. The engine already folds a chain still live at expiry into
 * both, and counts its own hits, so no fact replay is needed.
 */
export function summariseTargetScoring(
  state: TargetScoringState,
): RoutineStepSummary {
  const { bestChain, darts, hits } = stepMetrics(
    "TARGET_SCORING",
    state,
    NO_FACTS,
  );
  return {
    stepKey: "TARGET_SCORING",
    label: "Target Scoring",
    rows: [
      { label: "Best chain", value: String(bestChain) },
      ...state.bestChainByTarget.map(({ targetNumber, bestChain }) => ({
        label: `Best on ${targetScoringTargetLabel(targetNumber)}`,
        value: String(bestChain),
      })),
      { label: "Darts", value: String(darts) },
      hitRateRow(hits, darts),
    ],
  };
}

/**
 * Switching Chain's result is its best chain, then how many full passes
 * through the sequence the run made. The engine folds a chain still live at
 * expiry into `bestChain`, so no fact replay is needed.
 */
export function summariseSwitchingChain(
  state: SwitchingChainState,
): RoutineStepSummary {
  const { bestChain, sequences, darts, hits } = stepMetrics(
    "SWITCHING:CHAIN",
    state,
    NO_FACTS,
  );
  return {
    stepKey: "SWITCHING:CHAIN",
    label: "Switching Chain",
    rows: [
      { label: "Best chain", value: String(bestChain) },
      { label: "Sequences", value: String(sequences) },
      { label: "Darts", value: String(darts) },
      hitRateRow(hits, darts),
    ],
  };
}

/**
 * 65 or More's result is how many visits beat the threshold, out of how
 * many were judged. An unfinished visit at expiry is not judged, so its
 * darts count toward Darts but not Visits.
 */
export function summariseScoreThreshold(
  state: ScoreThresholdState,
): RoutineStepSummary {
  const { beats, visits, darts } = stepMetrics(
    "SCORE_THRESHOLD",
    state,
    NO_FACTS,
  );
  return {
    stepKey: "SCORE_THRESHOLD",
    label: "65 or More",
    rows: [
      { label: "Beats", value: String(beats) },
      { label: "Visits", value: String(visits) },
      {
        label: "Beat rate",
        value: visits === 0 ? NO_VALUE : accuracyDisplay(beats, visits),
      },
      { label: "Darts", value: String(darts) },
    ],
  };
}

/**
 * Bullseye Checkouts' result is how many visits checked out 81 on the bull,
 * out of how many were judged. An unfinished visit at expiry is not judged,
 * so its darts count toward Darts but not Visits.
 */
export function summariseBullseyeCheckout(
  state: BullseyeCheckoutState,
): RoutineStepSummary {
  const { checkouts, visits, darts } = stepMetrics(
    "BULLSEYE_CHECKOUT",
    state,
    NO_FACTS,
  );
  return {
    stepKey: "BULLSEYE_CHECKOUT",
    label: "Bullseye Checkouts",
    rows: [
      { label: "Checkouts", value: String(checkouts) },
      { label: "Visits", value: String(visits) },
      {
        label: "Checkout rate",
        value: visits === 0 ? NO_VALUE : accuracyDisplay(checkouts, visits),
      },
      { label: "Darts", value: String(darts) },
    ],
  };
}

/**
 * Bull Up Practice's result is how often a single cold dart found the bull,
 * split by ring. Every throw is judged on landing; none is left open.
 */
export function summariseBullUp(state: BullUpState): RoutineStepSummary {
  const { throws, bullseyes, bulls } = stepMetrics("BULL_UP", state, NO_FACTS);
  const rate = (hits: number) =>
    throws === 0 ? NO_VALUE : accuracyDisplay(hits, throws);
  return {
    stepKey: "BULL_UP",
    label: "Bull Up Practice",
    rows: [
      { label: "Throws", value: String(throws) },
      { label: "Bullseyes", value: String(bullseyes) },
      { label: "Bulls", value: String(bulls) },
      { label: "Bullseye rate", value: rate(bullseyes) },
      { label: "Bull rate", value: rate(bulls) },
    ],
  };
}

function checkoutRows(checkouts: number, attempts: number, darts: number) {
  return [
    { label: "Checkouts", value: String(checkouts) },
    { label: "Attempts", value: String(attempts) },
    {
      label: "Checkout rate",
      value: attempts === 0 ? NO_VALUE : accuracyDisplay(checkouts, attempts),
    },
    { label: "Darts", value: String(darts) },
  ];
}

/**
 * Catch 40's result is its points total, with how many outshots checked out
 * of how many were attempted. An attempt open at expiry is not counted, so
 * its darts count toward Darts but not Attempts.
 */
export function summariseCheckoutSequence(
  state: CheckoutSequenceState,
): RoutineStepSummary {
  const { points, checkouts, attempts, darts } = stepMetrics(
    "CHECKOUT_SEQUENCE",
    state,
    NO_FACTS,
  );
  return {
    stepKey: "CHECKOUT_SEQUENCE",
    label: "Catch 40",
    rows: [
      { label: "Points", value: String(points) },
      ...checkoutRows(checkouts, attempts, darts),
    ],
  };
}

/**
 * Random Checkout's result is its checkout count, with the rate over judged
 * attempts. An attempt open at expiry is not counted, so its darts count
 * toward Darts but not Attempts.
 */
export function summariseRandomCheckout(
  state: RandomCheckoutState,
): RoutineStepSummary {
  return endlessCheckoutSummary("RANDOM_CHECKOUT", "Random Checkout", state);
}

/** Double Down's result: its checkouts, with the rate over judged tries. */
export function summariseDoubleDown(
  state: DoubleDownState,
): RoutineStepSummary {
  return endlessCheckoutSummary("DOUBLE_DOWN", "Double Down", state);
}

function endlessCheckoutSummary(
  stepKey: "RANDOM_CHECKOUT" | "DOUBLE_DOWN",
  label: string,
  state: RandomCheckoutState | DoubleDownState,
): RoutineStepSummary {
  const { checkouts, attempts, darts } = stepMetrics(stepKey, state, NO_FACTS);
  return { stepKey, label, rows: checkoutRows(checkouts, attempts, darts) };
}

/**
 * Hit Count's result is its hits — overall, then per target in list order —
 * then passes and darts. The engine sums every pass, so no replay is needed.
 */
export function summariseHitCount(state: HitCountState): RoutineStepSummary {
  const { hits, darts } = stepMetrics("HIT_COUNT", state, NO_FACTS);
  return {
    stepKey: "HIT_COUNT",
    label: "Hit Count",
    rows: [
      { label: "Hits", value: String(hits) },
      ...state.hitsPerTarget.map((entry) => ({
        label: `Hits on ${boardTargetLabel(entry.target)}`,
        value: String(entry.hits),
      })),
      ...passRows(state.passes, darts, hits),
    ],
  };
}

/**
 * SwitchBlade's result is its total, then each round's points summed over
 * every pass, then passes, darts and hit rate.
 */
export function summariseSwitchblade(
  state: SwitchbladeState,
): RoutineStepSummary {
  const { points, darts, hits } = stepMetrics("SWITCHBLADE", state, NO_FACTS);
  return {
    stepKey: "SWITCHBLADE",
    label: "SwitchBlade",
    rows: [
      { label: "Total", value: String(points) },
      ...state.roundTotals.map((total, index) => ({
        label: `Round ${index + 1}`,
        value: String(total),
      })),
      ...passRows(state.passes, darts, hits),
    ],
  };
}

/**
 * Doubles Lock's result is its bonus and locks over every pass, then
 * passes, the best pass's darts, darts and hit rate.
 */
export function summariseDoublesLock(
  state: DoublesLockState,
): RoutineStepSummary {
  const { bonus, locks, darts, hits } = stepMetrics(
    "DOUBLES_LOCK",
    state,
    NO_FACTS,
  );
  return {
    stepKey: "DOUBLES_LOCK",
    label: "Doubles Lock",
    rows: [
      { label: "Bonus", value: String(bonus) },
      { label: "Locks", value: String(locks) },
      ...passRows(state.passes, darts, hits, [
        {
          label: "Best pass",
          value:
            state.bestPassDarts === null ? "—" : `${state.bestPassDarts} darts`,
        },
      ]),
    ],
  };
}

/**
 * Halve-It's result is its total and halvings, then each round's hits
 * summed over every pass, then passes, darts and hit rate.
 */
export function summariseHalveIt(state: HalveItState): RoutineStepSummary {
  const { points, halvings, darts, hits } = stepMetrics(
    "HALVE_IT",
    state,
    NO_FACTS,
  );
  return {
    stepKey: "HALVE_IT",
    label: "Halve-It",
    rows: [
      { label: "Total", value: String(points) },
      { label: "Halvings", value: String(halvings) },
      ...state.hitsPerTarget.map((entry, index) => ({
        label: `Round ${index + 1} (${boardTargetLabel(entry.target)})`,
        value: String(entry.hits),
      })),
      ...passRows(state.passes, darts, hits),
    ],
  };
}

/**
 * Snakes & Ladders' result is the highest level reached, rounds, whether
 * three bullseyes finished the run, darts and hit rate.
 */
export function summariseSnakesLadders(
  state: SnakesLaddersState,
): RoutineStepSummary {
  return {
    stepKey: "DOUBLES_SNAKES_LADDERS",
    label: "Doubles Snakes & Ladders",
    rows: [
      { label: "Highest level", value: boardTargetLabel(state.highestLevel) },
      ...finishRunRows(stepMetrics("DOUBLES_SNAKES_LADDERS", state, NO_FACTS)),
    ],
  };
}

/**
 * Reuses TUOD's own results snapshot rather than recomputing it;
 * `checkoutPercentage` is null whenever the session was not played on the
 * visual board.
 */
export function summariseTuod(seat: TuodSeatResult): RoutineStepSummary {
  return {
    stepKey: "GAME:TUOD_V1",
    label: "Finishing",
    rows: [
      { label: "Target reached", value: String(seat.target) },
      { label: "Checkout %", value: seat.checkoutPercentage ?? NO_VALUE },
    ],
  };
}

/**
 * Reuses Score Training's own results snapshot. `ScoreTrainingSeatResult`
 * carries no per-visit dart count (only `total`/`threeDartAverage`/etc.), so
 * — unlike Switching/Double Pattern — this summary has no "Darts" row.
 */
export function summariseScoreTraining(
  seat: ScoreTrainingSeatResult,
): RoutineStepSummary {
  return {
    stepKey: "GAME:SCORE_TRAINING_V1",
    label: "Scoring",
    rows: [
      { label: "Points", value: String(seat.total) },
      { label: "Average", value: seat.threeDartAverage },
    ],
  };
}

/**
 * Reuses 121's own results snapshot rather than recomputing it;
 * `checkoutPercentage` is null whenever the session was not played on the
 * visual board.
 */
export function summariseOneTwentyOne(
  seat: OneTwentyOneSeatResult,
): RoutineStepSummary {
  return {
    stepKey: "GAME:121_V2",
    label: "121",
    rows: [
      { label: "Target reached", value: String(seat.target) },
      { label: "Checkout %", value: seat.checkoutPercentage ?? NO_VALUE },
    ],
  };
}

/**
 * Reuses Around the Clock's own results snapshot. A routine step is always
 * timed, so laps and the target reached are the result; an untimed seat
 * reads as a dash.
 */
export function summariseAroundTheClock(
  seat: AroundTheClockSeatResult,
): RoutineStepSummary {
  return {
    stepKey: "GAME:AROUND_THE_CLOCK_V2",
    label: "Around the Clock",
    rows: [
      {
        label: "Laps",
        value: seat.laps === null ? NO_VALUE : String(seat.laps),
      },
      { label: "Reached", value: seat.targetAtEnd ?? NO_VALUE },
      { label: "Accuracy", value: seat.accuracy },
    ],
  };
}

/** Reads Baseball Darts' own results snapshot: finished games, the best of them, then every game's runs and accuracy. */
export function summariseBaseball(
  seat: BaseballSeatResult,
): RoutineStepSummary {
  return {
    stepKey: "GAME:BASEBALL_V2",
    label: "Baseball Darts",
    rows: [
      { label: "Games completed", value: String(seat.gamesCompleted ?? 0) },
      { label: "Best game", value: String(seat.bestGame ?? NO_VALUE) },
      { label: "Total runs", value: String(seat.totalRuns ?? seat.runs) },
      { label: "Accuracy", value: seat.accuracy },
    ],
  };
}

/** Reads Shanghai's own results snapshot: finished runs, the best of them and accuracy. */
export function summariseShanghai(
  seat: ShanghaiSeatResult,
): RoutineStepSummary {
  return {
    stepKey: "GAME:SHANGHAI_V4",
    label: "Shanghai",
    rows: [
      { label: "Runs", value: String(seat.runs ?? 0) },
      { label: "Best run", value: seat.bestRun ?? NO_VALUE },
      { label: "Accuracy", value: seat.accuracy },
    ],
  };
}

/** Reuses Bob's 27's own results snapshot: the final score, the double reached and the hit rate. */
export function summariseBobs27(seat: Bobs27SeatResult): RoutineStepSummary {
  return {
    stepKey: "GAME:BOBS27_V3",
    label: "Bob's 27",
    rows: [
      { label: "Score", value: String(seat.score) },
      { label: "Reached", value: seat.highestNumberReached },
      { label: "Doubles hit", value: seat.doubleHitRate },
    ],
  };
}

/**
 * Reuses 501's own results snapshot. A routine step is always Speed 501, so
 * completed legs are the result; the best leg reads as a dash without one.
 */
export function summariseFiveOhOne(
  seat: FiveOhOneSeatResult,
): RoutineStepSummary {
  return {
    stepKey: "GAME:501_V3",
    label: "Speed 501",
    rows: [
      { label: "Legs", value: String(seat.legsWon) },
      { label: "Average", value: seat.threeDartAverage },
      {
        label: "Best leg",
        value: seat.bestLeg === "—" ? NO_VALUE : `${seat.bestLeg} darts`,
      },
      { label: "Checkout %", value: seat.checkoutPercentage ?? NO_VALUE },
    ],
  };
}

/**
 * Reuses Singles Training's own results snapshot. A routine step is always
 * timed, so its runs are the result; an untimed seat reads as a dash.
 */
export function summariseSinglesTraining(
  seat: SinglesTrainingSeatResult,
): RoutineStepSummary {
  const { timed, accuracy } = seat;
  return {
    stepKey: "GAME:SINGLES_V5",
    label: "Singles Training",
    rows: [
      {
        label: "Runs completed",
        value: timed ? String(timed.runsCompleted) : NO_VALUE,
      },
      { label: "Best run", value: timed ? String(timed.bestRun) : NO_VALUE },
      { label: "Accuracy", value: accuracy },
    ],
  };
}

/**
 * Reuses Bull 500's own results snapshot. A routine step is always timed, so
 * the runs completed and the best run are the result; an untimed seat reads
 * as a dash.
 */
export function summariseBull500(seat: Bull500SeatResult): RoutineStepSummary {
  return {
    stepKey: "GAME:BULL_500_V2",
    label: "Bull 500",
    rows: [
      {
        label: "Runs completed",
        value: seat.runs === null ? NO_VALUE : String(seat.runs),
      },
      { label: "Best run", value: seat.bestRun ?? NO_VALUE },
      { label: "Useful unlocks", value: seat.usefulUnlockRate },
    ],
  };
}

/**
 * Reuses Doubles Training's own results snapshot. A routine step is always
 * timed, so its completed runs lead and the best of them follows.
 */
export function summariseDoublesTraining(
  seat: DoublesTrainingSeatResult,
): RoutineStepSummary {
  return {
    stepKey: "GAME:DOUBLES_TRAINING_V3",
    label: "Doubles Training",
    rows: [
      { label: "Runs completed", value: String(seat.runs ?? 0) },
      { label: "Best run", value: seat.bestRun ?? NO_VALUE },
      { label: "Reached", value: seat.reached ?? NO_VALUE },
      { label: "Darts", value: String(seat.dartsThrown ?? 0) },
      hitRateRow(seat.hits, seat.dartsThrown ?? 0),
    ],
  };
}

/**
 * 170 Practice's result is its checkouts out of judged attempts, the
 * attempts with two of three on target, then the treble and bullseye rates
 * and darts. An attempt still open at expiry is not judged.
 */
export function summariseVisitPath(state: VisitPathState): RoutineStepSummary {
  const { checkouts, attempts, twoOfThree, darts } = stepMetrics(
    "VISIT_PATH",
    state,
    NO_FACTS,
  );
  const rate = (hits: number, of: number) =>
    of === 0 ? NO_VALUE : accuracyDisplay(hits, of);
  return {
    stepKey: "VISIT_PATH",
    label: "170 Practice",
    rows: [
      { label: "Checkouts", value: String(checkouts) },
      { label: "Attempts", value: String(attempts) },
      { label: "Checkout rate", value: rate(checkouts, attempts) },
      { label: "2 of 3", value: rate(twoOfThree, attempts) },
      { label: "T20 rate", value: rate(state.trebleHits, state.trebleDarts) },
      { label: "Bull rate", value: rate(state.bullseyes, state.bullDarts) },
      { label: "Darts", value: String(darts) },
    ],
  };
}

export function summariseDoublesCountdown(
  state: DoublesCountdownState,
): RoutineStepSummary {
  return {
    stepKey: "DOUBLES_COUNTDOWN",
    label: "420",
    rows: [
      { label: "Remaining", value: String(state.remaining) },
      ...finishRunRows(stepMetrics("DOUBLES_COUNTDOWN", state, NO_FACTS)),
    ],
  };
}

/** A1 Routine's result: the round reached, marks and closed targets, whether all nine closed, darts and hit rate. */
export function summariseMarksToClose(
  state: MarksToCloseState,
): RoutineStepSummary {
  const metrics = stepMetrics("MARKS_TO_CLOSE", state, NO_FACTS);
  return {
    stepKey: "MARKS_TO_CLOSE",
    label: "A1 Routine",
    rows: [
      { label: "Marks", value: `${metrics.marks}/45` },
      { label: "Closed", value: `${metrics.closed}/9` },
      ...finishRunRows({ ...metrics, rounds: state.round }),
    ],
  };
}

/** Bullseye 500's result: the best total, resets, whether it reached 500, darts, then the either-bull and bullseye rates. */
export function summariseBullRun(state: BullRunState): RoutineStepSummary {
  const metrics = stepMetrics("BULL_RUN", state, NO_FACTS);
  const rate = (hits: number) => checkoutPercentageDisplay(hits, metrics.darts);
  return {
    stepKey: "BULL_RUN",
    label: "Bullseye 500",
    rows: [
      { label: "Best total", value: String(metrics.bestTotal) },
      { label: "Resets", value: String(metrics.resets) },
      finishedRow(metrics),
      { label: "Darts", value: String(metrics.darts) },
      { label: "Bull rate", value: rate(metrics.hits) },
      { label: "Bullseye rate", value: rate(metrics.bullseyes) },
    ],
  };
}

/** Finishing Pyramid's result: the highest level checked out, whether it reached the summit, then the checkout rows. */
export function summariseCheckoutPyramid(
  state: CheckoutPyramidState,
): RoutineStepSummary {
  const metrics = stepMetrics("CHECKOUT_PYRAMID", state, NO_FACTS);
  return {
    stepKey: "CHECKOUT_PYRAMID",
    label: "Finishing Pyramid",
    rows: [
      {
        label: "Highest level",
        value: String(metrics.highestLevel || NO_VALUE),
      },
      finishedRow(metrics),
      ...checkoutRows(metrics.checkouts, metrics.attempts, metrics.darts),
    ],
  };
}

/** Frustration's result: targets cleared, whether the run finished, its attempts, then the setup and finish-dart rates. */
export function summariseSetupFinish(
  state: SetupFinishState,
): RoutineStepSummary {
  const metrics = stepMetrics("SETUP_FINISH", state, NO_FACTS);
  return {
    stepKey: "SETUP_FINISH",
    label: "Frustration",
    rows: [
      { label: "Cleared", value: `${metrics.cleared}/${state.pathLength}` },
      finishedRow(metrics),
      { label: "Attempts", value: String(metrics.attempts) },
      {
        label: "Setup rate",
        value: checkoutPercentageDisplay(metrics.setups, metrics.attempts),
      },
      {
        label: "Finish rate",
        value: checkoutPercentageDisplay(metrics.hits, metrics.setups),
      },
      { label: "Darts", value: String(metrics.darts) },
    ],
  };
}

/** Halving Doubles' result: points, doubles hit, whether the list was finished, then the hit rate and darts. */
export function summariseHalvingDoubles(
  state: HalvingDoublesState,
): RoutineStepSummary {
  const metrics = stepMetrics("HALVING_DOUBLES", state, NO_FACTS);
  return {
    stepKey: "HALVING_DOUBLES",
    label: "Halving Doubles",
    rows: [
      { label: "Points", value: String(metrics.points) },
      { label: "Doubles hit", value: `${metrics.checkouts}/10` },
      finishedRow(metrics),
      hitRateRow(metrics.checkouts, metrics.attempts),
      { label: "Darts", value: String(metrics.darts) },
    ],
  };
}

/** Hubbe's result: points, whether 130 was reached, then the checkout rows. */
export function summariseCheckoutTiers(
  state: CheckoutTiersState,
): RoutineStepSummary {
  const metrics = stepMetrics("CHECKOUT_TIERS", state, NO_FACTS);
  return {
    stepKey: "CHECKOUT_TIERS",
    label: "Hubbe",
    rows: [
      { label: "Points", value: String(metrics.points) },
      finishedRow(metrics),
      ...checkoutRows(metrics.checkouts, metrics.attempts, metrics.darts),
    ],
  };
}

/** JDC Challenge's result: the total and its three parts, Shanghais, whether the run was finished, then the doubles rate and darts. */
export function summariseJdcChallenge(
  state: JdcChallengeState,
): RoutineStepSummary {
  const metrics = stepMetrics("JDC_CHALLENGE", state, NO_FACTS);
  return {
    stepKey: "JDC_CHALLENGE",
    label: "JDC Challenge",
    rows: [
      { label: "Total", value: String(metrics.points) },
      { label: "Shanghai 10–15", value: String(state.lowNumbers) },
      { label: "Doubles", value: String(state.doubles) },
      { label: "Shanghai 15–20", value: String(state.highNumbers) },
      { label: "Shanghais", value: String(metrics.shanghais) },
      finishedRow(metrics),
      {
        label: "Double rate",
        value: checkoutPercentageDisplay(
          metrics.doublesHit,
          metrics.doublesThrown,
        ),
      },
      { label: "Darts", value: String(metrics.darts) },
    ],
  };
}

/** Mikko's Megatrain's result: targets closed, whether the bullseye closed, darts and hit rate. */
export function summariseCloseSequence(
  state: CloseSequenceState,
): RoutineStepSummary {
  const metrics = stepMetrics("CLOSE_SEQUENCE", state, NO_FACTS);
  return {
    stepKey: "CLOSE_SEQUENCE",
    label: "Mikko's Megatrain",
    rows: [
      { label: "Closed", value: `${metrics.closed}/20` },
      finishedRow(metrics),
      { label: "Darts", value: String(metrics.darts) },
      hitRateRow(metrics.hits, metrics.darts),
    ],
  };
}

/**
 * Nine Dart Century's result: attempts that made exactly 100, of how many,
 * and the darts a success took. An attempt open at expiry counts only
 * towards Darts.
 */
export function summariseExactTotal(
  state: ExactTotalState,
): RoutineStepSummary {
  const metrics = stepMetrics("EXACT_TOTAL", state, NO_FACTS);
  const { successes, attempts, successDarts, darts } = metrics;
  return {
    stepKey: "EXACT_TOTAL",
    label: "Nine Dart Century",
    rows: [
      { label: "Successes", value: String(successes) },
      { label: "Attempts", value: String(attempts) },
      {
        label: "Success rate",
        value: checkoutPercentageDisplay(successes, attempts),
      },
      {
        label: "Darts per success",
        value: dartsPerSuccessDisplay(successDarts, successes),
      },
      { label: "Darts", value: String(darts) },
    ],
  };
}

/** Cricket Numbers' result: numbers closed over every lap, full laps, and the marks scored per visit. */
export function summariseCricketNumbers(
  state: CricketNumbersState,
): RoutineStepSummary {
  const metrics = stepMetrics("CRICKET_NUMBERS", state, NO_FACTS);
  const { closed, marks, darts } = metrics;
  return {
    stepKey: "CRICKET_NUMBERS",
    label: "Cricket Numbers",
    rows: [
      { label: "Closed", value: String(closed) },
      { label: "Laps", value: String(state.laps) },
      { label: "Marks per visit", value: marksPerVisitDisplay(marks, darts) },
      { label: "Darts", value: String(darts) },
    ],
  };
}
