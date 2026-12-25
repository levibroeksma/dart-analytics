import { bullUpEngineFactory } from "@modules/training/exercises/bull-up.engine.module";
import { checkoutSequenceEngineFactory } from "@modules/training/exercises/checkout-sequence.engine.module";
import { randomCheckoutEngineFactory } from "@modules/training/exercises/random-checkout.engine.module";
import { hitCountEngineFactory } from "@modules/training/exercises/hit-count.engine.module";
import { doublesLockEngineFactory } from "@modules/training/exercises/doubles-lock.engine.module";
import { halveItEngineFactory } from "@modules/training/exercises/halve-it.engine.module";
import { marksToCloseEngineFactory } from "@modules/training/exercises/marks-to-close.engine.module";
import { bullRunEngineFactory } from "@modules/training/exercises/bull-run.engine.module";
import { checkoutPyramidEngineFactory } from "@modules/training/exercises/checkout-pyramid.engine.module";
import { setupFinishEngineFactory } from "@modules/training/exercises/setup-finish.engine.module";
import { halvingDoublesEngineFactory } from "@modules/training/exercises/halving-doubles.engine.module";
import { checkoutTiersEngineFactory } from "@modules/training/exercises/checkout-tiers.engine.module";
import { jdcChallengeEngineFactory } from "@modules/training/exercises/jdc-challenge.engine.module";
import { closeSequenceEngineFactory } from "@modules/training/exercises/close-sequence.engine.module";
import { exactTotalEngineFactory } from "@modules/training/exercises/exact-total.engine.module";
import { cricketNumbersEngineFactory } from "@modules/training/exercises/cricket-numbers.engine.module";
import { doubleDownEngineFactory } from "@modules/training/exercises/double-down.engine.module";
import { randomTargetsEngineFactory } from "@modules/training/exercises/random-targets.engine.module";
import { doublesCountdownEngineFactory } from "@modules/training/exercises/doubles-countdown.engine.module";
import { visitPathEngineFactory } from "@modules/training/exercises/visit-path.engine.module";
import { snakesLaddersEngineFactory } from "@modules/training/exercises/snakes-ladders.engine.module";
import { switchbladeEngineFactory } from "@modules/training/exercises/switchblade.engine.module";
import { bullseyeCheckoutEngineFactory } from "@modules/training/exercises/bullseye-checkout.engine.module";
import { doublePatternEngineFactory } from "@modules/training/exercises/double-pattern.engine.module";
import { scoreThresholdEngineFactory } from "@modules/training/exercises/score-threshold.engine.module";
import { switchingEngineFactory } from "@modules/training/exercises/switching.engine.module";
import { switchingChainEngineFactory } from "@modules/training/exercises/switching-chain.engine.module";
import { targetScoringEngineFactory } from "@modules/training/exercises/target-scoring.engine.module";
import type {
  ExerciseRulesetVersionKey,
  SwitchingConfigData,
} from "@lib/types";
import type {
  DartExerciseEngine,
  DartExerciseEngineFactory,
} from "@modules/interfaces";
import type { DartExerciseKind, DartObservation } from "@modules/types";
import type { ReplayHeaderSchemaData } from "@routes/types";
import { replayHeader } from "./replay-games";
import { replayTurns } from "./replay-turns";

/**
 * A scripted non-game routine step, mirroring `replay-games.ts`'s scripted
 * games (D371 decision 8, phase 6b plan decision 11): a real dart exercise
 * engine plays a few darts, then its own `facts()` become the header and
 * turns the replay route would serve for it, so a test can fold the replay
 * and compare it against the engine that produced it.
 */

const STEP_STAGE_ID = "01900000-0000-7000-9000-000000000201";

/** The session header every scripted step case starts from: a non-game routine step (`gameTypeKey`/`rulesetVersionKey` null, decision 11). */
function stepHeader(
  overrides: Partial<ReplayHeaderSchemaData> = {},
): ReplayHeaderSchemaData {
  return replayHeader({
    gameTypeKey: null,
    rulesetVersionKey: null,
    contextKey: "ROUTINE",
    routineStepSequenceNumber: 1,
    exerciseTypeKey: "SWITCHING",
    exerciseRulesetVersionKey: "SWITCHING_V1",
    routineKey: "name-abc123",
    stepKey: "1-def456",
    participants: [
      {
        participantId: "solo",
        displayName: "Levi",
        participantTypeKey: "PLAYER",
      },
    ],
    stages: [
      {
        stageId: STEP_STAGE_ID,
        parentStageId: null,
        stageTypeKey: "EXERCISE_BLOCK",
        sequence: 1,
      },
    ],
    ...overrides,
  });
}

const SWITCHING_CONFIG: SwitchingConfigData = {
  targets: [20, 19],
  scoring: { single: 1, double: 2, treble: 3 },
};

/**
 * Records `observations` through `engine`, then returns its final state and
 * the header and turns the replay route would serve for the step:
 * `headerArgs` plus the turn and dart counts over `stepHeader`'s defaults.
 */
function playSteps<TState>(
  engine: DartExerciseEngine<TState>,
  observations: readonly DartObservation[],
  headerArgs: Partial<ReplayHeaderSchemaData>,
) {
  observations.forEach((observation) => engine.record(observation));
  const finalState = engine.state();
  const facts = engine.facts();

  const turns = replayTurns(facts.turns, () => STEP_STAGE_ID);

  const header = stepHeader({
    ...headerArgs,
    turnCount: turns.length,
    dartCount: observations.length,
  });

  return { header, turns, finalState };
}

/**
 * A scripted Switching session: 3 real darts recorded through the actual
 * engine (treble 20, single 19, a miss), so `finalState` is the engine's own
 * ground truth and `header`/`turns` are the wire shape the replay route
 * would have served for the same play.
 */
export function playSwitching() {
  const engine = switchingEngineFactory.create(SWITCHING_CONFIG);
  const observations = [
    {
      hitTargetNumber: 20,
      hitZoneKey: "TREBLE" as const,
      locationX: null,
      locationY: null,
    },
    {
      hitTargetNumber: 19,
      hitZoneKey: "SINGLE" as const,
      locationX: null,
      locationY: null,
    },
    {
      hitTargetNumber: null,
      hitZoneKey: "MISS" as const,
      locationX: null,
      locationY: null,
    },
  ];
  return playSteps(engine, observations, {
    configuration: SWITCHING_CONFIG,
  });
}

/** One dart, as `routine-summary-engines.module.test.ts` builds it -- board coordinates never matter to a dart exercise engine's own scoring. */
function dart(
  hitTargetNumber: number | null,
  hitZoneKey: DartObservation["hitZoneKey"],
): DartObservation {
  return { hitTargetNumber, hitZoneKey, locationX: null, locationY: null };
}

type AnyDartExerciseEngineFactory = DartExerciseEngineFactory<unknown, unknown>;

/**
 * Every `STEP_METRIC_SPECS` kind's own scripted run: the same
 * config/darts pairs `routine-summary-engines.module.test.ts` plays
 * through the real engine (a proven-correct fixture, reused here rather
 * than invented afresh), so a coupling test can drive all nine kinds
 * through the real engine without hand-picking new darts per kind.
 */
const EXERCISE_FIXTURES: Record<
  DartExerciseKind,
  {
    typeKey: string;
    rulesetKey: ExerciseRulesetVersionKey;
    factory: AnyDartExerciseEngineFactory;
    config: Record<string, unknown>;
    darts: DartObservation[];
  }
> = {
  "SWITCHING:STANDARD": {
    typeKey: "SWITCHING",
    rulesetKey: "SWITCHING_V1",
    factory: switchingEngineFactory,
    config: {
      targets: [20, 19, 18],
      scoring: { single: 1, double: 2, treble: 3 },
    },
    darts: [
      dart(20, "TREBLE"),
      dart(19, "SINGLE"),
      dart(5, "SINGLE"),
      dart(20, "DOUBLE"),
    ],
  },
  "SWITCHING:CHAIN": {
    typeKey: "SWITCHING",
    rulesetKey: "SWITCHING_CHAIN_V1",
    factory: switchingChainEngineFactory,
    config: { targets: [20, 19, 18] },
    darts: [
      dart(20, "TREBLE"),
      dart(19, "TREBLE"),
      dart(18, "TREBLE"),
      dart(5, "SINGLE"),
      dart(20, "TREBLE"),
    ],
  },
  DOUBLE_PATTERN: {
    typeKey: "DOUBLE_PATTERN",
    rulesetKey: "DOUBLE_PATTERN_V1",
    factory: doublePatternEngineFactory,
    config: {
      patterns: [
        [20, 10, 5],
        [16, 8, 4],
      ],
    },
    darts: [
      dart(20, "DOUBLE"),
      dart(10, "SINGLE"),
      dart(5, "DOUBLE"),
      dart(16, "DOUBLE"),
      dart(8, "SINGLE"),
      dart(4, "DOUBLE"),
    ],
  },
  TARGET_SCORING: {
    typeKey: "TARGET_SCORING",
    rulesetKey: "TARGET_SCORING_V1",
    factory: targetScoringEngineFactory,
    config: { targets: [20, 19, 18, 25] },
    darts: [
      dart(20, "TREBLE"),
      dart(20, "SINGLE"),
      dart(5, "SINGLE"),
      dart(19, "TREBLE"),
      dart(1, "SINGLE"),
    ],
  },
  SCORE_THRESHOLD: {
    typeKey: "SCORE_THRESHOLD",
    rulesetKey: "SCORE_THRESHOLD_V1",
    factory: scoreThresholdEngineFactory,
    config: { threshold: 65 },
    darts: [
      dart(20, "TREBLE"),
      dart(20, "TREBLE"),
      dart(20, "TREBLE"),
      dart(5, "SINGLE"),
      dart(5, "SINGLE"),
      dart(5, "SINGLE"),
      dart(10, "SINGLE"),
    ],
  },
  BULLSEYE_CHECKOUT: {
    typeKey: "BULLSEYE_CHECKOUT",
    rulesetKey: "BULLSEYE_CHECKOUT_V1",
    factory: bullseyeCheckoutEngineFactory,
    config: { startScore: 81 },
    darts: [
      dart(19, "SINGLE"),
      dart(12, "SINGLE"),
      dart(25, "INNER_BULL"),
      dart(20, "TREBLE"),
      dart(5, "SINGLE"),
      dart(25, "INNER_BULL"),
      dart(5, "SINGLE"),
    ],
  },
  BULL_UP: {
    typeKey: "BULL_UP",
    rulesetKey: "BULL_UP_V1",
    factory: bullUpEngineFactory,
    config: {},
    darts: [dart(25, "INNER_BULL"), dart(25, "OUTER_BULL"), dart(5, "SINGLE")],
  },
  CHECKOUT_SEQUENCE: {
    typeKey: "CHECKOUT_SEQUENCE",
    rulesetKey: "CHECKOUT_SEQUENCE_V1",
    factory: checkoutSequenceEngineFactory,
    config: { firstOutshot: 61, lastOutshot: 100, dartLimit: 6 },
    darts: [
      dart(15, "TREBLE"),
      dart(8, "DOUBLE"),
      dart(20, "SINGLE"),
      dart(null, "MISS"),
      dart(null, "MISS"),
      dart(20, "TREBLE"),
      dart(20, "SINGLE"),
    ],
  },
  RANDOM_CHECKOUT: {
    typeKey: "RANDOM_CHECKOUT",
    rulesetKey: "RANDOM_CHECKOUT_V1",
    factory: randomCheckoutEngineFactory,
    config: { minStart: 40, maxStart: 170, drawSeed: 774 },
    darts: [
      dart(20, "DOUBLE"),
      dart(null, "MISS"),
      dart(null, "MISS"),
      dart(null, "MISS"),
      dart(20, "SINGLE"),
    ],
  },
  HIT_COUNT: {
    typeKey: "HIT_COUNT",
    rulesetKey: "HIT_COUNT_V1",
    factory: hitCountEngineFactory,
    config: {
      targets: [{ kind: "TREBLE", number: 20 }, { kind: "BULL" }],
      dartsPerTarget: 3,
    },
    darts: [
      dart(20, "TREBLE"),
      dart(20, "SINGLE"),
      dart(null, "MISS"),
      dart(25, "INNER_BULL"),
    ],
  },
  SWITCHBLADE: {
    typeKey: "SWITCHBLADE",
    rulesetKey: "SWITCHBLADE_V1",
    factory: switchbladeEngineFactory,
    config: {},
    darts: [
      dart(20, "TREBLE"),
      dart(20, "SINGLE"),
      dart(null, "MISS"),
      dart(20, "TREBLE"),
    ],
  },
  DOUBLES_LOCK: {
    typeKey: "DOUBLES_LOCK",
    rulesetKey: "DOUBLES_LOCK_V1",
    factory: doublesLockEngineFactory,
    config: {},
    darts: [
      dart(20, "DOUBLE"),
      dart(20, "DOUBLE"),
      dart(null, "MISS"),
      dart(19, "DOUBLE"),
    ],
  },
  HALVE_IT: {
    typeKey: "HALVE_IT",
    rulesetKey: "HALVE_IT_V1",
    factory: halveItEngineFactory,
    config: {},
    darts: [
      dart(20, "TREBLE"),
      dart(20, "SINGLE"),
      dart(null, "MISS"),
      dart(null, "MISS"),
      dart(null, "MISS"),
      dart(null, "MISS"),
    ],
  },
  DOUBLES_SNAKES_LADDERS: {
    typeKey: "DOUBLES_SNAKES_LADDERS",
    rulesetKey: "DOUBLES_SNAKES_LADDERS_V1",
    factory: snakesLaddersEngineFactory,
    config: {},
    darts: [
      dart(1, "DOUBLE"),
      dart(1, "DOUBLE"),
      dart(1, "DOUBLE"),
      dart(2, "DOUBLE"),
      dart(2, "DOUBLE"),
      dart(2, "DOUBLE"),
      dart(null, "MISS"),
      dart(null, "MISS"),
      dart(null, "MISS"),
    ],
  },
  VISIT_PATH: {
    typeKey: "VISIT_PATH",
    rulesetKey: "VISIT_PATH_V1",
    factory: visitPathEngineFactory,
    config: {},
    darts: [
      dart(20, "TREBLE"),
      dart(20, "TREBLE"),
      dart(25, "INNER_BULL"),
      dart(20, "TREBLE"),
      dart(null, "MISS"),
      dart(25, "INNER_BULL"),
    ],
  },
  DOUBLES_COUNTDOWN: {
    typeKey: "DOUBLES_COUNTDOWN",
    rulesetKey: "DOUBLES_COUNTDOWN_V1",
    factory: doublesCountdownEngineFactory,
    config: {},
    darts: [
      dart(1, "DOUBLE"),
      dart(1, "DOUBLE"),
      dart(null, "MISS"),
      dart(2, "DOUBLE"),
      dart(null, "MISS"),
      dart(null, "MISS"),
    ],
  },
  MARKS_TO_CLOSE: {
    typeKey: "MARKS_TO_CLOSE",
    rulesetKey: "MARKS_TO_CLOSE_V1",
    factory: marksToCloseEngineFactory,
    config: {},
    darts: [
      dart(20, "SINGLE"),
      dart(20, "TREBLE"),
      dart(null, "MISS"),
      dart(19, "SINGLE"),
      dart(null, "MISS"),
      dart(null, "MISS"),
    ],
  },
  BULL_RUN: {
    typeKey: "BULL_RUN",
    rulesetKey: "BULL_RUN_V1",
    factory: bullRunEngineFactory,
    config: {},
    darts: [
      dart(25, "OUTER_BULL"),
      dart(25, "INNER_BULL"),
      dart(null, "MISS"),
      dart(25, "INNER_BULL"),
    ],
  },
  CHECKOUT_PYRAMID: {
    typeKey: "CHECKOUT_PYRAMID",
    rulesetKey: "CHECKOUT_PYRAMID_V1",
    factory: checkoutPyramidEngineFactory,
    config: {},
    darts: [
      dart(20, "SINGLE"),
      dart(20, "DOUBLE"),
      dart(20, "TREBLE"),
      dart(20, "SINGLE"),
      dart(20, "SINGLE"),
    ],
  },
  SETUP_FINISH: {
    typeKey: "SETUP_FINISH",
    rulesetKey: "SETUP_FINISH_V1",
    factory: setupFinishEngineFactory,
    config: {},
    darts: [
      dart(20, "TREBLE"),
      dart(20, "SINGLE"),
      dart(1, "DOUBLE"),
      dart(20, "SINGLE"),
      dart(20, "SINGLE"),
    ],
  },
  HALVING_DOUBLES: {
    typeKey: "HALVING_DOUBLES",
    rulesetKey: "HALVING_DOUBLES_V1",
    factory: halvingDoublesEngineFactory,
    config: {},
    darts: [dart(20, "SINGLE"), dart(10, "DOUBLE"), dart(18, "DOUBLE")],
  },
  JDC_CHALLENGE: {
    typeKey: "JDC_CHALLENGE",
    rulesetKey: "JDC_CHALLENGE_V1",
    factory: jdcChallengeEngineFactory,
    config: {},
    darts: [dart(10, "TREBLE"), dart(10, "SINGLE"), dart(null, "MISS")],
  },
  CLOSE_SEQUENCE: {
    typeKey: "CLOSE_SEQUENCE",
    rulesetKey: "CLOSE_SEQUENCE_V1",
    factory: closeSequenceEngineFactory,
    config: {},
    darts: [dart(20, "TREBLE"), dart(20, "SINGLE"), dart(20, "TREBLE")],
  },
  EXACT_TOTAL: {
    typeKey: "EXACT_TOTAL",
    rulesetKey: "EXACT_TOTAL_V1",
    factory: exactTotalEngineFactory,
    config: {},
    darts: [dart(20, "TREBLE"), dart(20, "DOUBLE"), dart(20, "SINGLE")],
  },
  CRICKET_NUMBERS: {
    typeKey: "CRICKET_NUMBERS",
    rulesetKey: "CRICKET_NUMBERS_V1",
    factory: cricketNumbersEngineFactory,
    config: {},
    darts: [dart(20, "TREBLE"), dart(19, "SINGLE"), dart(null, "MISS")],
  },
  DOUBLE_DOWN: {
    typeKey: "DOUBLE_DOWN",
    rulesetKey: "DOUBLE_DOWN_V1",
    factory: doubleDownEngineFactory,
    config: { drawSeed: 1 },
    darts: [dart(1, "SINGLE"), dart(null, "MISS"), dart(null, "MISS")],
  },
  RANDOM_TARGETS: {
    typeKey: "RANDOM_TARGETS",
    rulesetKey: "RANDOM_TARGETS_V1",
    factory: randomTargetsEngineFactory,
    config: { drawSeed: 1 },
    darts: [dart(1, "SINGLE"), dart(null, "MISS"), dart(null, "MISS")],
  },
  CHECKOUT_TIERS: {
    typeKey: "CHECKOUT_TIERS",
    rulesetKey: "CHECKOUT_TIERS_V1",
    factory: checkoutTiersEngineFactory,
    config: {},
    darts: [
      dart(20, "TREBLE"),
      dart(1, "SINGLE"),
      dart(20, "DOUBLE"),
      dart(20, "SINGLE"),
    ],
  },
};

/**
 * `kind`'s own scripted run, played through its real engine and converted
 * to the wire shape the replay route would have served for it (mirrors
 * `playSwitching`, generalized over all nine `STEP_METRIC_SPECS` kinds).
 */
export function playExerciseKind(kind: DartExerciseKind) {
  const fixture = EXERCISE_FIXTURES[kind];
  const engine = fixture.factory.create(fixture.config);
  return playSteps(engine, fixture.darts, {
    exerciseTypeKey: fixture.typeKey,
    exerciseRulesetVersionKey: fixture.rulesetKey,
    configuration: fixture.config,
  });
}
