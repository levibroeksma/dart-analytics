import { z } from "zod";

/**
 * Exercise ruleset versions, kept deliberately separate from the game
 * `RulesetVersionKey` union. `scripts/check-game-wiring.sh` requires every
 * key in `services/rulesets/registry.ts` to declare a capture/input mode
 * pair and game pages; an exercise ruleset has neither
 * (09-Training/01-Routines.md §24).
 */
export type ExerciseRulesetVersionKey =
  | "WARM_UP_V1"
  | "SWITCHING_V1"
  | "DOUBLE_PATTERN_V1"
  | "TARGET_SCORING_V1"
  | "SWITCHING_CHAIN_V1"
  | "SCORE_THRESHOLD_V1"
  | "BULLSEYE_CHECKOUT_V1"
  | "BULL_UP_V1"
  | "CHECKOUT_SEQUENCE_V1"
  | "RANDOM_CHECKOUT_V1"
  | "HIT_COUNT_V1"
  | "SWITCHBLADE_V1"
  | "DOUBLES_LOCK_V1"
  | "HALVE_IT_V1"
  | "DOUBLES_SNAKES_LADDERS_V1"
  | "VISIT_PATH_V1"
  | "DOUBLES_COUNTDOWN_V1"
  | "MARKS_TO_CLOSE_V1"
  | "BULL_RUN_V1"
  | "CHECKOUT_PYRAMID_V1"
  | "SETUP_FINISH_V1"
  | "HALVING_DOUBLES_V1"
  | "CHECKOUT_TIERS_V1"
  | "JDC_CHALLENGE_V1"
  | "CLOSE_SEQUENCE_V1"
  | "EXACT_TOTAL_V1"
  | "CRICKET_NUMBERS_V1"
  | "DOUBLE_DOWN_V1"
  | "RANDOM_TARGETS_V1";

/**
 * One timed section of a warm-up. `targets` are board numbers the player
 * aims at during the section; 25 is the bull. Nothing is recorded against
 * them — the warm-up takes no dart input (§16). `weight` is proportional,
 * not absolute: the engine resolves each phase's actual duration from the
 * routine step's own total duration at construction time
 * (`WarmUpEngine.deriveState()`), which is what lets the same template serve
 * routines of different lengths (design spec 2026-09-11 §5.1).
 */
export const WarmUpPhaseConfig = z
  .object({
    name: z.string().min(1).max(40),
    targets: z.array(z.number().int().min(1).max(25)).min(1).max(6),
    weight: z.number().positive().max(100),
  })
  .strict();

/**
 * Warm-Up v1: an ordered, non-empty list of timed phases and nothing else.
 * The upper phase bound is a sanity ceiling, not a product rule; the §7
 * sixty-minute routine cap is enforced by `routine-duration.module.ts`
 * across all steps. This is the *template* shape — what is validated at
 * rest in `exercise_templates.default_configuration` and by
 * `warmUpValidator`. `WarmUpEngineInputSchema` below is the engine's own
 * construction-time input, which additionally needs the step's actual
 * duration.
 */
export const WarmUpV1Config = z
  .object({
    phases: z.array(WarmUpPhaseConfig).min(1).max(12),
  })
  .strict();

export type WarmUpConfigData = z.infer<typeof WarmUpV1Config>;

/**
 * What `warmUpEngineFactory.create()` actually takes: the template's phases
 * plus the routine step's own total duration, in seconds — structural data
 * that lives in `routine_steps.duration_type_id`/`duration_value`, never in
 * the template's own JSONB (migration 0028's own comment). Not part of
 * `EXERCISE_RULESET_CONFIGS`: that registry validates what is stored or
 * submitted as template configuration, and `stepDurationSeconds` is neither.
 */
export const WarmUpEngineInputSchema = z
  .object({
    phases: z.array(WarmUpPhaseConfig).min(1).max(12),
    stepDurationSeconds: z.number().int().min(1).max(3600),
  })
  .strict();

export type WarmUpEngineInput = z.infer<typeof WarmUpEngineInputSchema>;

/**
 * Per-zone points for one Switching target: a dart that lands on the
 * intended target number scores by which ring it hit; a dart landing
 * anywhere else scores 0 ("outside", 09-Training/01-Routines.md §14/§17) —
 * there is deliberately no `outside` key, since it is not a configurable
 * value.
 */
export const SwitchingScoringConfig = z
  .object({
    single: z.number().int().min(0).max(100),
    double: z.number().int().min(0).max(100),
    treble: z.number().int().min(0).max(100),
  })
  .strict();

/**
 * Switching v1: a fixed, ordered list of board-number targets, cycled dart
 * by dart for the step's full duration — one visit is one full pass through
 * `targets` (design spec 2026-09-11 §5.2). Targets stop at 20: the bull is
 * not a Switching target, because every dart is aimed at its target's
 * treble (`INTENDED_ZONE_KEY`, 09-Training/01-Routines.md §17) and the bull has
 * none (D297). Warm-Up's own targets still admit 25 — it aims at no ring.
 */
export const SwitchingV1Config = z
  .object({
    targets: z.array(z.number().int().min(1).max(20)).min(1).max(20),
    scoring: SwitchingScoringConfig,
  })
  .strict();

export type SwitchingConfigData = z.infer<typeof SwitchingV1Config>;

/**
 * Double Pattern v1: a fixed, ordered list of double-number patterns
 * (`D20`, not `20`), cycled pattern by pattern for the step's full duration.
 * One visit is one pattern; each pattern's own length is how many darts
 * that visit throws. Every hit double scores 1 point, nothing else scores
 * (design spec 2026-09-11 §5.3) — there is no configurable scoring, unlike
 * Switching.
 */
export const DoublePatternV1Config = z
  .object({
    patterns: z
      .array(z.array(z.number().int().min(1).max(20)).min(1).max(3))
      .min(1)
      .max(12),
  })
  .strict();

export type DoublePatternConfigData = z.infer<typeof DoublePatternV1Config>;

/** The bull's board number — the only legal target above 20. */
const BULL_TARGET_NUMBER = 25;

/**
 * Target Scoring v1: an ordered list of distinct board targets — any of
 * 1–20 and the bull (25) — worked one at a time, chain by chain, for the
 * step's full duration (`docs/game-rules/training/exercises/target-scoring.md`).
 * Scoring is locked by the rules (single 1, treble 3, outer bull 1,
 * bullseye 3, double a miss), so it lives in the engine, not here.
 */
const BoardTarget = z
  .number()
  .int()
  .min(1)
  .max(BULL_TARGET_NUMBER)
  .refine((n) => n <= 20 || n === BULL_TARGET_NUMBER, {
    message: "must be 1–20 or 25",
  });

function distinctTargets(targets: number[]): boolean {
  return new Set(targets).size === targets.length;
}

export const TargetScoringV1Config = z
  .object({
    targets: z
      .array(BoardTarget)
      .min(1)
      .max(21)
      .refine(distinctTargets, { message: "targets must not repeat" }),
  })
  .strict();

export type TargetScoringConfigData = z.infer<typeof TargetScoringV1Config>;

/**
 * Switching v1 Chain: exactly three distinct board targets — any of 1–20
 * and the bull (25) — hit in order and over again; a hit advances, a miss
 * restarts at the first. The second ruleset version of the `SWITCHING`
 * exercise type, so the mode travels on the ruleset version key and never
 * on the stored configuration, which keeps Standard's own step fingerprint
 * untouched. Scoring is Target Scoring's locked table, so it lives in the
 * engine.
 */
export const SwitchingChainV1Config = z
  .object({
    targets: z
      .array(BoardTarget)
      .length(3)
      .refine(distinctTargets, { message: "targets must not repeat" }),
  })
  .strict();

export type SwitchingChainConfigData = z.infer<typeof SwitchingChainV1Config>;

/**
 * Score Threshold v1 ("65 or More"): a visit beats when its board total
 * reaches the threshold
 * (`docs/game-rules/training/exercises/score-threshold.md`). V1 accepts 65
 * only; the threshold still lives here so a later ruleset widens the
 * number without a new exercise type.
 */
export const ScoreThresholdV1Config = z
  .object({
    threshold: z.literal(65),
  })
  .strict();

export type ScoreThresholdConfigData = z.infer<typeof ScoreThresholdV1Config>;

/**
 * Bullseye Checkout v1 ("Bullseye Checkouts"): every visit starts at
 * `startScore`; a checkout is a setup of `startScore − 50` on darts 1–2 and
 * the inner bull on dart 3
 * (`docs/game-rules/training/exercises/bullseye-checkout.md`). V1 accepts
 * 81 only; the start score still lives here so a later ruleset widens the
 * number without a new exercise type.
 */
export const BullseyeCheckoutV1Config = z
  .object({
    startScore: z.literal(81),
  })
  .strict();

export type BullseyeCheckoutConfigData = z.infer<
  typeof BullseyeCheckoutV1Config
>;

/** The config of every ruleset that has nothing to configure: the empty strict object. */
export const EmptyV1Config = z.object({}).strict();

export type EmptyConfigData = z.infer<typeof EmptyV1Config>;

/**
 * Bull Up v1 ("Bull Up Practice"): one dart per throw, always at the bull
 * (`docs/game-rules/training/exercises/bull-up-practice.md`). Nothing is
 * configurable — duration is the routine step's — so the config is the
 * empty object.
 */
export const BullUpV1Config = EmptyV1Config;

export type BullUpConfigData = z.infer<typeof BullUpV1Config>;

/** Whether a run finishes on the bullseye; left out it does, and `false` is the only other value. */
const bullFinish = z.literal(false).optional();

/**
 * Checkout Sequence v1 ("Catch 40"): check out each outshot from
 * `firstOutshot` to `lastOutshot` within `dartLimit` darts
 * (`docs/game-rules/training/exercises/catch-40.md`). V1 accepts the Catch
 * 40 range and its last twenty-one outshots, from 80; the range lives here so
 * Catch 20/70 widen it later without a new exercise type.
 */
export const CheckoutSequenceV1Config = z
  .object({
    firstOutshot: z.literal([61, 80]),
    lastOutshot: z.literal(100),
    dartLimit: z.literal(6),
    bullFinish,
  })
  .strict();

export type CheckoutSequenceConfigData = z.infer<
  typeof CheckoutSequenceV1Config
>;

/** The per-run seed the server mints for an exercise that draws its scores (D424). */
const DrawSeed = z.number().int().min(0).max(0xffffffff);

/**
 * Random Checkout v1: one-visit checkout attempts from a start score drawn
 * out of `minStart`..`maxStart`
 * (`docs/game-rules/training/exercises/random-checkout.md`). `drawSeed` is
 * minted by the server per run and keys every draw (D424); V1 accepts the
 * 40-170 range only.
 */
export const RandomCheckoutV1Config = z
  .object({
    minStart: z.literal(40),
    maxStart: z.literal(170),
    drawSeed: DrawSeed,
  })
  .strict();

export type RandomCheckoutConfigData = z.infer<typeof RandomCheckoutV1Config>;

/**
 * Double Down v1: outshots from 41 to 80, drawn from `drawSeed`
 * (`docs/game-rules/training/exercises/double-down.md`). The range is fixed.
 */
export const DoubleDownV1Config = z.object({ drawSeed: DrawSeed }).strict();

export type DoubleDownConfigData = z.infer<typeof DoubleDownV1Config>;

const BoardNumber = z.number().int().min(1).max(20);

/**
 * Random Targets v1: three beds per visit, drawn from `drawSeed`
 * (`docs/game-rules/training/exercises/random-targets.md`). `lowestTreble`
 * leaves the trebles below it out; without it the full board is drawn from.
 */
export const RandomTargetsV1Config = z
  .object({ drawSeed: DrawSeed, lowestTreble: BoardNumber.optional() })
  .strict();

export type RandomTargetsConfigData = z.infer<typeof RandomTargetsV1Config>;

const HitCountTarget = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("TREBLE"), number: BoardNumber }).strict(),
  z.object({ kind: z.literal("DOUBLE"), number: BoardNumber }).strict(),
  z.object({ kind: z.literal("BULL") }).strict(),
]);

/**
 * Hit Count v1: a list of targets, each a treble, a double or the
 * bullseye, and how many darts each gets — a multiple of three, so the aim
 * moves only between visits (`docs/game-rules/training/exercises/hit-count.md`).
 */
export const HitCountV1Config = z
  .object({
    targets: z.array(HitCountTarget).min(1).max(21),
    dartsPerTarget: z.number().int().min(3).max(99).multipleOf(3),
  })
  .strict();

export type HitCountConfigData = z.infer<typeof HitCountV1Config>;
export type HitCountTarget = HitCountConfigData["targets"][number];

/**
 * SwitchBlade v1: five rounds on a fixed path — T20, T20, then T20, T19,
 * T18, T17 or the bullseye — scored at board value on each dart's own
 * number (`docs/game-rules/training/exercises/switchblade.md`). The path is
 * locked and duration is the routine step's, so the config is the empty
 * object.
 */
export const SwitchbladeV1Config = EmptyV1Config;

export type SwitchbladeConfigData = z.infer<typeof SwitchbladeV1Config>;

/**
 * Doubles Lock: the ladder's doubles and their order; two or three hits
 * lock the double for a 50 or 100 bonus, a blank visit retreats to the last
 * lock (`docs/game-rules/training/exercises/doubles-lock.md`). Both keys
 * are optional and the empty object is the D20 to D1 ladder; threshold and
 * bonus are locked and duration is the routine step's.
 */
export const DoublesLockV1Config = z
  .object({
    order: z.enum(["DESCENDING", "ASCENDING"]).optional(),
    doubles: z.enum(["ALL", "EVEN"]).optional(),
  })
  .strict();

export type DoublesLockConfigData = z.infer<typeof DoublesLockV1Config>;

/**
 * Halve-It v1: 20, 16, any double, 17, 18, any treble, 19, 20, bull; a
 * blank visit halves the total, rounding up
 * (`docs/game-rules/training/exercises/halve-it.md`). List and start total
 * are locked and duration is the routine step's.
 */
export const HalveItV1Config = EmptyV1Config;

export type HalveItConfigData = z.infer<typeof HalveItV1Config>;

/**
 * Doubles Snakes & Ladders v1: D1 to D20 then the bullseye, moved by the
 * visit's hits, finished by three bullseyes in one visit
 * (`docs/game-rules/training/exercises/doubles-snakes-and-ladders.md`).
 * Levels, moves and finish are locked; duration is the routine step's.
 */
export const SnakesLaddersV1Config = EmptyV1Config;

export type SnakesLaddersConfigData = z.infer<typeof SnakesLaddersV1Config>;

/**
 * Visit Path v1 ("170 Practice"): nothing to configure; the path is fixed at
 * T20, T20, bullseye (`docs/game-rules/training/exercises/170-practice.md`).
 */
export const VisitPathV1Config = EmptyV1Config;

export type VisitPathConfigData = z.infer<typeof VisitPathV1Config>;

/**
 * Doubles Countdown v1 ("420"): nothing to configure; the start (420) and
 * the path (D1 to D20, then the bullseye) are fixed
 * (`docs/game-rules/training/exercises/420.md`).
 */
export const DoublesCountdownV1Config = EmptyV1Config;

export type DoublesCountdownConfigData = z.infer<
  typeof DoublesCountdownV1Config
>;

/**
 * Marks to Close v1 ("A1 Routine"): nothing to configure; the targets (20
 * down to 13, then the bull), five marks to close and the two-hit threshold
 * are fixed (`docs/game-rules/training/exercises/a1-routine.md`).
 */
export const MarksToCloseV1Config = EmptyV1Config;

export type MarksToCloseConfigData = z.infer<typeof MarksToCloseV1Config>;

/**
 * Bull Run v1 ("Bullseye 500"): nothing to configure; the bull and the
 * 500 goal are fixed (`docs/game-rules/training/exercises/bullseye-500.md`).
 */
export const BullRunV1Config = EmptyV1Config;

export type BullRunConfigData = z.infer<typeof BullRunV1Config>;

/**
 * Checkout Pyramid v1 ("Finishing Pyramid"): nothing to configure; the
 * levels, 60 to 170 in tens, are fixed
 * (`docs/game-rules/training/exercises/finishing-pyramid.md`).
 */
export const CheckoutPyramidV1Config = EmptyV1Config;

/**
 * Setup Finish v1 ("Frustration"): D1 to D20, then the bullseye unless
 * `bullFinish` is false; the 80-point setup is fixed
 * (`docs/game-rules/training/exercises/frustration.md`).
 */
export const SetupFinishV1Config = z.object({ bullFinish }).strict();

export type SetupFinishConfigData = z.infer<typeof SetupFinishV1Config>;

export const EXERCISE_RULESET_CONFIGS: Record<
  ExerciseRulesetVersionKey,
  z.ZodType
> = {
  WARM_UP_V1: WarmUpV1Config,
  SWITCHING_V1: SwitchingV1Config,
  DOUBLE_PATTERN_V1: DoublePatternV1Config,
  TARGET_SCORING_V1: TargetScoringV1Config,
  SWITCHING_CHAIN_V1: SwitchingChainV1Config,
  SCORE_THRESHOLD_V1: ScoreThresholdV1Config,
  BULLSEYE_CHECKOUT_V1: BullseyeCheckoutV1Config,
  BULL_UP_V1: BullUpV1Config,
  CHECKOUT_SEQUENCE_V1: CheckoutSequenceV1Config,
  RANDOM_CHECKOUT_V1: RandomCheckoutV1Config,
  HIT_COUNT_V1: HitCountV1Config,
  SWITCHBLADE_V1: SwitchbladeV1Config,
  DOUBLES_LOCK_V1: DoublesLockV1Config,
  HALVE_IT_V1: HalveItV1Config,
  DOUBLES_SNAKES_LADDERS_V1: SnakesLaddersV1Config,
  VISIT_PATH_V1: VisitPathV1Config,
  DOUBLES_COUNTDOWN_V1: DoublesCountdownV1Config,
  MARKS_TO_CLOSE_V1: MarksToCloseV1Config,
  BULL_RUN_V1: BullRunV1Config,
  CHECKOUT_PYRAMID_V1: CheckoutPyramidV1Config,
  SETUP_FINISH_V1: SetupFinishV1Config,
  HALVING_DOUBLES_V1: EmptyV1Config,
  CHECKOUT_TIERS_V1: EmptyV1Config,
  JDC_CHALLENGE_V1: EmptyV1Config,
  CLOSE_SEQUENCE_V1: EmptyV1Config,
  EXACT_TOTAL_V1: EmptyV1Config,
  CRICKET_NUMBERS_V1: EmptyV1Config,
  DOUBLE_DOWN_V1: DoubleDownV1Config,
  RANDOM_TARGETS_V1: RandomTargetsV1Config,
};
