import { z } from "zod";
import { RALLY_COURSE_BOUNDS } from "../around-the-clock-course";
import { timedRunMinuteBounds } from "../timed-run-duration";
import { SPEED_MINUTES_MAX, SPEED_MINUTES_MIN } from "../five-oh-one-speed";
import {
  FIVE_OH_ONE_STARTING_SCORE_MAX,
  FIVE_OH_ONE_STARTING_SCORE_MIN,
  FIVE_OH_ONE_UNWINNABLE_START,
  isWinnableStart,
} from "../five-oh-one-starting-score";

/**
 * Every ruleset schema is `.strict()`: an unrecognized key fails the parse
 * instead of being silently stripped, so a seeded preset that drifts from its
 * schema surfaces as a rejected session rather than quietly losing data.
 */
/**
 * `duration_value` is bounded by `duration_type`: a ROUNDS session tops out
 * at 100 rounds, a MINUTES session at 30 minutes (floor 3). The bound is
 * conditional so it cannot be expressed with `.min()`/`.max()` on the field
 * alone — it needs a whole-object refinement that reads `duration_type`
 * alongside `duration_value`.
 */
function durationValueRefinement(
  val: { duration_type: "ROUNDS" | "MINUTES"; duration_value: number },
  ctx: z.RefinementCtx,
): void {
  const [min, max] = val.duration_type === "ROUNDS" ? [1, 100] : [3, 30];
  if (val.duration_value < min || val.duration_value > max) {
    ctx.addIssue({
      code: "custom",
      path: ["duration_value"],
      message: `duration_value must be between ${min} and ${max} for ${val.duration_type}`,
    });
  }
}

const maxDartsPerTurnField = z.number().int().min(1).max(3);

const maxVisitScoreField = z.number().int().default(180);

const scoreTrainingFields = z
  .object({
    duration_type: z.enum(["ROUNDS", "MINUTES"]),
    duration_value: z.number().int().min(1),
    max_darts_per_turn: maxDartsPerTurnField,
    max_visit_score: maxVisitScoreField,
  })
  .strict();

export const ScoreTrainingConfig = scoreTrainingFields.superRefine(
  durationValueRefinement,
);

/** Score Training V2's scoring variants, in setup order; one per session. */
export const SCORE_TRAINING_VARIANTS = [
  "STANDARD",
  "BIG_BULL",
  "MULTIPLE_COUNT_UP",
  "EAGLES_EYE",
  "STREAK",
  "UP_DOWN",
] as const;

/** The variants that can run on the clock; the rest are defined by a visit count. */
export const TIMED_SCORE_TRAINING_VARIANTS: readonly string[] = [
  "STANDARD",
  "BIG_BULL",
  "MULTIPLE_COUNT_UP",
];

/** The visits of every Streak session. */
export const SCORE_TRAINING_STREAK_VISITS = 20;

/** The highest `target_score`: 100 visits at Multiple Count-Up's 360. */
export const SCORE_TRAINING_TARGET_MAX = 36000;

/** What a variant asks of the session length and target. */
function refineScoreTrainingVariant(
  val: {
    duration_type: "ROUNDS" | "MINUTES";
    duration_value: number;
    variant: (typeof SCORE_TRAINING_VARIANTS)[number];
    target_score: number | null;
  },
  ctx: z.RefinementCtx,
): void {
  const refuse = (path: string, message: string) =>
    ctx.addIssue({ code: "custom", path: [path], message });
  if (
    val.duration_type === "MINUTES" &&
    !TIMED_SCORE_TRAINING_VARIANTS.includes(val.variant)
  )
    refuse("duration_type", `${val.variant} is played in ROUNDS only`);
  if (
    val.variant === "STREAK" &&
    val.duration_value !== SCORE_TRAINING_STREAK_VISITS
  )
    refuse(
      "duration_value",
      `duration_value must be ${SCORE_TRAINING_STREAK_VISITS} for STREAK`,
    );
  if (val.variant === "UP_DOWN" && val.duration_value % 2 !== 0)
    refuse("duration_value", "duration_value must be even for UP_DOWN");
  if (val.variant === "UP_DOWN" && val.target_score !== null)
    refuse("target_score", "target_score must be null for UP_DOWN");
}

/**
 * Score Training V2: V1's fields plus a scoring `variant` and a
 * `target_score` (null for none). Both are required, so a snapshot always
 * states its rules.
 */
export const ScoreTrainingV2Config = scoreTrainingFields
  .extend({
    variant: z.enum(SCORE_TRAINING_VARIANTS),
    target_score: z
      .number()
      .int()
      .min(1)
      .max(SCORE_TRAINING_TARGET_MAX)
      .nullable(),
  })
  .superRefine(durationValueRefinement)
  .superRefine(refineScoreTrainingVariant);

export const Bobs27Config = z
  .object({
    start_score: z.number().int().default(27),
    bull_hit_value: z.number().int().default(50),
    miss_penalty_multiplier: z.number().int().default(1),
  })
  .strict();

/**
 * Bob's 27 V2: Easy. The V1 fields plus the mode, so a seat is never
 * eliminated and the score may go negative.
 */
export const Bobs27V2Config = Bobs27Config.extend({
  mode: z.literal("EASY"),
});

/**
 * Bob's 27 V3: V2's Easy run against a clock. The run ends after the bull
 * visit or when the minutes run out, whichever comes first.
 */
export const Bobs27V3Config = Bobs27V2Config.extend({
  duration_type: z.literal("MINUTES"),
  duration_value: z
    .number()
    .int()
    .min(timedRunMinuteBounds().min)
    .max(timedRunMinuteBounds().max),
});

/**
 * `target_order` is the concrete, already-resolved 21-target sequence a
 * Singles/Doubles Training session actually plays — a permutation of the 20
 * numbered targets (1..20) and BULL (25, the same sentinel
 * `board-progression.module.ts` uses for the bull target). `order_mode`
 * only describes how it was produced (ascending, descending, or shuffled);
 * the array is what the engine reads. Resolved once client-side at session
 * creation (`lib/game/target-order.ts`) and copied into the immutable
 * config snapshot, so undo/resume can never reshuffle mid-session.
 *
 * The `.superRefine(targetOrderRefinement)` validating it is called on each
 * exported config schema, not on a shared sub-schema — mechanically
 * required, not a style choice: `scripts/check-refinement-coverage.sh`
 * attributes a `.superRefine(`/`.refine(` call to the nearest preceding
 * `export const NAME =`, so a refinement living on a non-exported helper
 * const would be silently misattributed to whatever export happens to
 * precede it in the file.
 */
const TARGET_ORDER_VALUES = new Set<number>([
  ...Array.from({ length: 20 }, (_, i) => i + 1),
  25,
]);

/** The same targets without BULL: 1..20. */
const NUMBER_TARGET_VALUES = new Set(
  [...TARGET_ORDER_VALUES].filter((target) => target !== 25),
);

/** Whether `value` holds every member of `targets` exactly once, in any order. */
function isPermutationOf(value: number[], targets: Set<number>): boolean {
  return (
    value.length === targets.size &&
    new Set(value).size === targets.size &&
    value.every((n) => targets.has(n))
  );
}

function targetOrderRefinement(
  val: { target_order: number[] },
  ctx: z.RefinementCtx,
): void {
  if (!isPermutationOf(val.target_order, TARGET_ORDER_VALUES)) {
    ctx.addIssue({
      code: "custom",
      path: ["target_order"],
      message:
        "target_order must contain each of 1..20 and 25 (BULL) exactly once",
    });
  }
}

/** The point ladder every Singles Training version carries, in schema order. */
const singlesPointsFields = {
  points_single: z.number().int().default(1),
  points_double: z.number().int().default(2),
  points_treble: z.number().int().default(3),
};

export const SinglesConfig = z
  .object({
    order_mode: z.enum(["LOW_TO_HIGH", "HIGH_TO_LOW", "RANDOM"]),
    target_order: z.array(z.number().int()).length(21),
    difficulty: z.enum(["EASY"]),
    ...singlesPointsFields,
  })
  .strict()
  .superRefine(targetOrderRefinement);

/** The leading fields Singles Training V2 and V3 share, in schema order. */
const singlesV2CommonFields = {
  order_mode: z.enum(["LOW_TO_HIGH", "HIGH_TO_LOW", "RANDOM"]),
  target_order: z.array(z.number().int()).length(21),
  difficulty: z.enum(["EASY", "HARD", "EXTREME"]),
};

/**
 * Singles Training V2 adds two mandatory-hit difficulties over V1: `HARD`
 * (at least 1 of a visit's 3 darts must land on the current section) and
 * `EXTREME` (at least 2), on top of the unchanged `EASY` (no bust
 * condition). Failing the requirement ends the match immediately by
 * elimination (Bob's 27 pattern) — see
 * `modules/game/singles-training.engine.module.ts`. A new ruleset version
 * rather than an edit to `SinglesConfig`: V1 is already live against real
 * session data, exactly the same reasoning `ShanghaiV2Config`/
 * `OneTwentyOneV2Config` document for their own difficulty/duration
 * additions. Every other field is carried unchanged from V1, and
 * `target_order`'s own `superRefine` must be re-declared per
 * `check-refinement-coverage.sh`'s "nearest preceding export" attribution
 * rule.
 */
export const SinglesV2Config = z
  .object({
    ...singlesV2CommonFields,
    ...singlesPointsFields,
  })
  .strict()
  .superRefine(targetOrderRefinement);

/**
 * Singles Training V3 adds an Accuracy scoring mode over V2: `scoring_mode`
 * "STANDARD" (identical point ladder to V1/V2) or "ACCURACY" (1 point for
 * the outer/large single on a NUMBER target, or either bull ring; 0 for
 * everything else — miss, double, treble, inner single, wrong target). A
 * new ruleset version rather than an edit to `SinglesV2Config`: V2 is
 * already live against real session data, same reasoning D243/D245/D247
 * document for their own rule-shape additions. Every other field is carried
 * unchanged from V2 (`singlesV2CommonFields`), and `target_order`'s own
 * `superRefine` must be re-declared per `check-refinement-coverage.sh`'s
 * "nearest preceding export" attribution rule.
 */
export const SinglesV3Config = z
  .object({
    ...singlesV2CommonFields,
    scoring_mode: z.enum(["STANDARD", "ACCURACY"]),
    ...singlesPointsFields,
  })
  .strict()
  .superRefine(targetOrderRefinement);

/**
 * `target_order` must hold the targets `target_set` names, and `ONE_EIGHTY`
 * has no value for a bull, so it needs `NUMBERS_ONLY`.
 */
function singlesV4Refinement(
  val: { target_set: string; target_order: number[]; scoring_mode: string },
  ctx: z.RefinementCtx,
): void {
  if (val.target_set === "NUMBERS_AND_BULL") {
    targetOrderRefinement(val, ctx);
    if (val.scoring_mode === "ONE_EIGHTY") {
      ctx.addIssue({
        code: "custom",
        path: ["scoring_mode"],
        message: "scoring_mode ONE_EIGHTY requires target_set NUMBERS_ONLY",
      });
    }
    return;
  }
  if (!isPermutationOf(val.target_order, NUMBER_TARGET_VALUES)) {
    ctx.addIssue({
      code: "custom",
      path: ["target_order"],
      message:
        "target_order must contain each of 1..20 exactly once when target_set is NUMBERS_ONLY",
    });
  }
}

/** The fields Singles Training V4 and V5 share, in schema order. */
const singlesV4Fields = {
  order_mode: singlesV2CommonFields.order_mode,
  target_set: z.enum(["NUMBERS_AND_BULL", "NUMBERS_ONLY"]),
  target_order: z.array(z.number().int()).min(20).max(21),
  difficulty: z.enum(["EASY", "HARD", "EXTREME", "PROFESSIONAL"]),
  scoring_mode: z.enum(["STANDARD", "ACCURACY", "ONE_EIGHTY"]),
  ...singlesPointsFields,
};

/**
 * Singles Training V4 adds three options to V3: difficulty `PROFESSIONAL`
 * (all 3 darts of a visit must hit), `target_set` (`NUMBERS_ONLY` drops the
 * bull, 20 targets), and scoring mode `ONE_EIGHTY` (single 1, double 1,
 * treble 3; the configured ring points are not read).
 */
export const SinglesV4Config = z
  .object(singlesV4Fields)
  .strict()
  .superRefine(singlesV4Refinement);

/**
 * Singles Training V5: V4 against the clock. A new run starts each time one
 * ends, until `duration_value` minutes are up. Solo, by its seat cap.
 */
export const SinglesV5Config = z
  .object({
    ...singlesV4Fields,
    duration_type: z.literal("MINUTES"),
    duration_value: z
      .number()
      .int()
      .min(timedRunMinuteBounds().min)
      .max(timedRunMinuteBounds().max),
  })
  .strict()
  .superRefine(singlesV4Refinement);

/** The fields Doubles Training V1 and V2 share after `mode`, in schema order. */
const doublesOrderFields = {
  order_mode: z.enum(["LOW_TO_HIGH", "HIGH_TO_LOW", "RANDOM"]),
  target_order: z.array(z.number().int()).length(21),
};

export const DoublesTrainingConfig = z
  .object({
    mode: z.enum(["EASY"]),
    ...doublesOrderFields,
  })
  .strict()
  .superRefine(targetOrderRefinement);

/**
 * Doubles Training V2: Hard (stay on a double until it is hit) and Challenge
 * (three misses step back; on the first target they end the run). Easy stays
 * on V1.
 */
export const DoublesTrainingV2Config = z
  .object({
    mode: z.enum(["HARD", "CHALLENGE"]),
    ...doublesOrderFields,
  })
  .strict()
  .superRefine(targetOrderRefinement);

/**
 * Doubles Training V3: Easy or Hard against the clock, one player. A finished
 * run starts again on the first target until `duration_value` minutes are up.
 */
export const DoublesTrainingV3Config = z
  .object({
    mode: z.enum(["EASY", "HARD"]),
    ...doublesOrderFields,
    duration_type: z.literal("MINUTES"),
    duration_value: z
      .number()
      .int()
      .min(timedRunMinuteBounds().min)
      .max(timedRunMinuteBounds().max),
  })
  .strict()
  .superRefine(targetOrderRefinement);

const startingScoreField = z
  .number()
  .int()
  .min(FIVE_OH_ONE_STARTING_SCORE_MIN)
  .max(FIVE_OH_ONE_STARTING_SCORE_MAX)
  .default(501);

/**
 * The fields 501 V1 and V2 share after `starting_score`, in schema order. V1
 * puts its own `legs_to_win` between the two, so `starting_score` is a
 * separate field const and the key order of both schemas is unchanged.
 */
const fiveOhOneCommonFields = {
  check_in: z.enum(["STRAIGHT_IN"]),
  check_out: z.enum(["DOUBLE_OUT"]),
  max_darts_per_turn: maxDartsPerTurnField,
  max_visit_score: maxVisitScoreField,
};

/**
 * `starting_score` has a floor of 2 — the minimum a double-out leg can ever
 * finish from (D1 = 2) — so a degenerate `startingScore: 0` config can never
 * validate. Without this floor, `record({ scoreAttempted: 0 })` reports
 * `IN_PROGRESS` (0 darts thrown yet), while a `state()` rehydrated from that
 * same starting score folds zero turns and reports `WON`, since the engine's
 * initial remaining score already equals zero.
 */
export const FiveOhOneConfig = z
  .object({
    starting_score: startingScoreField,
    legs_to_win: z.number().int().min(1).max(20),
    ...fiveOhOneCommonFields,
  })
  .strict();

const RaceSpecSchema = z
  .object({
    mode: z.enum(["FIRST_TO", "BEST_OF"]),
    count: z.number().int().min(1).max(20),
  })
  .strict();

function raceTargetOf(race: { mode: "FIRST_TO" | "BEST_OF"; count: number }) {
  return race.mode === "FIRST_TO" ? race.count : (race.count + 1) / 2;
}

type MatchRace = z.infer<typeof RaceSpecSchema>;

type MatchFormatFields = {
  legs: MatchRace | null;
  sets: MatchRace | null;
  win_by_two: { cap: number; scope: "EVERY_SET" | "DECIDING_SET" } | null;
};

/** Best of takes an odd count, for legs and for sets. */
function refineBestOfCounts(
  config: MatchFormatFields,
  ctx: z.RefinementCtx,
): void {
  for (const key of ["legs", "sets"] as const) {
    const race = config[key];
    if (race?.mode === "BEST_OF" && race.count % 2 === 0) {
      ctx.addIssue({
        code: "custom",
        path: [key, "count"],
        message: "best of takes an odd count",
      });
    }
  }
}

/** The match-format rules 501 V2 and V3 share: odd best-of counts, a reachable cap, a scope that has sets. */
function matchFormatRefinement(
  config: MatchFormatFields,
  ctx: z.RefinementCtx,
): void {
  refineBestOfCounts(config, ctx);
  const winByTwo = config.win_by_two;
  if (!winByTwo) return;
  if (config.legs && winByTwo.cap < raceTargetOf(config.legs)) {
    ctx.addIssue({
      code: "custom",
      path: ["win_by_two", "cap"],
      message: "cap must be at least the leg target",
    });
  }
  if (winByTwo.scope === "DECIDING_SET" && config.sets === null) {
    ctx.addIssue({
      code: "custom",
      path: ["win_by_two", "scope"],
      message: "deciding-set scope needs sets",
    });
  }
}

const winByTwoField = z
  .object({
    cap: z.number().int(),
    scope: z.enum(["EVERY_SET", "DECIDING_SET"]),
  })
  .strict()
  .nullable();

/**
 * 501 V2: the V1 fields plus a match format — a leg race (per set when `sets`
 * is set), optional sets, and an optional win-by-2 rule bounded by a
 * sudden-death `cap` (`docs/game-rules/rulesets/501.md`). Best of takes an odd
 * count only, so a match is never drawn.
 */
export const FiveOhOneV2Config = z
  .object({
    starting_score: startingScoreField,
    ...fiveOhOneCommonFields,
    legs: RaceSpecSchema,
    sets: RaceSpecSchema.nullable(),
    win_by_two: winByTwoField,
  })
  .strict()
  .superRefine(matchFormatRefinement);

/**
 * 501 V3: the V2 fields plus in rules, out rules and Speed 501
 * (`docs/game-rules/rulesets/501.md`). `duration_type` `MINUTES` is Speed 501:
 * it takes `duration_value` minutes and no match format, so `legs`, `sets` and
 * `win_by_two` are null. `MATCH` takes a match format and no `duration_value`.
 */
export const FiveOhOneV3Config = z
  .object({
    starting_score: startingScoreField,
    check_in: z.enum(["STRAIGHT_IN", "DOUBLE_IN", "MASTER_IN"]),
    check_out: z.enum(["DOUBLE_OUT", "MASTER_OUT", "STRAIGHT_OUT"]),
    max_darts_per_turn: maxDartsPerTurnField,
    max_visit_score: maxVisitScoreField,
    duration_type: z.enum(["MATCH", "MINUTES"]),
    duration_value: z.number().int().nullable(),
    legs: RaceSpecSchema.nullable(),
    sets: RaceSpecSchema.nullable(),
    win_by_two: winByTwoField,
  })
  .strict()
  .superRefine((config, ctx) => {
    const refuse = (field: string, message: string) =>
      ctx.addIssue({ code: "custom", path: [field], message });
    if (config.duration_type === "MATCH") {
      if (config.duration_value !== null)
        refuse("duration_value", "a match takes no duration_value");
      if (config.legs === null) refuse("legs", "a match needs legs");
      matchFormatRefinement(config, ctx);
      return;
    }
    const minutes = config.duration_value;
    if (
      minutes === null ||
      minutes < SPEED_MINUTES_MIN ||
      minutes > SPEED_MINUTES_MAX
    )
      refuse(
        "duration_value",
        `duration_value must be between ${SPEED_MINUTES_MIN} and ${SPEED_MINUTES_MAX} for MINUTES`,
      );
    for (const field of ["legs", "sets", "win_by_two"] as const)
      if (config[field] !== null) refuse(field, `Speed 501 takes no ${field}`);
  })
  .refine(
    (config) =>
      isWinnableStart(config.starting_score, {
        inRule: config.check_in,
        outRule: config.check_out,
      }),
    { path: ["starting_score"], message: FIVE_OH_ONE_UNWINNABLE_START },
  );

/**
 * Ten Up One Down: a checkout ladder that climbs by `finish_bonus` on a
 * successful attempt and falls by `miss_penalty` on a failed one, played for a
 * `duration_type`/`duration_value` session exactly as Score Training is.
 * `duration_value` is bounded conditionally by `duration_type` — ROUNDS 1..100,
 * MINUTES 3..30 — identical to `ScoreTrainingConfig`'s own bound, which is why
 * it lives in a whole-object `superRefine` rather than `.min()`/`.max()` on the
 * field alone.
 *
 * `starting_target` shares `FiveOhOneConfig.starting_score`'s floor of 2, the
 * minimum a double-out attempt can ever finish from (D1 = 2). `finish_bonus`
 * and `miss_penalty` each have a floor of 1: a step of 0 would leave the ladder
 * frozen on one target, which is not the game. No key carries a default —
 * every one is present in both seeded presets, and defaulting a ladder step
 * would silently invent a rule the preset never stated.
 *
 * V1 models no ladder floor. Whether a failed attempt may drop the target below
 * the start score is an open question in
 * `docs/game-rules/rulesets/ten-up-one-down.md`, so no key expresses it yet.
 */
export const TuodConfig = z
  .object({
    starting_target: z.number().int().min(2),
    finish_bonus: z.number().int().min(1),
    miss_penalty: z.number().int().min(1),
    duration_type: z.enum(["ROUNDS", "MINUTES"]),
    duration_value: z.number().int().min(1),
    max_darts_per_turn: maxDartsPerTurnField,
  })
  .strict()
  .superRefine(durationValueRefinement);

/**
 * Shanghai v1 locks every rule (round range, scoring, Shanghai instant-win)
 * with nothing left to configure — a genuinely empty `.strict()` object, not
 * a placeholder. A future version that adds a round-range or instant-win
 * toggle widens this schema then.
 */
export const ShanghaiConfig = z.object({}).strict();

/**
 * Shanghai V2 adds exactly one setting over V1: Target Needed. `NORMAL`
 * (default) is byte-identical to V1's rules; `HARD` requires at least one
 * dart of the round's own single/double/treble to land, or the running
 * total is halved (round-half-up) for that round — see
 * `modules/game/shanghai.engine.module.ts`'s `applyShanghaiDart`. A new
 * ruleset version rather than an edit to `ShanghaiConfig`: V1 is already
 * live against real session data, exactly the same reasoning
 * `OneTwentyOneV2Config` documents for 121.
 */
export const ShanghaiV2Config = z
  .object({
    difficulty: z.enum(["NORMAL", "HARD"]),
  })
  .strict();

/**
 * Shanghai V3 adds a round range and an instant-win switch over V2. The
 * range is any `range_start..range_end` slice of 1..20; the setup form offers
 * presets only, so a free start/end later needs no new version. A new ruleset
 * version rather than an edit to V1/V2, which are live against real session
 * data (D245).
 */
export const ShanghaiV3Config = z
  .object({
    difficulty: z.enum(["NORMAL", "HARD"]),
    range_start: z.number().int().min(1).max(20),
    range_end: z.number().int().min(1).max(20),
    instant_win: z.boolean(),
  })
  .strict()
  .refine((config) => config.range_start <= config.range_end, {
    path: ["range_start"],
    message: "range_start must not exceed range_end",
  });

/**
 * Shanghai V4 adds a timed game over V3: runs of the range repeat until the
 * clock ends. A timed game is always score-only, since a Shanghai would end
 * it before the clock does.
 */
export const ShanghaiV4Config = z
  .object({
    ...ShanghaiV3Config.shape,
    duration_type: z.enum(["UNTIMED", "MINUTES"]),
    duration_value: z.number().int().nullable(),
  })
  .strict()
  .superRefine((val, ctx) => {
    refineClockDuration(val, ctx);
    if (val.range_start > val.range_end) {
      ctx.addIssue({
        code: "custom",
        path: ["range_start"],
        message: "range_start must not exceed range_end",
      });
    }
    if (val.duration_type === "MINUTES" && val.instant_win) {
      ctx.addIssue({
        code: "custom",
        path: ["instant_win"],
        message: "instant_win needs an untimed game",
      });
    }
  });

/**
 * 121 v1 locks every rule (start target, cap, dart budget, fail rule) with
 * nothing left to configure — a genuinely empty `.strict()` object, exactly
 * like `ShanghaiConfig`. The selectable rules live in the later versions.
 */
export const OneTwentyOneConfig = z.object({}).strict();

/** `duration_value` is absent for `TARGET`, 1 to 50 for `ROUNDS` and 3 to 30 for `MINUTES`. */
function refineOneTwentyOneDuration(
  val: {
    duration_type: "TARGET" | "ROUNDS" | "MINUTES";
    duration_value?: number;
  },
  ctx: z.RefinementCtx,
): void {
  if (val.duration_type === "TARGET") {
    if (val.duration_value !== undefined) {
      ctx.addIssue({
        code: "custom",
        path: ["duration_value"],
        message: "duration_value must be omitted for TARGET",
      });
    }
    return;
  }
  const [min, max] = val.duration_type === "ROUNDS" ? [1, 50] : [3, 30];
  if (
    val.duration_value === undefined ||
    val.duration_value < min ||
    val.duration_value > max
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["duration_value"],
      message: `duration_value must be between ${min} and ${max} for ${val.duration_type}`,
    });
  }
}

/**
 * 121 V2 adds three end conditions instead of 121 V1's one: `TARGET` (climb
 * to cap 170, identical to v1's only mode), `ROUNDS` (stop after N attempts),
 * `MINUTES` (stop after N minutes). `duration_value` is omitted entirely for
 * `TARGET` — the cap is fixed at 170, not player-chosen — which is why the
 * bound is a `superRefine` rather than `.min()`/`.max()` on the field alone:
 * it needs to read `duration_type` to know whether the field is even allowed.
 * A new, independent ruleset version rather than an edit to `OneTwentyOneConfig`:
 * v1's schema is already live against real session data, and changing it would
 * reinterpret every existing v1 config snapshot's meaning after the fact.
 */
export const OneTwentyOneV2Config = z
  .object({
    duration_type: z.enum(["TARGET", "ROUNDS", "MINUTES"]),
    duration_value: z.number().int().optional(),
  })
  .strict()
  .superRefine(refineOneTwentyOneDuration);

/**
 * 121 V3 adds the ladder's difficulty to V2's end conditions: `dart_budget`
 * is the darts per target, `fail_rule` where a failed target leads (`EASY`
 * stays, `HARD` drops 1, `EXTREME` returns to the floor), and `safehouse`
 * lets a first-visit checkout raise that floor from 121. Every field but
 * `duration_value` is required, so a snapshot always states its rules.
 */
export const OneTwentyOneV3Config = z
  .object({
    duration_type: z.enum(["TARGET", "ROUNDS", "MINUTES"]),
    duration_value: z.number().int().optional(),
    dart_budget: z.union([z.literal(3), z.literal(6), z.literal(9)]),
    fail_rule: z.enum(["EASY", "HARD", "EXTREME"]),
    safehouse: z.boolean(),
  })
  .strict()
  .superRefine(refineOneTwentyOneDuration);

/**
 * Around the Clock v1 locks every rule (path 1..20 then BULL, any segment
 * advances, mid-visit advancement, BULL ends the session immediately) with
 * nothing left to configure — a genuinely empty `.strict()` object, exactly
 * like `ShanghaiConfig`/`OneTwentyOneConfig`. A future version that adds a
 * direction, segment-lock, or difficulty toggle widens this schema then.
 */
export const AroundTheClockConfig = z.object({}).strict();

/** Cricket V1 and V2 lock every rule (objectives, marks, seats) — nothing to configure. */
export const CricketConfig = z.object({}).strict();

/** The config of a version that is always played against the clock and has nothing else to set. */
const timedOnlyFields = {
  duration_type: z.literal("MINUTES"),
  duration_value: z
    .number()
    .int()
    .min(timedRunMinuteBounds().min)
    .max(timedRunMinuteBounds().max),
};

/**
 * A marks game against the clock: minutes and nothing else. Every other rule
 * is locked, and an untimed game stays on its own earlier ruleset version.
 */
export const MarksTimedConfig = z.object(timedOnlyFields).strict();

/** Tactics V1 locks every rule (objectives, marks, D/T rule, solo seat) — nothing to configure. */
export const TacticsConfig = z.object({}).strict();

/** Mickey Mouse V1 locks every rule (twelve objectives, marks, double-dip, solo seat) — nothing to configure. */
export const MickeyMouseConfig = z.object({}).strict();

export const ACE_ROUNDS_MIN = 3;
export const ACE_ROUNDS_MAX = 12;

/**
 * Ace V1 (`docs/game-rules/rulesets/ace.md`): `rounds` is the editable round
 * count, 3-12; `drawSeed` is minted per game and keys every round's target
 * draw (as Random Checkout's, D424). The target pool is locked.
 */
export const AceConfig = z
  .object({
    rounds: z.number().int().min(ACE_ROUNDS_MIN).max(ACE_ROUNDS_MAX),
    drawSeed: z.number().int().min(0).max(0xffffffff),
  })
  .strict();

/** Ace V2: V1's fields plus what equal highest totals do: share the win or throw extra rounds. */
export const AceV2Config = z
  .object({
    rounds: z.number().int().min(ACE_ROUNDS_MIN).max(ACE_ROUNDS_MAX),
    draw_seed: z.number().int().min(0).max(0xffffffff),
    equal_totals: z.enum(["SHARED", "EXTRA_ROUND"]),
  })
  .strict();

/** Fives V1 locks every rule (target 51, void on an off-board dart, bust on overshoot) — nothing to configure. */
export const FivesConfig = z.object({}).strict();

/** Fives V2: the target, whether it must be hit exactly, and what a dart off the board does to its visit. */
export const FivesV2Config = z
  .object({
    target: z.literal([51, 61, 101]),
    finish: z.enum(["EXACT", "REACH"]),
    off_board: z.enum(["VOID", "ZERO"]),
  })
  .strict();

/** Bull 500 V1 locks its target and live number; the config only carries them. */
export const Bull500Config = z
  .object({
    target: z.literal(500),
    live_number: z.literal(20),
  })
  .strict();

/**
 * Bull 500 V2: V1's locked rules plus a timed mode. `duration_value` is null
 * for UNTIMED and within the minute bounds for MINUTES. A new version, since
 * V1's strict schema is live against stored sessions.
 */
export const Bull500V2Config = Bull500Config.extend({
  duration_type: z.enum(["UNTIMED", "MINUTES"]),
  duration_value: z.number().int().nullable(),
}).superRefine((config, ctx) =>
  refineOptionalMinutes(config, ctx, timedRunMinuteBounds()),
);

/** Bull 500 V3: V2's clock plus the target and the live number or numbers. */
export const Bull500V3Config = z
  .object({
    target: z.literal([300, 500, 1000]),
    live_number: z.enum(["20", "19", "19_20"]),
    duration_type: z.enum(["UNTIMED", "MINUTES"]),
    duration_value: z.number().int().nullable(),
  })
  .strict()
  .superRefine((config, ctx) =>
    refineOptionalMinutes(config, ctx, timedRunMinuteBounds()),
  );

/** Gotcha V1 locks its target at 301; the config only carries it. */
export const GotchaConfig = z.object({ target: z.literal(301) }).strict();

/** Gotcha V2: the target, whether the last dart must be a double, and what a kill costs. */
export const GotchaV2Config = z
  .object({
    target: z.literal([101, 301, 501]),
    finish: z.enum(["ANY", "DOUBLE"]),
    kill: z.enum(["RESET", "SKIP_TURN"]),
  })
  .strict();

/** Overs V1 locks every rule: three lives, each seat's own last visit as its target, strictly over. */
export const OversConfig = z.object({ lives: z.literal(3) }).strict();

/** Overs V2: the lives each seat starts with, and whether a visit must beat the last one or stay under it */
export const OversV2Config = z
  .object({ lives: z.literal([2, 3, 5]), direction: z.enum(["OVER", "UNDER"]) })
  .strict();

/** Knockout V1 locks every rule: out at three strikes, seat 1 opens with a normal throw. */
export const KnockoutConfig = z.object({ strikes: z.literal(3) }).strict();

export const KNOCKOUT_STRIKES_MIN = 1;
export const KNOCKOUT_STRIKES_MAX = 5;

/** Knockout V2: the strikes that put a seat out, what an equal score does, and whose visit sets the target */
export const KnockoutV2Config = z
  .object({
    strikes: z
      .number()
      .int()
      .min(KNOCKOUT_STRIKES_MIN)
      .max(KNOCKOUT_STRIKES_MAX),
    equal_score: z.enum(["SURVIVES", "STRIKE"]),
    target_from: z.enum(["LAST_SURVIVOR", "LAST_VISIT"]),
  })
  .strict();

/** High and Low V1 locks every rule: three lives, the High phase only, a tie fails. */
export const HighAndLowConfig = z.object({ lives: z.literal(3) }).strict();

/** High and Low V2: the lives each seat starts with and what an equal score does; High phase only, as V1 */
export const HighAndLowV2Config = z
  .object({
    lives: z.literal([3, 5, 7]),
    equal_score: z.enum(["LOSES", "BEATS"]),
  })
  .strict();

/** Shoot Out V1 locks every rule (1–20 open, the bull out, N fixed per visit); the config carries nothing. */
export const ShootOutConfig = z.object({}).strict();

/** Shoot Out V2: whether the bull is a 21st open target */
export const ShootOutV2Config = z.object({ bull: z.boolean() }).strict();

/** Scram V1 locks every rule (21 targets, one dart closes, two phases); the first Stopper is the seat that throws first, so the config carries nothing. */
export const ScramConfig = z.object({}).strict();

/** Scram V2: the targets of a phase, the marks that close one and the order they close in; the first Stopper is the seat that throws first */
export const ScramV2Config = z
  .object({
    targets: z.enum(["ALL", "HIGH"]),
    marks_to_close: z.literal([1, 2, 3]),
    closing_order: z.enum(["ANY", "IN_ORDER"]),
  })
  .strict();

/** Steeplechase V1 locks every rule (course, fences, inner-single clears, three visits, inner-bull finish); the config carries nothing. */
export const SteeplechaseConfig = z.object({}).strict();

/** Steeplechase V2: the fences on the course, what clears a number, the visits it allows and what finishes */
export const SteeplechaseV2Config = z
  .object({
    fences: z.literal([2, 4, 7]),
    clear_with: z.enum(["INNER_SINGLE", "ANY_SINGLE"]),
    visits_per_number: z.literal([2, 3, 4]),
    finish: z.enum(["INNER_BULL", "EITHER_BULL"]),
  })
  .strict();

/** The six numbers of a Mulligan course, 1–20; each version refuses a repeated one with `allDifferent`. */
const MulliganNumbers = z.array(z.number().int().min(1).max(20)).length(6);

const allDifferent = (numbers: readonly number[]): boolean =>
  new Set(numbers).size === numbers.length;
const ALL_DIFFERENT = { message: "numbers must all be different" };

/** Mulligan V1: the six numbers (1–20, all different) in the order they close; marks, trebles and the bull finish are locked. */
export const MulliganConfig = z
  .object({ numbers: MulliganNumbers.refine(allDifferent, ALL_DIFFERENT) })
  .strict();

/** Mulligan V2: the six numbers (1–20, all different), what counts as a mark, the marks that close a number and the closing order */
export const MulliganV2Config = z
  .object({
    numbers: MulliganNumbers.refine(allDifferent, ALL_DIFFERENT),
    marks_with: z.enum(["TREBLE", "DOUBLE_OR_TREBLE"]),
    marks_to_close: z.literal([2, 3]),
    order: z.enum(["LISTED", "ANY"]),
  })
  .strict();

/** Bingo Darts V1: one card per seat in seat order, five different numbers 1–20 each, dealt at random at setup with no number on two cards; marks and the any-order close are locked. */
export const BingoDartsConfig = z
  .object({
    cards: z
      .array(
        z
          .array(z.number().int().min(1).max(20))
          .length(5)
          .refine((card) => new Set(card).size === card.length, {
            message: "a card's numbers must all be different",
          }),
      )
      .min(2)
      .max(4)
      .refine((cards) => new Set(cards.flat()).size === cards.flat().length, {
        message: "no number may be on two cards",
      }),
  })
  .strict();

/** How many numbers a Bingo Darts card holds from V2 (`bingo-darts.md` §Config & presets). */
export const BINGO_CARD_SIZE_MIN = 5;
export const BINGO_CARD_SIZE_MAX = 9;

/** Reports a deal nobody can play: a number twice on a card, cards of different sizes, or cards that overlap without being the same card. */
function checkBingoCards(
  cards: readonly (readonly number[])[],
  ctx: z.RefinementCtx,
): void {
  const refuse = (message: string) => ctx.addIssue({ code: "custom", message });
  const all = cards.flat();
  const same = cards.every((card) => card.join() === cards[0].join());
  if (cards.some((card) => new Set(card).size !== card.length))
    refuse("a card's numbers must all be different");
  if (cards.some((card) => card.length !== cards[0].length))
    refuse("every card holds the same count of numbers");
  if (!same && new Set(all).size !== all.length)
    refuse("no number may be on two cards unless every card is the same");
}

/** Bingo Darts V2: one dealt card per seat in seat order, five to nine numbers each, all different cards or all the same card, and the closing order */
export const BingoDartsV2Config = z
  .object({
    cards: z
      .array(
        z
          .array(z.number().int().min(1).max(20))
          .min(BINGO_CARD_SIZE_MIN)
          .max(BINGO_CARD_SIZE_MAX),
      )
      .min(2)
      .max(4)
      .superRefine(checkBingoCards),
    order: z.enum(["ANY", "AS_DEALT"]),
  })
  .strict();

/** A strict config carrying one whole-number setting `key` within `min`–`max` (Poker Darts' rounds, Bowls Darts' target). */
function wholeCountConfig<K extends string>(key: K, min: number, max: number) {
  return z
    .object({ [key]: z.number().int().min(min).max(max) } as Record<
      K,
      z.ZodNumber
    >)
    .strict();
}

/** Shove Ha'penny V1 locks every rule (beds 1–9, three marks a bed, gifting on, two seats); seat order comes from setup, so the config carries nothing. */
export const ShoveHapennyConfig = z.object({}).strict();

/** Shove Ha'penny V2: how many beds are in play and where surplus marks go */
export const ShoveHapennyV2Config = z
  .object({ beds: z.literal([9, 15]), surplus: z.enum(["OPPONENT", "LOST"]) })
  .strict();

/** Noughts and Crosses V1 locks every rule (the preset grid, exact-bed claims, two seats); seat order comes from setup, so the config carries nothing. */
export const NoughtsAndCrossesConfig = z.object({}).strict();

/** Noughts and Crosses V2: which beds the nine squares are; the centre is always the inner bull */
export const NoughtsAndCrossesV2Config = z
  .object({ grid: z.enum(["MIXED", "DOUBLES", "TREBLES"]) })
  .strict();

/** Bowls Darts's target score bounds (`bowls-darts.md` §Config & presets: at least 1; the source gives no maximum, V1 caps the stepper at 99). */
export const BOWLS_DARTS_TARGET_MIN = 1;
export const BOWLS_DARTS_TARGET_MAX = 99;

/** Bowls Darts V1: the target score is chosen at setup; three darts a seat an end and bowls counting are locked; seat order comes from setup. */
export const BowlsDartsConfig = wholeCountConfig(
  "target",
  BOWLS_DARTS_TARGET_MIN,
  BOWLS_DARTS_TARGET_MAX,
);

/** Bowls Darts V2: the target score and how an end scores */
export const BowlsDartsV2Config = BowlsDartsConfig.extend({
  scoring: z.enum(["CLOSEST", "EXACT", "THREE_AND_ONE"]),
});

/** Lawn Darts V1 locks every rule (two darts a round at the bull, Ringers Only at 3, cancellation, exactly 21, two seats); seat order comes from setup, so the config carries nothing. */
export const LawnDartsConfig = z.object({}).strict();

/** Lawn Darts V2: the exact total that wins */
export const LawnDartsV2Config = z
  .object({ play_to: z.literal([9, 15, 21]) })
  .strict();

/** Snooker Darts V1 locks every rule (reds 1–15, colours 16–20 and the bull, a called colour, fouls of at least 4, one frame, two seats); seat order comes from setup, so the config carries nothing. */
export const SnookerDartsConfig = z.object({}).strict();

/** Snooker Darts V2: the reds of the frame */
export const SnookerDartsV2Config = z
  .object({ reds: z.literal([6, 15]) })
  .strict();

/** Battleship Darts V1 locks every rule (the full eight-ship fleet on paper, three darts a visit, two seats); seat order comes from setup, so the config carries nothing. */
export const BattleshipDartsConfig = z.object({}).strict();

/** Battleship Darts V2: the fleet each seat draws */
export const BattleshipDartsV2Config = z
  .object({ fleet: z.enum(["FULL", "SMALL"]) })
  .strict();

/** Neighbours V1 locks every rule (23 targets, strict repeats, the bull rule); seat order comes from setup, so the config carries nothing. */
export const NeighboursConfig = z.object({}).strict();

/** Neighbours V2: whether a bull gives extra throws with its picks, or the picks alone. */
export const NeighboursV2Config = z
  .object({ bulls: z.enum(["EXTRA_THROWS", "PICKS_ONLY"]) })
  .strict();

/** The match lengths Tennis Darts offers, in sets (`tennis-darts.md` §Config & presets). */
export const TENNIS_DARTS_SET_OPTIONS = [1, 3, 5] as const;

/** Tennis Darts V1: the match length (best of 1, 3 or 5 sets) is chosen at setup; games to 4, the 3–3 tiebreak, the Ace and the halves are locked. */
export const TennisDartsConfig = z
  .object({
    sets: z.union([z.literal(1), z.literal(3), z.literal(5)]),
  })
  .strict();

/** Tennis Darts V2: the match length in sets and whether an Ace wins the point */
export const TennisDartsV2Config = TennisDartsConfig.extend({
  aces: z.boolean(),
});

/** Aces V1: the Tennis Darts match config (best of 1, 3 or 5 sets, `aces.md` §Config & presets); games to 4, the 3–3 tiebreak, the Ace, bull value and halves are locked. */
export const AcesConfig = TennisDartsConfig;

/** Blackjack Darts V1 locks every rule (target 21, one round, stick after any dart); seat order comes from setup, so the config carries nothing. */
export const BlackjackDartsConfig = z.object({}).strict();

export const BLACKJACK_DARTS_ROUNDS_MIN = 1;
export const BLACKJACK_DARTS_ROUNDS_MAX = 10;

/** Blackjack Darts V2: the round count (1–10); most rounds won takes the game. */
export const BlackjackDartsV2Config = wholeCountConfig(
  "rounds",
  BLACKJACK_DARTS_ROUNDS_MIN,
  BLACKJACK_DARTS_ROUNDS_MAX,
);

export const POKER_DARTS_ROUNDS_MIN = 1;
export const POKER_DARTS_ROUNDS_MAX = 20;

/** Poker Darts V1: the round count (1–20) is chosen at setup; Stud format (three darts, no re-throw) and points play are locked. */
export const PokerDartsConfig = wholeCountConfig(
  "rounds",
  POKER_DARTS_ROUNDS_MIN,
  POKER_DARTS_ROUNDS_MAX,
);

/** Indy 500 V1 locks its target at 500 and a pit stop every 100; the config only carries them. */
export const Indy500Config = z
  .object({ target: z.literal(500), pit_interval: z.literal(100) })
  .strict();

/** Indy 500 V2: the race (500 with a stop every 100, or 250 with one every 50) and the pit stop target: either bull or one double. */
export const Indy500V2Config = z
  .object({
    target: z.literal([250, 500]),
    pit_interval: z.literal([50, 100]),
    pit_stop: z.union([z.literal("BULL"), z.number().int().min(1).max(20)]),
  })
  .strict();

/**
 * The number each seat owns (Killer, Castle), in seat order
 * (`seat_numbers[i]` belongs to `seats[i]`). Defaults to `[]` so a seeded
 * template parses; the validator enforces one distinct number per seat.
 */
const SeatNumbers = z.array(z.number().int().min(1).max(20)).default([]);

/** Castle V1: 15 bricks to win, locked; one distinct number per seat, chosen at setup. */
export const CastleConfig = z
  .object({ bricks: z.literal(15).default(15), seat_numbers: SeatNumbers })
  .strict();

/** Castle V2: the bricks of a full castle and whether a full castle still needs a bull; one distinct number per seat, chosen at setup */
export const CastleV2Config = z
  .object({
    bricks: z.literal([10, 15, 20]),
    finish_on_bull: z.boolean(),
    seat_numbers: SeatNumbers,
  })
  .strict();

/** English Cricket V1 locks ten wickets an innings and the 40-run threshold; the config only carries them. */
export const EnglishCricketConfig = z
  .object({ wickets: z.literal(10), run_threshold: z.literal(40) })
  .strict();

/** English Cricket V2: the wickets of an innings, the total a batting visit must pass and whether the second innings stops once the chaser is ahead */
export const EnglishCricketV2Config = z
  .object({
    wickets: z.literal([5, 10]),
    run_threshold: z.literal([30, 40]),
    second_innings: z.enum(["ALL_WICKETS", "STOPS_WHEN_WON"]),
  })
  .strict();

/** Hare and Hounds V1 locks the Hare's start on 20 and the Hound's on 5; the config only carries them. */
export const HareAndHoundsConfig = z
  .object({ hare_start: z.literal(20), hound_start: z.literal(5) })
  .strict();

/** Hare and Hounds V2: the Hound's start, one to three steps behind the Hare on 20, and the hits that move a seat on */
export const HareAndHoundsV2Config = z
  .object({
    hare_start: z.literal(20),
    hound_start: z.literal([5, 12, 9]),
    move_on_with: z.enum(["ANY_RING", "DOUBLE"]),
  })
  .strict();

/** Football Darts V1 locks 10 goals to win; the config only carries it. */
export const FootballDartsConfig = z
  .object({ goals_to_win: z.literal(10) })
  .strict();

/** The goals a Football Darts game can be played to. */
export const FOOTBALL_DARTS_GOALS_MIN = 1;
export const FOOTBALL_DARTS_GOALS_MAX = 20;

/** Football Darts V2: the goals to win and what a dart off the board does */
export const FootballDartsV2Config = z
  .object({
    goals_to_win: z
      .number()
      .int()
      .min(FOOTBALL_DARTS_GOALS_MIN)
      .max(FOOTBALL_DARTS_GOALS_MAX),
    off_board: z.enum(["NOTHING", "LOSES_BALL"]),
  })
  .strict();

/** Warfare V1: ten soldiers an army, locked; the player's army (`TOP` or `BOTTOM`) is chosen at setup. */
export const WarfareConfig = z
  .object({
    soldiers: z.literal(10),
    player_army: z.enum(["TOP", "BOTTOM"]),
  })
  .strict();

/** Warfare V2: the lives of a soldier and the hits that count; ten soldiers an army, locked; the player's army is chosen at setup */
export const WarfareV2Config = z
  .object({
    soldiers: z.literal(10),
    lives: z.literal([1, 3]),
    hits: z.enum(["ANY_RING", "DOUBLE_TREBLE"]),
    player_army: z.enum(["TOP", "BOTTOM"]),
  })
  .strict();

export const GOLD_HUNT_ROUNDS_MIN = 5;
export const GOLD_HUNT_ROUNDS_MAX = 20;

/** Gold Hunt V1: the round count (5–20) is chosen at setup; target 181 and 3 gold a hit are locked. */
export const GoldHuntConfig = z
  .object({
    rounds: z
      .number()
      .int()
      .min(GOLD_HUNT_ROUNDS_MIN)
      .max(GOLD_HUNT_ROUNDS_MAX),
    target: z.literal(181),
    gold_per_hit: z.literal(3),
  })
  .strict();

/** Gold Hunt V2: V1's fields plus what equal most gold does: a draw or extra rounds. */
export const GoldHuntV2Config = GoldHuntConfig.extend({
  equal_gold: z.enum(["DRAW", "EXTRA_ROUND"]),
});

/** Golf Darts V1 locks every rule: nine holes, both single beds 3 strokes, ties replay hole 1. */
export const GolfDartsConfig = z.object({ holes: z.literal(9) }).strict();

/** Golf Darts V2: the holes of a round and the strokes of the hole's inner single; ties replay hole 1 */
export const GolfDartsV2Config = z
  .object({ holes: z.literal([9, 18, 20]), inner_single: z.literal([3, 4]) })
  .strict();

/** Bowling Darts V1: the alley number (1–20) is picked at setup; frames, pin values and the tie-break frame are locked. */
export const BowlingDartsConfig = z
  .object({ alley_number: z.number().int().min(1).max(20) })
  .strict();

/** DOLF V1 locks every rule: twenty holes, par 0, the bull bonus; nothing to configure. */
export const DolfConfig = z.object({ holes: z.literal(20) }).strict();

/** DOLF V2: the holes played (1 to 9, 11 to 19 or all twenty) and whether the bulls have their bonus */
export const DolfV2Config = z
  .object({
    holes: z.enum(["FRONT_NINE", "BACK_NINE", "ALL"]),
    bull_bonus: z.boolean(),
  })
  .strict();

/** Baseball Darts V1 locks every rule (nine innings, runs by ring, solo seat) — nothing to configure. */
export const BaseballConfig = z.object({}).strict();

/** Baseball Darts V2 is the timed mode alone: games of nine innings repeat for `duration_value` minutes, solo. */
export const BaseballV2Config = z.object(timedOnlyFields).strict();

const AroundTheClockV2Fields = z.object({
  path_direction: z.enum(["LOW_TO_HIGH", "HIGH_TO_LOW"]),
  odds_first: z.boolean(),
  segment_rule: z.enum(["ANY", "OUTER_SINGLE"]),
  difficulty: z.enum(["EASY", "INTERMEDIATE", "HARD", "PRO"]),
  duration_type: z.enum(["UNTIMED", "MINUTES"]),
  duration_value: z.number().int().nullable(),
});

/** Null for UNTIMED, within `bounds` for MINUTES. */
function refineOptionalMinutes(
  val: { duration_type: "UNTIMED" | "MINUTES"; duration_value: number | null },
  ctx: z.RefinementCtx,
  { min, max }: { min: number; max: number },
): void {
  if (val.duration_type === "UNTIMED") {
    if (val.duration_value !== null) {
      ctx.addIssue({
        code: "custom",
        path: ["duration_value"],
        message: "duration_value must be null for UNTIMED",
      });
    }
    return;
  }
  if (
    val.duration_value === null ||
    val.duration_value < min ||
    val.duration_value > max
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["duration_value"],
      message: `duration_value must be between ${min} and ${max} for MINUTES`,
    });
  }
}

function refineClockDuration(
  val: { duration_type: "UNTIMED" | "MINUTES"; duration_value: number | null },
  ctx: z.RefinementCtx,
): void {
  refineOptionalMinutes(val, ctx, timedRunMinuteBounds());
}

/**
 * Around the Clock V2: the training variants. A new version rather than a
 * widening of `AroundTheClockConfig` — V1's empty schema is live against real
 * session data (D243/D245/D247). `duration_value` is bounded by
 * `duration_type`, so the bound lives in a whole-object `superRefine`.
 */
export const AroundTheClockV2Config =
  AroundTheClockV2Fields.strict().superRefine(refineClockDuration);

/**
 * Around the Clock V3: Nine Lives, the solo three-lives setting. Always Easy
 * and untimed, so it carries no duration refinement of its own.
 */
export const AroundTheClockV3Config = AroundTheClockV2Fields.extend({
  difficulty: z.literal("EASY"),
  duration_type: z.literal("UNTIMED"),
  duration_value: z.null(),
  lives: z.literal(3),
}).strict();

/** One segment of a Car Rally course; 25 is the bull, `hits: 2` an obstacle. */
const RallySegment = z
  .object({
    number: z.union([z.number().int().min(1).max(20), z.literal(25)]),
    hits: z.union([z.literal(1), z.literal(2)]),
  })
  .strict();

/** What every clock-only field holds under a variant other than `CLOCK`. */
const CLOCK_ONLY_DEFAULTS = {
  path_direction: "LOW_TO_HIGH",
  odds_first: false,
  segment_rule: "ANY",
  difficulty: "EASY",
  on_fail: "STEP_BACK",
  lives: null,
  duration_type: "UNTIMED",
} as const;

/** The variant that owns each variant-only field; it is null under any other. */
const VARIANT_ONLY_FIELDS = {
  bed_rule: "THREE_IN_A_BED",
  course: "CAR_RALLY",
} as const;

const AroundTheClockV5Fields = z.object({
  variant: z.enum(["CLOCK", "THREE_IN_A_BED", "CHASE_THE_DRAGON", "CAR_RALLY"]),
  path_direction: z.enum([
    "LOW_TO_HIGH",
    "HIGH_TO_LOW",
    "CLOCKWISE",
    "COUNTER_CLOCKWISE",
  ]),
  odds_first: z.boolean(),
  segment_rule: z.enum(["ANY", "OUTER_SINGLE", "DOUBLES", "TREBLES"]),
  difficulty: z.enum(["EASY", "INTERMEDIATE", "HARD", "PRO"]),
  on_fail: z.enum(["STEP_BACK", "GAME_OVER"]),
  lives: z.literal(3).nullable(),
  duration_type: z.enum(["UNTIMED", "MINUTES"]),
  duration_value: z.number().int().nullable(),
  bed_rule: z.enum(["WEDGE", "STRICT"]).nullable(),
  course: z
    .array(RallySegment)
    .min(RALLY_COURSE_BOUNDS.min)
    .max(RALLY_COURSE_BOUNDS.max)
    .nullable(),
});

type AroundTheClockV5Values = z.infer<typeof AroundTheClockV5Fields>;

type ClockV5Violation = {
  field: keyof AroundTheClockV5Values;
  message: string;
};

function keysOf<T extends object>(record: T): (keyof T)[] {
  return Object.keys(record) as (keyof T)[];
}

/** Fields set under a variant they do not belong to, or missing under their own. */
function clockV5VariantViolations(
  val: AroundTheClockV5Values,
): ClockV5Violation[] {
  const fixed = keysOf(CLOCK_ONLY_DEFAULTS).filter(
    (field) =>
      val.variant !== "CLOCK" && val[field] !== CLOCK_ONLY_DEFAULTS[field],
  );
  const misplaced = keysOf(VARIANT_ONLY_FIELDS).filter(
    (field) =>
      (val[field] !== null) !== (val.variant === VARIANT_ONLY_FIELDS[field]),
  );
  return [
    ...fixed.map((field) => ({
      field,
      message: `${field} is fixed for ${val.variant}`,
    })),
    ...misplaced.map((field) => ({
      field,
      message: `${field} is set for ${VARIANT_ONLY_FIELDS[field]} only`,
    })),
  ];
}

/** Clock settings that need another setting to hold, each with whether it is broken. */
function clockV5SettingViolations(
  val: AroundTheClockV5Values,
): ClockV5Violation[] {
  const isNumberOrder = ["LOW_TO_HIGH", "HIGH_TO_LOW"].includes(
    val.path_direction,
  );
  const isTimed = val.duration_type !== "UNTIMED";
  const isEasy = val.difficulty === "EASY";
  const rules: (ClockV5Violation & { isBroken: boolean })[] = [
    {
      field: "odds_first",
      message: "odds_first needs a number-order path",
      isBroken: val.odds_first && !isNumberOrder,
    },
    {
      field: "on_fail",
      message: "GAME_OVER needs a hit requirement and an untimed run",
      isBroken: val.on_fail === "GAME_OVER" && (isEasy || isTimed),
    },
    {
      field: "lives",
      message: "lives needs Easy and an untimed run",
      isBroken: val.lives !== null && (!isEasy || isTimed),
    },
  ];
  return rules.filter(({ isBroken }) => isBroken);
}

/**
 * Around the Clock V5: every clock setting plus the three variants, for one or
 * two seats. Flat rather than a union, because the setup overlays it on
 * presets that already hold the V2 fields.
 */
export const AroundTheClockV5Config =
  AroundTheClockV5Fields.strict().superRefine((val, ctx) => {
    refineClockDuration(val, ctx);
    const violations = [
      ...clockV5VariantViolations(val),
      ...clockV5SettingViolations(val),
    ];
    for (const { field, message } of violations) {
      ctx.addIssue({ code: "custom", path: [field], message });
    }
  });

/** Killer V1: three lives each, and the number each seat owns (`SeatNumbers`). */
export const KillerConfig = z
  .object({ lives: z.literal(3).default(3), seat_numbers: SeatNumbers })
  .strict();

/** Follow the Leader V1: three lives each, locked; defaults so the seeded preset parses. */
export const FollowTheLeaderConfig = z
  .object({
    lives: z.literal(3).default(3),
  })
  .strict();

/** Follow the Leader V2: the lives each seat starts with, what matches the target, and which setting darts the off hand throws */
export const FollowTheLeaderV2Config = z
  .object({
    lives: z.literal([3, 5]),
    match: z.enum(["EXACT_BED", "ANY_RING"]),
    off_hand: z.enum(["FIRST_DART", "EVERY_TARGET"]),
  })
  .strict();

/** Prisoner V1: three darts each, locked; defaults so the seeded preset parses. */
export const PrisonerConfig = z
  .object({
    darts: z.literal(3).default(3),
  })
  .strict();

/** Prisoner V2: three darts each, locked, and the ring of the number that moves a seat on */
export const PrisonerV2Config = z
  .object({
    darts: z.literal(3),
    advance_with: z.enum(["OUTER_SINGLE", "DOUBLE"]),
  })
  .strict();

/** A fact tag a ruleset version's engine produces (`10-Statistics/00-Overview.md` §3). */
export type StatsTag =
  | "board"
  | "scoring"
  | "checkout"
  | "leg"
  | "ladder"
  | "intent-stored"
  | "intent-derived"
  | "intent-inferred"
  | "target-sequence";

/** Every ruleset version and its config schema. Adding a version starts here. */
export const RULESET_CONFIGS = {
  SCORE_TRAINING_V1: ScoreTrainingConfig,
  SCORE_TRAINING_V2: ScoreTrainingV2Config,
  BOBS27_V1: Bobs27Config,
  BOBS27_V2: Bobs27V2Config,
  BOBS27_V3: Bobs27V3Config,
  SINGLES_V1: SinglesConfig,
  SINGLES_V2: SinglesV2Config,
  SINGLES_V3: SinglesV3Config,
  SINGLES_V4: SinglesV4Config,
  SINGLES_V5: SinglesV5Config,
  DOUBLES_TRAINING_V1: DoublesTrainingConfig,
  DOUBLES_TRAINING_V2: DoublesTrainingV2Config,
  DOUBLES_TRAINING_V3: DoublesTrainingV3Config,
  "501_V1": FiveOhOneConfig,
  "501_V2": FiveOhOneV2Config,
  "501_V3": FiveOhOneV3Config,
  TUOD_V1: TuodConfig,
  SHANGHAI_V1: ShanghaiConfig,
  SHANGHAI_V2: ShanghaiV2Config,
  SHANGHAI_V3: ShanghaiV3Config,
  SHANGHAI_V4: ShanghaiV4Config,
  "121_V1": OneTwentyOneConfig,
  "121_V2": OneTwentyOneV2Config,
  "121_V3": OneTwentyOneV3Config,
  AROUND_THE_CLOCK_V1: AroundTheClockConfig,
  AROUND_THE_CLOCK_V2: AroundTheClockV2Config,
  AROUND_THE_CLOCK_V3: AroundTheClockV3Config,
  AROUND_THE_CLOCK_V5: AroundTheClockV5Config,
  CRICKET_V1: CricketConfig,
  CRICKET_V2: CricketConfig,
  CRICKET_V3: MarksTimedConfig,
  TACTICS_V1: TacticsConfig,
  TACTICS_V2: TacticsConfig,
  TACTICS_V3: MarksTimedConfig,
  BASEBALL_V1: BaseballConfig,
  BASEBALL_V2: BaseballV2Config,
  KILLER_V1: KillerConfig,
  FOLLOW_THE_LEADER_V1: FollowTheLeaderConfig,
  FOLLOW_THE_LEADER_V2: FollowTheLeaderV2Config,
  MICKEY_MOUSE_V1: MickeyMouseConfig,
  PRISONER_V1: PrisonerConfig,
  PRISONER_V2: PrisonerV2Config,
  FIVES_V1: FivesConfig,
  FIVES_V2: FivesV2Config,
  ACE_V1: AceConfig,
  ACE_V2: AceV2Config,
  BULL_500_V1: Bull500Config,
  BULL_500_V2: Bull500V2Config,
  BULL_500_V3: Bull500V3Config,
  GOTCHA_V1: GotchaConfig,
  GOTCHA_V2: GotchaV2Config,
  OVERS_V1: OversConfig,
  OVERS_V2: OversV2Config,
  KNOCKOUT_V1: KnockoutConfig,
  KNOCKOUT_V2: KnockoutV2Config,
  HIGH_AND_LOW_V1: HighAndLowConfig,
  HIGH_AND_LOW_V2: HighAndLowV2Config,
  SHOOT_OUT_V1: ShootOutConfig,
  SHOOT_OUT_V2: ShootOutV2Config,
  SCRAM_V1: ScramConfig,
  SCRAM_V2: ScramV2Config,
  STEEPLECHASE_V1: SteeplechaseConfig,
  STEEPLECHASE_V2: SteeplechaseV2Config,
  MULLIGAN_V1: MulliganConfig,
  MULLIGAN_V2: MulliganV2Config,
  BINGO_DARTS_V1: BingoDartsConfig,
  BINGO_DARTS_V2: BingoDartsV2Config,
  SHOVE_HAPENNY_V1: ShoveHapennyConfig,
  SHOVE_HAPENNY_V2: ShoveHapennyV2Config,
  NOUGHTS_AND_CROSSES_V1: NoughtsAndCrossesConfig,
  NOUGHTS_AND_CROSSES_V2: NoughtsAndCrossesV2Config,
  BOWLS_DARTS_V1: BowlsDartsConfig,
  BOWLS_DARTS_V2: BowlsDartsV2Config,
  LAWN_DARTS_V1: LawnDartsConfig,
  LAWN_DARTS_V2: LawnDartsV2Config,
  SNOOKER_DARTS_V1: SnookerDartsConfig,
  SNOOKER_DARTS_V2: SnookerDartsV2Config,
  BATTLESHIP_DARTS_V1: BattleshipDartsConfig,
  BATTLESHIP_DARTS_V2: BattleshipDartsV2Config,
  NEIGHBOURS_V1: NeighboursConfig,
  NEIGHBOURS_V2: NeighboursV2Config,
  TENNIS_DARTS_V1: TennisDartsConfig,
  TENNIS_DARTS_V2: TennisDartsV2Config,
  ACES_V1: AcesConfig,
  BLACKJACK_DARTS_V1: BlackjackDartsConfig,
  BLACKJACK_DARTS_V2: BlackjackDartsV2Config,
  POKER_DARTS_V1: PokerDartsConfig,
  INDY_500_V1: Indy500Config,
  INDY_500_V2: Indy500V2Config,
  CASTLE_V1: CastleConfig,
  CASTLE_V2: CastleV2Config,
  ENGLISH_CRICKET_V1: EnglishCricketConfig,
  ENGLISH_CRICKET_V2: EnglishCricketV2Config,
  HARE_AND_HOUNDS_V1: HareAndHoundsConfig,
  HARE_AND_HOUNDS_V2: HareAndHoundsV2Config,
  FOOTBALL_DARTS_V1: FootballDartsConfig,
  FOOTBALL_DARTS_V2: FootballDartsV2Config,
  WARFARE_V1: WarfareConfig,
  WARFARE_V2: WarfareV2Config,
  GOLD_HUNT_V1: GoldHuntConfig,
  GOLD_HUNT_V2: GoldHuntV2Config,
  GOLF_DARTS_V1: GolfDartsConfig,
  GOLF_DARTS_V2: GolfDartsV2Config,
  BOWLING_DARTS_V1: BowlingDartsConfig,
  DOLF_V1: DolfConfig,
  DOLF_V2: DolfV2Config,
} satisfies Record<string, z.ZodType<Record<string, unknown>>>;

/** The key of a ruleset version, off the versions with a config. */
export type RulesetVersionKey = keyof typeof RULESET_CONFIGS;

/** A game page's route segment (`10-Statistics/00-Overview.md` §6): one key per game, spanning its ruleset versions. */
export type GameTypeKey = CoreGameTypeKey | RulebookGameTypeKey;

/** The game types built before the rulebook rollout: the classic games and the training exercises. */
type CoreGameTypeKey =
  | "501"
  | "TUOD"
  | "ONE_TWENTY_ONE"
  | "SCORE_TRAINING"
  | "SINGLES_TRAINING"
  | "DOUBLES_TRAINING"
  | "BOBS27"
  | "SHANGHAI"
  | "AROUND_THE_CLOCK"
  | "CRICKET"
  | "TACTICS"
  | "BASEBALL"
  | "KILLER"
  | "FOLLOW_THE_LEADER"
  | "MICKEY_MOUSE"
  | "PRISONER"
  | "FIVES"
  | "ACE";

export type ScoreTrainingConfigData = z.infer<typeof ScoreTrainingConfig>;
export type Bobs27ConfigData = z.infer<typeof Bobs27Config>;
export type Bobs27V2ConfigData = z.infer<typeof Bobs27V2Config>;
export type Bobs27V3ConfigData = z.infer<typeof Bobs27V3Config>;
export type SinglesConfigData = z.infer<typeof SinglesConfig>;
export type SinglesV2ConfigData = z.infer<typeof SinglesV2Config>;
export type SinglesV3ConfigData = z.infer<typeof SinglesV3Config>;
export type SinglesV4ConfigData = z.infer<typeof SinglesV4Config>;
export type SinglesV5ConfigData = z.infer<typeof SinglesV5Config>;
export type DoublesTrainingConfigData = z.infer<typeof DoublesTrainingConfig>;
export type DoublesTrainingV2ConfigData = z.infer<
  typeof DoublesTrainingV2Config
>;
export type FiveOhOneConfigData = z.infer<typeof FiveOhOneConfig>;
export type FiveOhOneV2ConfigData = z.infer<typeof FiveOhOneV2Config>;
export type FiveOhOneV3ConfigData = z.infer<typeof FiveOhOneV3Config>;
export type TuodConfigData = z.infer<typeof TuodConfig>;
export type ShanghaiV2ConfigData = z.infer<typeof ShanghaiV2Config>;
export type ShanghaiV3ConfigData = z.infer<typeof ShanghaiV3Config>;
export type ShanghaiV4ConfigData = z.infer<typeof ShanghaiV4Config>;

export type KillerConfigData = z.infer<typeof KillerConfig>;

export type FollowTheLeaderConfigData = z.infer<typeof FollowTheLeaderConfig>;

export type PrisonerConfigData = z.infer<typeof PrisonerConfig>;

/** The game types built from a rulebook in `docs/game-rules/rulesets/`, Bull 500 onward. */
type RulebookGameTypeKey =
  | "BULL_500"
  | "GOTCHA"
  | "INDY_500"
  | "CASTLE"
  | "ENGLISH_CRICKET"
  | "HARE_AND_HOUNDS"
  | "FOOTBALL_DARTS"
  | "WARFARE"
  | "GOLD_HUNT"
  | "GOLF_DARTS"
  | "BOWLING_DARTS"
  | "DOLF"
  | "OVERS"
  | "KNOCKOUT"
  | "HIGH_AND_LOW"
  | "SHOOT_OUT"
  | "STEEPLECHASE"
  | "MULLIGAN"
  | "SCRAM"
  | "BINGO_DARTS"
  | "BLACKJACK_DARTS"
  | "SHOVE_HAPENNY"
  | "POKER_DARTS"
  | "NOUGHTS_AND_CROSSES"
  | "TENNIS_DARTS"
  | "ACES"
  | "BOWLS_DARTS"
  | "LAWN_DARTS"
  | "SNOOKER_DARTS"
  | "BATTLESHIP_DARTS"
  | "NEIGHBOURS";

/** A snake_case config key as its camelCase snapshot key. */
type CamelKey<K extends string> = K extends `${infer Head}_${infer Tail}`
  ? `${Head}${Capitalize<CamelKey<Tail>>}`
  : K;

/** The play snapshot of a config schema: its parsed fields under camelCase keys, as `toSnapshot` builds it. */
type SnapshotOf<S extends z.ZodType> = {
  [K in keyof z.infer<S> & string as CamelKey<K>]: z.infer<S>[K];
};

export type ScoreTrainingSnapshot = {
  durationType: ScoreTrainingConfigData["duration_type"];
  durationValue: ScoreTrainingConfigData["duration_value"];
  maxDartsPerTurn: ScoreTrainingConfigData["max_darts_per_turn"];
  maxVisitScore: ScoreTrainingConfigData["max_visit_score"];
};

export type ScoreTrainingV2ConfigData = z.infer<typeof ScoreTrainingV2Config>;

export type ScoreTrainingVariant = ScoreTrainingV2ConfigData["variant"];

/** Score Training V2 carries V1's fields plus the variant and the target. */
export type ScoreTrainingV2Snapshot = ScoreTrainingSnapshot & {
  variant: ScoreTrainingVariant;
  targetScore: ScoreTrainingV2ConfigData["target_score"];
};

/** Either version's snapshot; one without a `variant` plays Standard. */
export type AnyScoreTrainingSnapshot = ScoreTrainingSnapshot &
  Partial<ScoreTrainingV2Snapshot>;

export type Bobs27Snapshot = {
  startScore: Bobs27ConfigData["start_score"];
  bullHitValue: Bobs27ConfigData["bull_hit_value"];
  missPenaltyMultiplier: Bobs27ConfigData["miss_penalty_multiplier"];
  mode?: Bobs27V2ConfigData["mode"];
  durationType?: Bobs27V3ConfigData["duration_type"];
  durationValue?: Bobs27V3ConfigData["duration_value"];
};

export type SinglesSnapshot = {
  orderMode: SinglesConfigData["order_mode"];
  targetOrder: SinglesConfigData["target_order"];
  difficulty: SinglesConfigData["difficulty"];
  pointsSingle: SinglesConfigData["points_single"];
  pointsDouble: SinglesConfigData["points_double"];
  pointsTreble: SinglesConfigData["points_treble"];
};

/**
 * Singles Training V2 carries the exact same fields as V1 — only
 * `difficulty`'s own literal union widens (`SinglesV2ConfigData`, not
 * `SinglesConfigData`).
 */
export type SinglesV2Snapshot = {
  orderMode: SinglesV2ConfigData["order_mode"];
  targetOrder: SinglesV2ConfigData["target_order"];
  difficulty: SinglesV2ConfigData["difficulty"];
  pointsSingle: SinglesV2ConfigData["points_single"];
  pointsDouble: SinglesV2ConfigData["points_double"];
  pointsTreble: SinglesV2ConfigData["points_treble"];
};

/**
 * Singles Training V3 carries every V2 field unchanged plus `scoringMode` —
 * the Accuracy/Standard toggle.
 */
export type SinglesV3Snapshot = {
  orderMode: SinglesV3ConfigData["order_mode"];
  targetOrder: SinglesV3ConfigData["target_order"];
  difficulty: SinglesV3ConfigData["difficulty"];
  scoringMode: SinglesV3ConfigData["scoring_mode"];
  pointsSingle: SinglesV3ConfigData["points_single"];
  pointsDouble: SinglesV3ConfigData["points_double"];
  pointsTreble: SinglesV3ConfigData["points_treble"];
};

/** Singles Training V4: V3's fields plus `targetSet`, with wider `difficulty` and `scoringMode` unions. */
export type SinglesV4Snapshot = {
  orderMode: SinglesV4ConfigData["order_mode"];
  targetSet: SinglesV4ConfigData["target_set"];
  targetOrder: SinglesV4ConfigData["target_order"];
  difficulty: SinglesV4ConfigData["difficulty"];
  scoringMode: SinglesV4ConfigData["scoring_mode"];
  pointsSingle: SinglesV4ConfigData["points_single"];
  pointsDouble: SinglesV4ConfigData["points_double"];
  pointsTreble: SinglesV4ConfigData["points_treble"];
};

/** Singles Training V5: V4's fields plus the clock. */
export type SinglesV5Snapshot = SinglesV4Snapshot & {
  durationType: SinglesV5ConfigData["duration_type"];
  durationValue: SinglesV5ConfigData["duration_value"];
};

export type DoublesTrainingSnapshot = {
  mode: DoublesTrainingConfigData["mode"] | DoublesTrainingV2ConfigData["mode"];
  orderMode: DoublesTrainingConfigData["order_mode"];
  targetOrder: DoublesTrainingConfigData["target_order"];
  /** Present on a timed session only, with its minutes in `durationValue`. */
  durationType?: "MINUTES";
  durationValue?: number;
};

export type FiveOhOneSnapshot = {
  startingScore: FiveOhOneConfigData["starting_score"];
  legsToWin: FiveOhOneConfigData["legs_to_win"];
  checkIn: FiveOhOneConfigData["check_in"];
  checkOut: FiveOhOneConfigData["check_out"];
  maxDartsPerTurn: FiveOhOneConfigData["max_darts_per_turn"];
  maxVisitScore: FiveOhOneConfigData["max_visit_score"];
};

export type FiveOhOneV2Snapshot = {
  startingScore: FiveOhOneV2ConfigData["starting_score"];
  checkIn: FiveOhOneV2ConfigData["check_in"];
  checkOut: FiveOhOneV2ConfigData["check_out"];
  maxDartsPerTurn: FiveOhOneV2ConfigData["max_darts_per_turn"];
  maxVisitScore: FiveOhOneV2ConfigData["max_visit_score"];
  legs: FiveOhOneV2ConfigData["legs"];
  sets: FiveOhOneV2ConfigData["sets"];
  winByTwo: FiveOhOneV2ConfigData["win_by_two"];
};

export type FiveOhOneV3Snapshot = {
  startingScore: FiveOhOneV3ConfigData["starting_score"];
  checkIn: FiveOhOneV3ConfigData["check_in"];
  checkOut: FiveOhOneV3ConfigData["check_out"];
  maxDartsPerTurn: FiveOhOneV3ConfigData["max_darts_per_turn"];
  maxVisitScore: FiveOhOneV3ConfigData["max_visit_score"];
  durationType: FiveOhOneV3ConfigData["duration_type"];
  durationValue: FiveOhOneV3ConfigData["duration_value"];
  legs: FiveOhOneV3ConfigData["legs"];
  sets: FiveOhOneV3ConfigData["sets"];
  winByTwo: FiveOhOneV3ConfigData["win_by_two"];
};

/** Any 501 snapshot; `matchFormatOf` normalises them (match-format.module.ts). */
export type FiveOhOneAnySnapshot =
  FiveOhOneSnapshot | FiveOhOneV2Snapshot | FiveOhOneV3Snapshot;

export type TuodSnapshot = {
  startingTarget: TuodConfigData["starting_target"];
  finishBonus: TuodConfigData["finish_bonus"];
  missPenalty: TuodConfigData["miss_penalty"];
  durationType: TuodConfigData["duration_type"];
  durationValue: TuodConfigData["duration_value"];
  maxDartsPerTurn: TuodConfigData["max_darts_per_turn"];
};

/** Shanghai v1 has nothing to configure — no fields to carry. */
export type ShanghaiSnapshot = Record<string, never>;

/**
 * Shanghai V2 carries exactly the one field its schema adds over V1: the
 * Target Needed difficulty toggle.
 */
export type ShanghaiV2Snapshot = {
  difficulty: ShanghaiV2ConfigData["difficulty"];
};

/** Shanghai V3 carries V2's difficulty plus the range and the instant-win switch. */
export type ShanghaiV3Snapshot = ShanghaiV2Snapshot & {
  rangeStart: ShanghaiV3ConfigData["range_start"];
  rangeEnd: ShanghaiV3ConfigData["range_end"];
  instantWin: ShanghaiV3ConfigData["instant_win"];
};

/** Shanghai V4 carries V3's fields plus the clock; `durationValue` is null for an untimed game. */
export type ShanghaiV4Snapshot = ShanghaiV3Snapshot & {
  durationType: ShanghaiV4ConfigData["duration_type"];
  durationValue: ShanghaiV4ConfigData["duration_value"];
};

/** 121 v1 has nothing to configure — no fields to carry. */
export type OneTwentyOneSnapshot = Record<string, never>;

export type OneTwentyOneV2ConfigData = z.infer<typeof OneTwentyOneV2Config>;

/**
 * `durationValue` stays `number | undefined` (not optional-key) because the
 * Zod schema's own field is `.optional()` — mirrors how `ScoreTrainingSnapshot`
 * carries every one of `ScoreTrainingConfigData`'s fields verbatim.
 */
export type OneTwentyOneV2Snapshot = {
  durationType: OneTwentyOneV2ConfigData["duration_type"];
  durationValue: OneTwentyOneV2ConfigData["duration_value"];
};

export type OneTwentyOneV3ConfigData = z.infer<typeof OneTwentyOneV3Config>;

/** 121 V3 carries V2's end condition plus the ladder's difficulty. */
export type OneTwentyOneV3Snapshot = OneTwentyOneV2Snapshot & {
  dartBudget: OneTwentyOneV3ConfigData["dart_budget"];
  failRule: OneTwentyOneV3ConfigData["fail_rule"];
  safehouse: OneTwentyOneV3ConfigData["safehouse"];
};

/** Around the Clock v1 has nothing to configure — no fields to carry. */
export type AroundTheClockSnapshot = Record<string, never>;

export type AroundTheClockV2ConfigData = z.infer<typeof AroundTheClockV2Config>;

/** Around the Clock V2 carries every schema field, camel-cased. */
export type AroundTheClockV2Snapshot = {
  pathDirection: AroundTheClockV2ConfigData["path_direction"];
  oddsFirst: AroundTheClockV2ConfigData["odds_first"];
  segmentRule: AroundTheClockV2ConfigData["segment_rule"];
  difficulty: AroundTheClockV2ConfigData["difficulty"];
  durationType: AroundTheClockV2ConfigData["duration_type"];
  durationValue: AroundTheClockV2ConfigData["duration_value"];
};

/** Around the Clock V3 is the V2 snapshot with the Nine Lives setting. */
export type AroundTheClockV3Snapshot = AroundTheClockV2Snapshot & { lives: 3 };

export type AroundTheClockV5ConfigData = z.infer<typeof AroundTheClockV5Config>;

/** Around the Clock V5 carries every schema field, camel-cased. */
export type AroundTheClockV5Snapshot = {
  variant: AroundTheClockV5ConfigData["variant"];
  pathDirection: AroundTheClockV5ConfigData["path_direction"];
  oddsFirst: AroundTheClockV5ConfigData["odds_first"];
  segmentRule: AroundTheClockV5ConfigData["segment_rule"];
  difficulty: AroundTheClockV5ConfigData["difficulty"];
  onFail: AroundTheClockV5ConfigData["on_fail"];
  lives: AroundTheClockV5ConfigData["lives"];
  durationType: AroundTheClockV5ConfigData["duration_type"];
  durationValue: AroundTheClockV5ConfigData["duration_value"];
  bedRule: AroundTheClockV5ConfigData["bed_rule"];
  course: AroundTheClockV5ConfigData["course"];
};

/** Cricket V1 has nothing to configure — no fields to carry. */
export type CricketSnapshot = Record<string, never>;

export type MarksTimedConfigData = z.infer<typeof MarksTimedConfig>;

/** A marks game against the clock carries its minutes, camel-cased. */
export type MarksTimedSnapshot = {
  durationType: MarksTimedConfigData["duration_type"];
  durationValue: MarksTimedConfigData["duration_value"];
};

/** Tactics V1 has nothing to configure — no fields to carry. */
export type TacticsSnapshot = Record<string, never>;

/** Mickey Mouse V1 has nothing to configure — no fields to carry. */
export type MickeyMouseSnapshot = Record<string, never>;

export type AceConfigData = z.infer<typeof AceConfig>;

/** Ace V1: the round count and the draw seed the config carries verbatim. */
export type AceSnapshot = {
  rounds: AceConfigData["rounds"];
  drawSeed: AceConfigData["drawSeed"];
};

/** Ace V2: V1's fields and the equal-totals rule. */
export type AceV2Snapshot = SnapshotOf<typeof AceV2Config>;

/** Every config the Ace engine plays: V1 or V2. */
export type AceEngineConfig = Seated<AceSnapshot | AceV2Snapshot>;

/** Fives V1 has nothing to configure — no fields to carry. */
export type FivesSnapshot = Record<string, never>;

/** Fives V2: V1's rules as settings. */
export type FivesV2Snapshot = SnapshotOf<typeof FivesV2Config>;

/** Every config the Fives engine plays: V1 or V2. */
export type FivesEngineConfig = Seated<FivesSnapshot | FivesV2Snapshot>;

/** Bull 500 V1: target 500 on the 20, both locked. */
export type Bull500Snapshot = { target: 500; live_number: 20 };

export type Bull500V2ConfigData = z.infer<typeof Bull500V2Config>;

/** Bull 500 V2: V1's locked rules, untimed or on a clock of `durationValue` minutes. */
export type Bull500V2Snapshot = {
  target: 500;
  liveNumber: 20;
  durationType: Bull500V2ConfigData["duration_type"];
  durationValue: Bull500V2ConfigData["duration_value"];
};

/** Bull 500 V3: the target and live number are settings, beside V2's clock. */
export type Bull500V3Snapshot = SnapshotOf<typeof Bull500V3Config>;

/** Every config the Bull 500 engine plays: V1, V2 or V3. */
export type Bull500EngineConfig = Seated<
  Bull500Snapshot | Bull500V2Snapshot | Bull500V3Snapshot
>;

/** Gotcha V1: count up to exactly 301, locked. */
export type GotchaSnapshot = { target: 301 };

/** Gotcha V2: the target, the finish and the kill are settings. */
export type GotchaV2Snapshot = SnapshotOf<typeof GotchaV2Config>;

/** Every config the Gotcha engine plays: V1 or V2. */
export type GotchaEngineConfig = Seated<GotchaSnapshot | GotchaV2Snapshot>;

/** Overs V1: three lives, locked. */
export type OversSnapshot = { lives: 3 };

/** Overs V2: the lives and the direction are settings. */
export type OversV2Snapshot = SnapshotOf<typeof OversV2Config>;

/** Every config the Overs engine plays: V1 or V2. */
export type OversEngineConfig = Seated<OversSnapshot | OversV2Snapshot>;

/** Knockout V1: out at three strikes, locked. */
export type KnockoutSnapshot = { strikes: 3 };

/** Knockout V2: the strikes, the equal-score rule and the target rule are settings. */
export type KnockoutV2Snapshot = SnapshotOf<typeof KnockoutV2Config>;

/** Every config the Knockout engine plays: V1 or V2. */
export type KnockoutEngineConfig = Seated<
  KnockoutSnapshot | KnockoutV2Snapshot
>;

/** High and Low V1: three lives, locked. */
export type HighAndLowSnapshot = { lives: 3 };

/** High and Low V2: the lives and the equal-score rule are settings. */
export type HighAndLowV2Snapshot = SnapshotOf<typeof HighAndLowV2Config>;

/** Every config the High and Low engine plays: V1 or V2. */
export type HighAndLowEngineConfig = Seated<
  HighAndLowSnapshot | HighAndLowV2Snapshot
>;

/** Shoot Out V1: every rule locked; nothing to carry. */
export type ShootOutSnapshot = Record<string, never>;

/** Shoot Out V2: whether the bull is in play is a setting. */
export type ShootOutV2Snapshot = SnapshotOf<typeof ShootOutV2Config>;

/** Every config the Shoot Out engine plays: V1 or V2. */
export type ShootOutEngineConfig = Seated<
  ShootOutSnapshot | ShootOutV2Snapshot
>;

/** Scram V1: every rule locked; nothing to carry. */
export type ScramSnapshot = Record<string, never>;

/** Scram V2: the targets, the marks to close and the closing order are settings. */
export type ScramV2Snapshot = SnapshotOf<typeof ScramV2Config>;

/** Every config the Scram engine plays: V1 or V2. */
export type ScramEngineConfig = Seated<ScramSnapshot | ScramV2Snapshot>;

/** Steeplechase V1: every rule locked; nothing to carry. */
export type SteeplechaseSnapshot = Record<string, never>;

/** Steeplechase V2: the fences, the clearing single, the visits per number and the finish are settings. */
export type SteeplechaseV2Snapshot = SnapshotOf<typeof SteeplechaseV2Config>;

/** Every config the Steeplechase engine plays: V1 or V2. */
export type SteeplechaseEngineConfig = Seated<
  SteeplechaseSnapshot | SteeplechaseV2Snapshot
>;

/** Mulligan V1: the six numbers in the order they close. */
export type MulliganSnapshot = { numbers: number[] };

/** Mulligan V2: the mark, the marks to close and the closing order are settings. */
export type MulliganV2Snapshot = SnapshotOf<typeof MulliganV2Config>;

/** Every config the Mulligan engine plays: V1 or V2. */
export type MulliganEngineConfig = Seated<
  MulliganSnapshot | MulliganV2Snapshot
>;

/** Bingo Darts V1: each seat's card, in seat order. */
export type BingoDartsSnapshot = { cards: number[][] };

/** Bingo Darts V2: the dealt cards and the closing order are settings. */
export type BingoDartsV2Snapshot = SnapshotOf<typeof BingoDartsV2Config>;

/** Every config the Bingo Darts engine plays: V1 or V2. */
export type BingoDartsEngineConfig = Seated<
  BingoDartsSnapshot | BingoDartsV2Snapshot
>;

/** Shove Ha'penny V1 stores no config. */
export type ShoveHapennySnapshot = Record<string, never>;

/** Shove Ha'penny V2: the beds and the surplus rule are settings. */
export type ShoveHapennyV2Snapshot = SnapshotOf<typeof ShoveHapennyV2Config>;

/** Every config the Shove Ha'penny engine plays: V1 or V2. */
export type ShoveHapennyEngineConfig = Seated<
  ShoveHapennySnapshot | ShoveHapennyV2Snapshot
>;

/** Noughts and Crosses V1 stores no config. */
export type NoughtsAndCrossesSnapshot = Record<string, never>;

/** Noughts and Crosses V2: the grid is a setting. */
export type NoughtsAndCrossesV2Snapshot = SnapshotOf<
  typeof NoughtsAndCrossesV2Config
>;

/** Every config the Noughts and Crosses engine plays: V1 or V2. */
export type NoughtsAndCrossesEngineConfig = Seated<
  NoughtsAndCrossesSnapshot | NoughtsAndCrossesV2Snapshot
>;

/** Bowls Darts V1: the target score (first to reach it wins). */
export type BowlsDartsSnapshot = { target: number };

/** Bowls Darts V2: the target score and the scoring of an end are settings. */
export type BowlsDartsV2Snapshot = SnapshotOf<typeof BowlsDartsV2Config>;

/** Every config the Bowls Darts engine plays: V1 or V2. */
export type BowlsDartsEngineConfig = Seated<
  BowlsDartsSnapshot | BowlsDartsV2Snapshot
>;

/** Lawn Darts V1: every rule is locked; the snapshot carries nothing. */
export type LawnDartsSnapshot = Record<string, never>;

/** Lawn Darts V2: the exact total that wins is a setting. */
export type LawnDartsV2Snapshot = SnapshotOf<typeof LawnDartsV2Config>;

/** Every config the Lawn Darts engine plays: V1 or V2. */
export type LawnDartsEngineConfig = Seated<
  LawnDartsSnapshot | LawnDartsV2Snapshot
>;

/** Snooker Darts V1: every rule is locked; the snapshot carries nothing. */
export type SnookerDartsSnapshot = Record<string, never>;

/** Snooker Darts V2: the reds are a setting. */
export type SnookerDartsV2Snapshot = SnapshotOf<typeof SnookerDartsV2Config>;

/** Every config the Snooker Darts engine plays: V1 or V2. */
export type SnookerDartsEngineConfig = Seated<
  SnookerDartsSnapshot | SnookerDartsV2Snapshot
>;

/** Battleship Darts V1: every rule is locked; the snapshot carries nothing. */
export type BattleshipDartsSnapshot = Record<string, never>;

/** Battleship Darts V2: the fleet is a setting. */
export type BattleshipDartsV2Snapshot = SnapshotOf<
  typeof BattleshipDartsV2Config
>;

/** Every config the Battleship Darts engine plays: V1 or V2. */
export type BattleshipDartsEngineConfig = Seated<
  BattleshipDartsSnapshot | BattleshipDartsV2Snapshot
>;

/** Neighbours V1: every rule is locked; the snapshot carries nothing. */
export type NeighboursSnapshot = Record<string, never>;

/** Neighbours V2: the bulls rule. */
export type NeighboursV2Snapshot = SnapshotOf<typeof NeighboursV2Config>;

/** Every config the Neighbours engine plays: V1 or V2. */
export type NeighboursEngineConfig = Seated<
  NeighboursSnapshot | NeighboursV2Snapshot
>;

/** Tennis Darts V1: the match length in sets (best of 1, 3 or 5). */
export type TennisDartsSnapshot = { sets: 1 | 3 | 5 };

/** Tennis Darts V2: the match length and the Ace are settings. */
export type TennisDartsV2Snapshot = SnapshotOf<typeof TennisDartsV2Config>;

/** Every config the Tennis Darts engine plays: V1 or V2. */
export type TennisDartsEngineConfig = Seated<
  TennisDartsSnapshot | TennisDartsV2Snapshot
>;

/** Aces V1: the match length in sets (best of 1, 3 or 5), as Tennis Darts. */
export type AcesSnapshot = TennisDartsSnapshot;

/** Blackjack Darts V1 stores no config. */
export type BlackjackDartsSnapshot = Record<string, never>;

/** Blackjack Darts V2: the round count. */
export type BlackjackDartsV2Snapshot = { rounds: number };

/** Every config the Blackjack Darts engine plays: V1 or V2. */
export type BlackjackDartsEngineConfig = Seated<
  BlackjackDartsSnapshot | BlackjackDartsV2Snapshot
>;

/** Poker Darts V1: the rounds before any sudden-death. */
export type PokerDartsSnapshot = { rounds: number };

/** Indy 500 V1: exactly 500, a pit stop at every 100, both locked. */
export type Indy500Snapshot = { target: 500; pitInterval: 100 };

/** Indy 500 V2: the race and the pit stop target. */
export type Indy500V2Snapshot = SnapshotOf<typeof Indy500V2Config>;

/** Every config the Indy 500 engine plays: V1 or V2. */
export type Indy500EngineConfig = Seated<Indy500Snapshot | Indy500V2Snapshot>;

/** Castle V1: 15 bricks to win and each seat's number, in seat order. */
export type CastleSnapshot = { bricks: 15; seatNumbers: number[] };

/** Castle V2: the bricks and the bull finish are settings. */
export type CastleV2Snapshot = SnapshotOf<typeof CastleV2Config>;

/** Every config the Castle engine plays: V1 or V2. */
export type CastleEngineConfig = Seated<CastleSnapshot | CastleV2Snapshot>;

/** English Cricket V1: ten wickets an innings, runs over a 40 visit total. */
export type EnglishCricketSnapshot = { wickets: 10; runThreshold: 40 };

/** English Cricket V2: the wickets, the run threshold and the end of the second innings are settings. */
export type EnglishCricketV2Snapshot = SnapshotOf<
  typeof EnglishCricketV2Config
>;

/** Every config the English Cricket engine plays: V1 or V2. */
export type EnglishCricketEngineConfig = Seated<
  EnglishCricketSnapshot | EnglishCricketV2Snapshot
>;

/** Hare and Hounds V1: the Hare starts on 20, the Hound on 5 (one step behind). */
export type HareAndHoundsSnapshot = { hareStart: 20; houndStart: 5 };

/** Hare and Hounds V2: the Hound's start and the hits that move a seat on are settings. */
export type HareAndHoundsV2Snapshot = SnapshotOf<typeof HareAndHoundsV2Config>;

/** Every config the Hare and Hounds engine plays: V1 or V2. */
export type HareAndHoundsEngineConfig = Seated<
  HareAndHoundsSnapshot | HareAndHoundsV2Snapshot
>;

/** Football Darts V1: the first seat to 10 goals wins. */
export type FootballDartsSnapshot = { goalsToWin: 10 };

/** Football Darts V2: the goals to win and the dart off the board are settings. */
export type FootballDartsV2Snapshot = SnapshotOf<typeof FootballDartsV2Config>;

/** Every config the Football Darts engine plays: V1 or V2. */
export type FootballDartsEngineConfig = Seated<
  FootballDartsSnapshot | FootballDartsV2Snapshot
>;

/** Warfare V1: ten soldiers an army; the PLAYER seat's army, the other seat holding the other half. */
export type WarfareSnapshot = { soldiers: 10; playerArmy: "TOP" | "BOTTOM" };

/** Warfare V2: the lives and the hits that count are settings. */
export type WarfareV2Snapshot = SnapshotOf<typeof WarfareV2Config>;

/** Every config the Warfare engine plays: V1 or V2. */
export type WarfareEngineConfig = Seated<WarfareSnapshot | WarfareV2Snapshot>;

/** Gold Hunt V1: the round count; target and gold per hit are locked. */
export type GoldHuntSnapshot = { rounds: number; target: 181; goldPerHit: 3 };

/** Gold Hunt V2: V1's fields and the equal-gold rule. */
export type GoldHuntV2Snapshot = SnapshotOf<typeof GoldHuntV2Config>;

/** Every config the Gold Hunt engine plays: V1 or V2. */
export type GoldHuntEngineConfig = Seated<
  GoldHuntSnapshot | GoldHuntV2Snapshot
>;

/** Golf Darts V1: nine holes, locked. */
export type GolfDartsSnapshot = { holes: 9 };

/** Golf Darts V2: the holes and the inner single are settings. */
export type GolfDartsV2Snapshot = SnapshotOf<typeof GolfDartsV2Config>;

/** Every config the Golf Darts engine plays: V1 or V2. */
export type GolfDartsEngineConfig = Seated<
  GolfDartsSnapshot | GolfDartsV2Snapshot
>;

/** Bowling Darts V1: the alley number whose segments score, picked at setup. */
export type BowlingDartsSnapshot = { alleyNumber: number };

/** DOLF V1: twenty holes, locked. */
export type DolfSnapshot = { holes: 20 };

/** DOLF V2: the holes and the bull bonus are settings. */
export type DolfV2Snapshot = SnapshotOf<typeof DolfV2Config>;

/** Every config the DOLF engine plays: V1 or V2. */
export type DolfEngineConfig = Seated<DolfSnapshot | DolfV2Snapshot>;

/** Baseball Darts V1 has nothing to configure — no fields to carry. */
export type BaseballSnapshot = Record<string, never>;

export type BaseballV2ConfigData = z.infer<typeof BaseballV2Config>;

/** Baseball Darts V2: the clock's minutes. */
export type BaseballV2Snapshot = {
  durationType: BaseballV2ConfigData["duration_type"];
  durationValue: BaseballV2ConfigData["duration_value"];
};

/** Killer V1: the lives each seat starts on and each seat's number, in seat order. */
export type KillerSnapshot = {
  lives: KillerConfigData["lives"];
  seatNumbers: KillerConfigData["seat_numbers"];
};

/** Follow the Leader V1: the lives each seat starts on. */
export type FollowTheLeaderSnapshot = {
  lives: FollowTheLeaderConfigData["lives"];
};

/** Follow the Leader V2: the lives, the match rule and the off hand are settings. */
export type FollowTheLeaderV2Snapshot = SnapshotOf<
  typeof FollowTheLeaderV2Config
>;

/** Every config the Follow the Leader engine plays: V1 or V2. */
export type FollowTheLeaderEngineConfig = Seated<
  FollowTheLeaderSnapshot | FollowTheLeaderV2Snapshot
>;

/** Prisoner V1: the darts each seat starts holding. */
export type PrisonerSnapshot = {
  darts: PrisonerConfigData["darts"];
};

/** Prisoner V2: the ring that moves a seat on is a setting. */
export type PrisonerV2Snapshot = SnapshotOf<typeof PrisonerV2Config>;

/** Every config the Prisoner engine plays: V1 or V2. */
export type PrisonerEngineConfig = Seated<
  PrisonerSnapshot | PrisonerV2Snapshot
>;

/** Each ruleset version's snapshot shape, one line per version, a game's versions together. */
type ConfigSnapshotByRuleset = {
  SCORE_TRAINING_V1: ScoreTrainingSnapshot;
  SCORE_TRAINING_V2: ScoreTrainingV2Snapshot;
  BOBS27_V1: Bobs27Snapshot;
  BOBS27_V2: Bobs27Snapshot;
  BOBS27_V3: Bobs27Snapshot;
  SINGLES_V1: SinglesSnapshot;
  SINGLES_V2: SinglesV2Snapshot;
  SINGLES_V3: SinglesV3Snapshot;
  SINGLES_V4: SinglesV4Snapshot;
  SINGLES_V5: SinglesV5Snapshot;
  DOUBLES_TRAINING_V1: DoublesTrainingSnapshot;
  DOUBLES_TRAINING_V2: DoublesTrainingSnapshot;
  DOUBLES_TRAINING_V3: DoublesTrainingSnapshot;
  "501_V1": FiveOhOneSnapshot;
  "501_V2": FiveOhOneV2Snapshot;
  "501_V3": FiveOhOneV3Snapshot;
  TUOD_V1: TuodSnapshot;
  SHANGHAI_V1: ShanghaiSnapshot;
  SHANGHAI_V2: ShanghaiV2Snapshot;
  SHANGHAI_V3: ShanghaiV3Snapshot;
  SHANGHAI_V4: ShanghaiV4Snapshot;
  "121_V1": OneTwentyOneSnapshot;
  "121_V2": OneTwentyOneV2Snapshot;
  "121_V3": OneTwentyOneV3Snapshot;
  AROUND_THE_CLOCK_V1: AroundTheClockSnapshot;
  AROUND_THE_CLOCK_V2: AroundTheClockV2Snapshot;
  AROUND_THE_CLOCK_V3: AroundTheClockV3Snapshot;
  AROUND_THE_CLOCK_V5: AroundTheClockV5Snapshot;
  CRICKET_V1: CricketSnapshot;
  CRICKET_V2: CricketSnapshot;
  CRICKET_V3: MarksTimedSnapshot;
  TACTICS_V1: TacticsSnapshot;
  TACTICS_V2: TacticsSnapshot;
  TACTICS_V3: MarksTimedSnapshot;
  KILLER_V1: KillerSnapshot;
  FOLLOW_THE_LEADER_V1: FollowTheLeaderSnapshot;
  FOLLOW_THE_LEADER_V2: FollowTheLeaderV2Snapshot;
  MICKEY_MOUSE_V1: MickeyMouseSnapshot;
  PRISONER_V1: PrisonerSnapshot;
  PRISONER_V2: PrisonerV2Snapshot;
  FIVES_V1: FivesSnapshot;
  FIVES_V2: FivesV2Snapshot;
  ACE_V1: AceSnapshot;
  ACE_V2: AceV2Snapshot;
  BULL_500_V1: Bull500Snapshot;
  BULL_500_V2: Bull500V2Snapshot;
  BULL_500_V3: Bull500V3Snapshot;
  GOTCHA_V1: GotchaSnapshot;
  GOTCHA_V2: GotchaV2Snapshot;
  INDY_500_V1: Indy500Snapshot;
  INDY_500_V2: Indy500V2Snapshot;
  CASTLE_V1: CastleSnapshot;
  CASTLE_V2: CastleV2Snapshot;
  ENGLISH_CRICKET_V1: EnglishCricketSnapshot;
  ENGLISH_CRICKET_V2: EnglishCricketV2Snapshot;
  HARE_AND_HOUNDS_V1: HareAndHoundsSnapshot;
  HARE_AND_HOUNDS_V2: HareAndHoundsV2Snapshot;
  FOOTBALL_DARTS_V1: FootballDartsSnapshot;
  FOOTBALL_DARTS_V2: FootballDartsV2Snapshot;
  WARFARE_V1: WarfareSnapshot;
  WARFARE_V2: WarfareV2Snapshot;
  GOLD_HUNT_V1: GoldHuntSnapshot;
  GOLD_HUNT_V2: GoldHuntV2Snapshot;
  GOLF_DARTS_V1: GolfDartsSnapshot;
  GOLF_DARTS_V2: GolfDartsV2Snapshot;
  BOWLING_DARTS_V1: BowlingDartsSnapshot;
  DOLF_V1: DolfSnapshot;
  DOLF_V2: DolfV2Snapshot;
  OVERS_V1: OversSnapshot;
  OVERS_V2: OversV2Snapshot;
  KNOCKOUT_V1: KnockoutSnapshot;
  KNOCKOUT_V2: KnockoutV2Snapshot;
  HIGH_AND_LOW_V1: HighAndLowSnapshot;
  HIGH_AND_LOW_V2: HighAndLowV2Snapshot;
  SHOOT_OUT_V1: ShootOutSnapshot;
  SHOOT_OUT_V2: ShootOutV2Snapshot;
  STEEPLECHASE_V1: SteeplechaseSnapshot;
  STEEPLECHASE_V2: SteeplechaseV2Snapshot;
  MULLIGAN_V1: MulliganSnapshot;
  MULLIGAN_V2: MulliganV2Snapshot;
  SCRAM_V1: ScramSnapshot;
  SCRAM_V2: ScramV2Snapshot;
  BINGO_DARTS_V1: BingoDartsSnapshot;
  BINGO_DARTS_V2: BingoDartsV2Snapshot;
  BLACKJACK_DARTS_V1: BlackjackDartsSnapshot;
  BLACKJACK_DARTS_V2: BlackjackDartsV2Snapshot;
  SHOVE_HAPENNY_V1: ShoveHapennySnapshot;
  SHOVE_HAPENNY_V2: ShoveHapennyV2Snapshot;
  NOUGHTS_AND_CROSSES_V1: NoughtsAndCrossesSnapshot;
  NOUGHTS_AND_CROSSES_V2: NoughtsAndCrossesV2Snapshot;
  TENNIS_DARTS_V1: TennisDartsSnapshot;
  TENNIS_DARTS_V2: TennisDartsV2Snapshot;
  ACES_V1: AcesSnapshot;
  BOWLS_DARTS_V1: BowlsDartsSnapshot;
  BOWLS_DARTS_V2: BowlsDartsV2Snapshot;
  LAWN_DARTS_V1: LawnDartsSnapshot;
  LAWN_DARTS_V2: LawnDartsV2Snapshot;
  NEIGHBOURS_V1: NeighboursSnapshot;
  NEIGHBOURS_V2: NeighboursV2Snapshot;
  BATTLESHIP_DARTS_V1: BattleshipDartsSnapshot;
  BATTLESHIP_DARTS_V2: BattleshipDartsV2Snapshot;
  SNOOKER_DARTS_V1: SnookerDartsSnapshot;
  SNOOKER_DARTS_V2: SnookerDartsV2Snapshot;
  POKER_DARTS_V1: PokerDartsSnapshot;
  BASEBALL_V1: BaseballSnapshot;
  BASEBALL_V2: BaseballV2Snapshot;
};

export type ConfigSnapshotFor<K extends RulesetVersionKey> =
  ConfigSnapshotByRuleset[K];

/**
 * One boundary probe: a complete, parseable config plus the label the contract
 * test reports it under.
 */
export type BoundaryProbe<TConfig extends Record<string, unknown>> = {
  readonly label: string;
  readonly config: TConfig;
};

/**
 * Every boundary one refined field must accept and must reject. `accept` and
 * `reject` are both required: a contract that only rejects proves nothing
 * about the values the schema is supposed to let through, and vice versa.
 */
export type RefinedFieldContract<TConfig extends Record<string, unknown>> = {
  readonly field: string;
  readonly accept: readonly BoundaryProbe<TConfig>[];
  readonly reject: readonly BoundaryProbe<TConfig>[];
};

/**
 * A single Zod issue as the contract test reads it — only the path matters,
 * since the test uses it to confirm a rejection was blamed on the field the
 * contract claims to cover rather than on some unrelated part of the config.
 */
export type RefinementIssue = {
  readonly path: readonly PropertyKey[];
};

export type RefinementParseResult =
  | { readonly success: true }
  | {
      readonly success: false;
      readonly error: { readonly issues: readonly RefinementIssue[] };
    };

/**
 * The only capability the contract test needs from a schema. Structural rather
 * than `z.ZodType` so a contract entry cannot smuggle in a loosely typed
 * stand-in that silently accepts everything.
 */
export type ParsableSchema = {
  safeParse(data: unknown): RefinementParseResult;
};

/**
 * One schema's refinement contract. `schemaName` is the export name in
 * `types.ts`; `scripts/check-refinement-coverage.sh` compares the set of names
 * declared here against the set of schemas that actually carry a
 * `.superRefine(`/`.refine(` there, and the contract test asserts `schema` is
 * the very export that name refers to.
 */
export type SchemaRefinementContract<
  TConfig extends Record<string, unknown> = Record<string, unknown>,
> = {
  readonly schemaName: string;
  readonly schema: ParsableSchema;
  readonly fields: readonly RefinedFieldContract<TConfig>[];
};

/** One capture/input mode combination a ruleset version's engine implements. */
export type ModePair = {
  captureModeKey: string;
  inputModeKey: string;
};

/**
 * The capture/input pair an existing session records. Both keys are NULL for a
 * session that captures no darts, which `v_active_sessions` now returns rather
 * than dropping (migration `0033`).
 */
export type SessionModePair = {
  captureModeKey: string | null;
  inputModeKey: string | null;
};

/** One game card on the games page, with the ruleset version that gates it. */
/** The group a game card sits under on the games page. */
export type GameGroupKey =
  | "MATCH"
  | "PRACTICE"
  | "CLASSICS"
  | "SCORE_RACES"
  | "LAST_ONE_STANDING"
  | "CLAIM_THE_BOARD"
  | "SPORTS_NIGHT";

/** The games page's two sections: games one player can start, and games that need two or more. */
export type GameSectionKey = "SOLO_OR_VERSUS" | "GROUP";

/** How many seats a game card's setup can create, and whether one may be DartBot. */
export type PlayerRange = { min: number; max: number; dartbot: boolean };

export type GameCardDescriptor = {
  rulesetVersionKey: RulesetVersionKey;
  /** `game_types.key` the catalog tags API files this card's tags under. */
  gameTypeKey: string;
  group: GameGroupKey;
  href: string;
  title: string;
  caption: string;
};

/**
 * One ordered position in a session's throw rota, as written into the
 * session's configuration snapshot at create time. `sideKey` groups seats:
 * v1 writes exactly one seat per side, and a future 2v2 writes two. Seat
 * order is gameplay-relevant and therefore stored; the ACTIVE seat is derived
 * from the fact log and never stored.
 *
 * `participantTypeKey` is carried so read-time statistics can restrict
 * themselves to the owning player's own turns — a guest's or bot's visits
 * land in the same `turns` table.
 *
 * A discriminated union rather than one flat type (D-C): `dartbot` exists
 * only on the `DARTBOT` branch, so a PLAYER/GUEST seat can never carry it and
 * a DARTBOT seat can never be missing it — the level/seed/levelSource a bot
 * throws with is not optional data once the branch is known.
 */
export type SeatFact =
  | {
      participantRef: string;
      displayName: string;
      sideKey: string;
      participantTypeKey: "PLAYER" | "GUEST";
    }
  | {
      participantRef: string;
      displayName: string;
      sideKey: string;
      participantTypeKey: "DARTBOT";
      dartbot: { level: number; seed: number; levelSource: "MANUAL" };
    };

/**
 * A ruleset config snapshot plus the seats playing it. Seats are composed in
 * after the ruleset's own Zod schema has parsed the config, so no ruleset
 * schema needs a `seats` key it could never receive from a seeded template.
 *
 * The conditional branch is what a ruleset with nothing to configure needs:
 * those snapshots are `Record<string, never>`, and intersecting one with a
 * seat array narrows `seats` to `never` — a type no value can inhabit. The
 * branch drops the empty record instead of intersecting with it.
 */
export type Seated<TConfig> =
  TConfig extends Record<string, never>
    ? { seats: readonly SeatFact[] }
    : TConfig & { seats: readonly SeatFact[] };

/** Any Around the Clock snapshot, seated — the one engine serves every version. */
export type AroundTheClockEngineConfig =
  | Seated<AroundTheClockSnapshot>
  | Seated<AroundTheClockV2Snapshot>
  | Seated<AroundTheClockV3Snapshot>
  | Seated<AroundTheClockV5Snapshot>;

/** Any Cricket snapshot, seated: untimed (V1, V2) or against the clock (V3). */
export type CricketEngineConfig =
  Seated<CricketSnapshot> | Seated<MarksTimedSnapshot>;

/** Any Tactics snapshot, seated: untimed (V1, V2) or against the clock (V3). */
export type TacticsEngineConfig =
  Seated<TacticsSnapshot> | Seated<MarksTimedSnapshot>;
