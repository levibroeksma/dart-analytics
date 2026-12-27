import { z } from "zod";
import {
  AroundTheClockV2Config,
  AroundTheClockV5Config,
  Bull500V2Config,
  Bull500V3Config,
  DoublesTrainingConfig,
  DoublesTrainingV2Config,
  DoublesTrainingV3Config,
  FiveOhOneV2Config,
  FiveOhOneV3Config,
  MulliganConfig,
  MulliganV2Config,
  BingoDartsConfig,
  BingoDartsV2Config,
  OneTwentyOneV2Config,
  OneTwentyOneV3Config,
  ScoreTrainingConfig,
  ScoreTrainingV2Config,
  ShanghaiV3Config,
  ShanghaiV4Config,
  SinglesConfig,
  SinglesV2Config,
  SinglesV3Config,
  SinglesV4Config,
  SinglesV5Config,
  TuodConfig,
} from "./types";
import type { SchemaRefinementContract } from "./types";

type ScoreTrainingInput = z.input<typeof ScoreTrainingConfig>;

const scoreTrainingRoundsBase = {
  duration_type: "ROUNDS",
  duration_value: 1,
  max_darts_per_turn: 3,
  max_visit_score: 180,
} satisfies ScoreTrainingInput;

const scoreTrainingMinutesBase = {
  ...scoreTrainingRoundsBase,
  duration_type: "MINUTES",
  duration_value: 5,
} satisfies ScoreTrainingInput;

/**
 * `ScoreTrainingConfig.duration_value` is bounded conditionally by
 * `duration_type` (ROUNDS 1..100, MINUTES 3..30), which is why it lives in a
 * whole-object `superRefine` instead of `.min()`/`.max()` on the field. That
 * refinement was silently dropped once during a shared-schema consolidation;
 * these probes are what make its absence fail the suite.
 *
 * Known blind spot, stated rather than papered over, and now asymmetric
 * between the two duration types. ROUNDS floor is still unprotected: its
 * refinement floor (1) matches the field-level `.min(1)` exactly, so
 * `duration_value: 0` for ROUNDS is rejected whether or not the refinement's
 * floor survives. Lower that floor and the ROUNDS reject-0 probe keeps
 * passing, same as before. MINUTES floor is different: its refinement floor
 * is 3, strictly above the field-level `.min(1)`, so `duration_value: 2` for
 * MINUTES clears `.min(1)` and is rejected only by the `superRefine`. That
 * makes the `duration_value 2 for MINUTES` reject probe below the first
 * load-bearing floor probe in this contract — weaken or delete the MINUTES
 * floor and it starts parsing successfully, failing the suite. Ceiling probes
 * on both duration types remain load-bearing as before: nothing else bounds
 * the top. A probe proves the schema rejected a value, never which constraint
 * rejected it, so any refinement bound that duplicates a field-level bound
 * (ROUNDS floor 1) stays unprotected on that side.
 */
const scoreTrainingContract: SchemaRefinementContract<ScoreTrainingInput> = {
  schemaName: "ScoreTrainingConfig",
  schema: ScoreTrainingConfig,
  fields: [
    {
      field: "duration_value",
      accept: [
        {
          label: "duration_value 1 for ROUNDS, the floor",
          config: { ...scoreTrainingRoundsBase, duration_value: 1 },
        },
        {
          label: "duration_value 100 for ROUNDS, the ceiling",
          config: { ...scoreTrainingRoundsBase, duration_value: 100 },
        },
      ],
      reject: [
        {
          label: "duration_value 0 for ROUNDS, one below the floor",
          config: { ...scoreTrainingRoundsBase, duration_value: 0 },
        },
        {
          label: "duration_value 101 for ROUNDS, one past the ceiling",
          config: { ...scoreTrainingRoundsBase, duration_value: 101 },
        },
      ],
    },
    {
      field: "duration_value",
      accept: [
        {
          label: "duration_value 3 for MINUTES, the floor",
          config: { ...scoreTrainingMinutesBase, duration_value: 3 },
        },
        {
          label: "duration_value 30 for MINUTES, the ceiling",
          config: { ...scoreTrainingMinutesBase, duration_value: 30 },
        },
      ],
      reject: [
        {
          label: "duration_value 2 for MINUTES, one below the floor",
          config: { ...scoreTrainingMinutesBase, duration_value: 2 },
        },
        {
          label: "duration_value 31 for MINUTES, one past the ceiling",
          config: { ...scoreTrainingMinutesBase, duration_value: 31 },
        },
      ],
    },
  ],
};

type ScoreTrainingV2Input = z.input<typeof ScoreTrainingV2Config>;

const scoreTrainingV2Base = {
  variant: "STANDARD",
  target_score: null,
} satisfies Partial<ScoreTrainingV2Input>;

/** A `SCORE_TRAINING_V1` probe with V2's required fields at their defaults. */
function withScoreTrainingV2Base(probe: {
  label: string;
  config: ScoreTrainingInput;
}): { label: string; config: ScoreTrainingV2Input } {
  return {
    label: probe.label,
    config: { ...scoreTrainingV2Base, ...probe.config },
  };
}

const streakBase = {
  ...scoreTrainingV2Base,
  ...scoreTrainingRoundsBase,
  variant: "STREAK",
  duration_value: 20,
} satisfies ScoreTrainingV2Input;

const upDownBase = {
  ...scoreTrainingV2Base,
  ...scoreTrainingRoundsBase,
  variant: "UP_DOWN",
  duration_value: 10,
} satisfies ScoreTrainingV2Input;

/** V1's duration bounds, plus what each variant asks of the length and target. */
const scoreTrainingV2Contract: SchemaRefinementContract<ScoreTrainingV2Input> =
  {
    schemaName: "ScoreTrainingV2Config",
    schema: ScoreTrainingV2Config,
    fields: [
      ...scoreTrainingContract.fields.map(({ field, accept, reject }) => ({
        field,
        accept: accept.map(withScoreTrainingV2Base),
        reject: reject.map(withScoreTrainingV2Base),
      })),
      {
        field: "duration_type",
        accept: [
          {
            label: "MINUTES for STANDARD",
            config: { ...scoreTrainingV2Base, ...scoreTrainingMinutesBase },
          },
        ],
        reject: [
          {
            label: "MINUTES for EAGLES_EYE, a visit-count variant",
            config: {
              ...scoreTrainingV2Base,
              ...scoreTrainingMinutesBase,
              variant: "EAGLES_EYE",
            },
          },
        ],
      },
      {
        field: "duration_value",
        accept: [
          { label: "20 visits for STREAK", config: streakBase },
          { label: "an even count for UP_DOWN", config: upDownBase },
        ],
        reject: [
          {
            label: "19 visits for STREAK",
            config: { ...streakBase, duration_value: 19 },
          },
          {
            label: "an odd count for UP_DOWN",
            config: { ...upDownBase, duration_value: 9 },
          },
        ],
      },
      {
        field: "target_score",
        accept: [{ label: "no target for UP_DOWN", config: upDownBase }],
        reject: [
          {
            label: "a target for UP_DOWN",
            config: { ...upDownBase, target_score: 100 },
          },
        ],
      },
    ],
  };

type SinglesInput = z.input<typeof SinglesConfig>;
type DoublesTrainingInput = z.input<typeof DoublesTrainingConfig>;
type DoublesTrainingV2Input = z.input<typeof DoublesTrainingV2Config>;
type DoublesTrainingV3Input = z.input<typeof DoublesTrainingV3Config>;

const ASCENDING_TARGET_ORDER = [
  1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 25,
];

const singlesBase = {
  order_mode: "LOW_TO_HIGH",
  difficulty: "EASY",
  points_single: 1,
  points_double: 2,
  points_treble: 3,
} satisfies Omit<SinglesInput, "target_order">;

/**
 * The "wrong length" reject probe is not superRefine-exclusive — the
 * field-level `.length(21)` already rejects it on its own, same blind spot
 * `scoreTrainingContract`'s own comment documents for its ROUNDS floor. The
 * "duplicate value" probe is the load-bearing one: it is exactly length 21,
 * so only the superRefine's uniqueness check can reject it.
 */
const singlesTrainingContract: SchemaRefinementContract<SinglesInput> = {
  schemaName: "SinglesConfig",
  schema: SinglesConfig,
  fields: [
    {
      field: "target_order",
      accept: [
        {
          label: "a valid permutation of 1..20 and 25",
          config: { ...singlesBase, target_order: ASCENDING_TARGET_ORDER },
        },
      ],
      reject: [
        {
          label:
            "a duplicate value (two 1s, missing 2) — load-bearing, length stays 21",
          config: {
            ...singlesBase,
            target_order: [
              1, 1, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19,
              20, 25,
            ],
          },
        },
        {
          label: "wrong length (20 entries, missing BULL)",
          config: {
            ...singlesBase,
            target_order: [
              1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19,
              20,
            ],
          },
        },
      ],
    },
  ],
};

type SinglesV2Input = z.input<typeof SinglesV2Config>;

const singlesV2Base = {
  order_mode: "LOW_TO_HIGH",
  difficulty: "EASY",
  points_single: 1,
  points_double: 2,
  points_treble: 3,
} satisfies Omit<SinglesV2Input, "target_order">;

/**
 * Mirrors `singlesTrainingContract` exactly — `SinglesV2Config` re-declares
 * the identical `target_order` `superRefine` (Zod schemas don't compose a
 * diff), so the same two probes apply verbatim.
 */
const singlesTrainingV2Contract: SchemaRefinementContract<SinglesV2Input> = {
  schemaName: "SinglesV2Config",
  schema: SinglesV2Config,
  fields: [
    {
      field: "target_order",
      accept: [
        {
          label: "a valid permutation of 1..20 and 25",
          config: { ...singlesV2Base, target_order: ASCENDING_TARGET_ORDER },
        },
      ],
      reject: [
        {
          label:
            "a duplicate value (two 1s, missing 2) — load-bearing, length stays 21",
          config: {
            ...singlesV2Base,
            target_order: [
              1, 1, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19,
              20, 25,
            ],
          },
        },
        {
          label: "wrong length (20 entries, missing BULL)",
          config: {
            ...singlesV2Base,
            target_order: [
              1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19,
              20,
            ],
          },
        },
      ],
    },
  ],
};

type SinglesV3Input = z.input<typeof SinglesV3Config>;

const singlesV3Base = {
  order_mode: "LOW_TO_HIGH",
  difficulty: "EASY",
  scoring_mode: "STANDARD",
  points_single: 1,
  points_double: 2,
  points_treble: 3,
} satisfies Omit<SinglesV3Input, "target_order">;

/**
 * Mirrors `singlesTrainingV2Contract` exactly — `SinglesV3Config`
 * re-declares the identical `target_order` `superRefine` (Zod schemas
 * don't compose a diff), so the same two probes apply verbatim.
 */
const singlesTrainingV3Contract: SchemaRefinementContract<SinglesV3Input> = {
  schemaName: "SinglesV3Config",
  schema: SinglesV3Config,
  fields: [
    {
      field: "target_order",
      accept: [
        {
          label: "a valid permutation of 1..20 and 25",
          config: { ...singlesV3Base, target_order: ASCENDING_TARGET_ORDER },
        },
      ],
      reject: [
        {
          label:
            "a duplicate value (two 1s, missing 2) — load-bearing, length stays 21",
          config: {
            ...singlesV3Base,
            target_order: [
              1, 1, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19,
              20, 25,
            ],
          },
        },
        {
          label: "wrong length (20 entries, missing BULL)",
          config: {
            ...singlesV3Base,
            target_order: [
              1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19,
              20,
            ],
          },
        },
      ],
    },
  ],
};

type SinglesV4Input = z.input<typeof SinglesV4Config>;

const NUMBER_TARGET_ORDER = ASCENDING_TARGET_ORDER.filter(
  (target) => target !== 25,
);

const singlesV4Base = {
  ...singlesV3Base,
  target_set: "NUMBERS_ONLY",
  target_order: NUMBER_TARGET_ORDER,
} satisfies SinglesV4Input;

/** Probes `target_order` against each `target_set`, and `ONE_EIGHTY` against the bull. */
const singlesTrainingV4Contract: SchemaRefinementContract<SinglesV4Input> = {
  schemaName: "SinglesV4Config",
  schema: SinglesV4Config,
  fields: [
    {
      field: "target_order",
      accept: [
        { label: "1..20 under NUMBERS_ONLY", config: singlesV4Base },
        {
          label: "1..20 and 25 under NUMBERS_AND_BULL",
          config: {
            ...singlesV4Base,
            target_set: "NUMBERS_AND_BULL",
            target_order: ASCENDING_TARGET_ORDER,
          },
        },
      ],
      reject: [
        {
          label: "a bull in place of 20 under NUMBERS_ONLY",
          config: {
            ...singlesV4Base,
            target_order: [...NUMBER_TARGET_ORDER.slice(0, 19), 25],
          },
        },
        {
          label: "a missing bull under NUMBERS_AND_BULL",
          config: { ...singlesV4Base, target_set: "NUMBERS_AND_BULL" },
        },
      ],
    },
    {
      field: "scoring_mode",
      accept: [
        {
          label: "ONE_EIGHTY under NUMBERS_ONLY",
          config: { ...singlesV4Base, scoring_mode: "ONE_EIGHTY" },
        },
      ],
      reject: [
        {
          label: "ONE_EIGHTY with the bull in the target set",
          config: {
            ...singlesV4Base,
            target_set: "NUMBERS_AND_BULL",
            target_order: ASCENDING_TARGET_ORDER,
            scoring_mode: "ONE_EIGHTY",
          },
        },
      ],
    },
  ],
};

type SinglesV5Input = z.input<typeof SinglesV5Config>;

const inSinglesV5 = ({
  label,
  config,
}: {
  label: string;
  config: SinglesV4Input;
}): { label: string; config: SinglesV5Input } => ({
  label,
  config: { ...config, duration_type: "MINUTES", duration_value: 10 },
});

/** V5 keeps V4's refinement, so it answers V4's own probes. */
const singlesTrainingV5Contract: SchemaRefinementContract<SinglesV5Input> = {
  schemaName: "SinglesV5Config",
  schema: SinglesV5Config,
  fields: singlesTrainingV4Contract.fields.map(({ field, accept, reject }) => ({
    field,
    accept: accept.map(inSinglesV5),
    reject: reject.map(inSinglesV5),
  })),
};

type ShanghaiV3Input = z.input<typeof ShanghaiV3Config>;

const shanghaiV3Base = {
  difficulty: "NORMAL",
  range_start: 1,
  range_end: 20,
  instant_win: true,
} satisfies ShanghaiV3Input;

/**
 * `ShanghaiV3Config` bounds `range_start` against `range_end` in a
 * whole-object `refine`; the field-level `.min(1).max(20)` cannot see the
 * other field, so only the refinement rejects an inverted range.
 */
const shanghaiV3Contract: SchemaRefinementContract<ShanghaiV3Input> = {
  schemaName: "ShanghaiV3Config",
  schema: ShanghaiV3Config,
  fields: [
    {
      field: "range_start",
      accept: [
        {
          label: "a single-round range, start equal to end",
          config: { ...shanghaiV3Base, range_start: 13, range_end: 13 },
        },
        {
          label: "the full board, 1 to 20",
          config: shanghaiV3Base,
        },
      ],
      reject: [
        {
          label: "start one past end — load-bearing, both fields in bounds",
          config: { ...shanghaiV3Base, range_start: 14, range_end: 13 },
        },
      ],
    },
  ],
};

type ShanghaiV4Input = z.input<typeof ShanghaiV4Config>;

const shanghaiV4Base = {
  ...shanghaiV3Base,
  duration_type: "UNTIMED",
  duration_value: null,
} satisfies ShanghaiV4Input;

const shanghaiV4Minutes = (duration_value: number | null): ShanghaiV4Input => ({
  ...shanghaiV4Base,
  instant_win: false,
  duration_type: "MINUTES",
  duration_value,
});

/**
 * `ShanghaiV4Config` re-declares V3's range order and adds two rules of the
 * clock: minutes only when timed, and no instant win when timed.
 */
const shanghaiV4Contract: SchemaRefinementContract<ShanghaiV4Input> = {
  schemaName: "ShanghaiV4Config",
  schema: ShanghaiV4Config,
  fields: [
    {
      field: "range_start",
      accept: [
        {
          label: "a single-round range, start equal to end",
          config: { ...shanghaiV4Base, range_start: 13, range_end: 13 },
        },
      ],
      reject: [
        {
          label: "start one past end — load-bearing, both fields in bounds",
          config: { ...shanghaiV4Base, range_start: 14, range_end: 13 },
        },
      ],
    },
    {
      field: "duration_value",
      accept: [
        { label: "UNTIMED with null", config: shanghaiV4Base },
        { label: "3 minutes, the floor", config: shanghaiV4Minutes(3) },
        { label: "30 minutes, the ceiling", config: shanghaiV4Minutes(30) },
      ],
      reject: [
        {
          label: "UNTIMED with minutes",
          config: { ...shanghaiV4Base, duration_value: 10 },
        },
        { label: "2 minutes, below the floor", config: shanghaiV4Minutes(2) },
        {
          label: "31 minutes, over the ceiling",
          config: shanghaiV4Minutes(31),
        },
        { label: "MINUTES with null", config: shanghaiV4Minutes(null) },
      ],
    },
    {
      field: "instant_win",
      accept: [
        { label: "instant win untimed", config: shanghaiV4Base },
        { label: "score-only timed", config: shanghaiV4Minutes(10) },
      ],
      reject: [
        {
          label: "instant win on the clock",
          config: { ...shanghaiV4Minutes(10), instant_win: true },
        },
      ],
    },
  ],
};

/** The `target_order` contract of a Doubles Training schema: a permutation of 1..20 and 25. */
function doublesOrderContract<TInput extends { target_order: number[] }>(
  subject: Pick<SchemaRefinementContract<TInput>, "schemaName" | "schema">,
  base: Omit<TInput, "target_order">,
): SchemaRefinementContract<TInput> {
  const withOrder = (target_order: number[]) =>
    ({ ...base, target_order }) as TInput;
  return {
    ...subject,
    fields: [
      {
        field: "target_order",
        accept: [
          {
            label: "a valid permutation of 1..20 and 25",
            config: withOrder(ASCENDING_TARGET_ORDER),
          },
        ],
        reject: [
          {
            label:
              "a duplicate value (two 1s, missing 2) — load-bearing, length stays 21",
            config: withOrder([1, 1, ...ASCENDING_TARGET_ORDER.slice(2)]),
          },
          {
            label: "wrong length (20 entries, missing BULL)",
            config: withOrder(ASCENDING_TARGET_ORDER.slice(0, 20)),
          },
        ],
      },
    ],
  };
}

const doublesTrainingContract = doublesOrderContract<DoublesTrainingInput>(
  { schemaName: "DoublesTrainingConfig", schema: DoublesTrainingConfig },
  { mode: "EASY", order_mode: "LOW_TO_HIGH" },
);

const doublesTrainingV2Contract = doublesOrderContract<DoublesTrainingV2Input>(
  { schemaName: "DoublesTrainingV2Config", schema: DoublesTrainingV2Config },
  { mode: "CHALLENGE", order_mode: "LOW_TO_HIGH" },
);

const doublesTrainingV3Contract = doublesOrderContract<DoublesTrainingV3Input>(
  { schemaName: "DoublesTrainingV3Config", schema: DoublesTrainingV3Config },
  {
    mode: "HARD",
    order_mode: "LOW_TO_HIGH",
    duration_type: "MINUTES",
    duration_value: 10,
  },
);

type OneTwentyOneV2Input = z.input<typeof OneTwentyOneV2Config>;

/**
 * `OneTwentyOneV2Config.duration_value` is bounded conditionally by
 * `duration_type` — omitted entirely for TARGET, 1..50 for ROUNDS, 3..30 for
 * MINUTES — which is why it lives in a whole-object `superRefine` rather than
 * `.min()`/`.max()` on the field alone. Ceiling and floor probes on both
 * ROUNDS and MINUTES are load-bearing: nothing else in the schema bounds
 * them. The TARGET-must-omit-`duration_value` rule is exercised via its own
 * `duration_type` field entry below, since it is not a bound on
 * `duration_value`'s own range.
 */
const oneTwentyOneV2Contract: SchemaRefinementContract<OneTwentyOneV2Input> = {
  schemaName: "OneTwentyOneV2Config",
  schema: OneTwentyOneV2Config,
  fields: [
    {
      field: "duration_value",
      accept: [
        {
          label: "TARGET with no duration_value",
          config: { duration_type: "TARGET" },
        },
      ],
      reject: [
        {
          label: "TARGET carrying a duration_value",
          config: { duration_type: "TARGET", duration_value: 10 },
        },
      ],
    },
    {
      field: "duration_value",
      accept: [
        {
          label: "duration_value 1 for ROUNDS, the floor",
          config: { duration_type: "ROUNDS", duration_value: 1 },
        },
        {
          label: "duration_value 50 for ROUNDS, the ceiling",
          config: { duration_type: "ROUNDS", duration_value: 50 },
        },
      ],
      reject: [
        {
          label: "duration_value 0 for ROUNDS, one below the floor",
          config: { duration_type: "ROUNDS", duration_value: 0 },
        },
        {
          label: "duration_value 51 for ROUNDS, one past the ceiling",
          config: { duration_type: "ROUNDS", duration_value: 51 },
        },
      ],
    },
    {
      field: "duration_value",
      accept: [
        {
          label: "duration_value 3 for MINUTES, the floor",
          config: { duration_type: "MINUTES", duration_value: 3 },
        },
        {
          label: "duration_value 30 for MINUTES, the ceiling",
          config: { duration_type: "MINUTES", duration_value: 30 },
        },
      ],
      reject: [
        {
          label: "duration_value 2 for MINUTES, one below the floor",
          config: { duration_type: "MINUTES", duration_value: 2 },
        },
        {
          label: "duration_value 31 for MINUTES, one past the ceiling",
          config: { duration_type: "MINUTES", duration_value: 31 },
        },
      ],
    },
  ],
};

type OneTwentyOneV3Input = z.input<typeof OneTwentyOneV3Config>;

const oneTwentyOneV3Base = {
  dart_budget: 9,
  fail_rule: "EASY",
  safehouse: false,
} satisfies Partial<OneTwentyOneV3Input>;

/** A `121_V2` probe with V3's required fields added. */
function withOneTwentyOneV3Base(probe: {
  label: string;
  config: OneTwentyOneV2Input;
}): { label: string; config: OneTwentyOneV3Input } {
  return {
    label: probe.label,
    config: { ...oneTwentyOneV3Base, ...probe.config },
  };
}

/** `OneTwentyOneV3Config` bounds `duration_value` exactly as V2 does, so it probes V2's cases; its other fields are enumerable. */
const oneTwentyOneV3Contract: SchemaRefinementContract<OneTwentyOneV3Input> = {
  schemaName: "OneTwentyOneV3Config",
  schema: OneTwentyOneV3Config,
  fields: oneTwentyOneV2Contract.fields.map(({ field, accept, reject }) => ({
    field,
    accept: accept.map(withOneTwentyOneV3Base),
    reject: reject.map(withOneTwentyOneV3Base),
  })),
};

type TuodInput = z.input<typeof TuodConfig>;

const tuodBase = {
  starting_target: 41,
  finish_bonus: 10,
  miss_penalty: 1,
  duration_type: "ROUNDS",
  duration_value: 1,
  max_darts_per_turn: 3,
} satisfies TuodInput;

const tuodMinutesBase = {
  ...tuodBase,
  duration_type: "MINUTES",
  duration_value: 5,
} satisfies TuodInput;

/**
 * `TuodConfig.duration_value` is bounded conditionally by `duration_type` —
 * identical to `ScoreTrainingConfig`'s own bound (ROUNDS 1..100, MINUTES
 * 3..30) — which is why it lives in a whole-object `superRefine` instead of
 * `.min()`/`.max()` on the field alone.
 *
 * Same blind spot as `scoreTrainingContract`: ROUNDS floor (1) duplicates the
 * field-level `.min(1)`, so `duration_value: 0` for ROUNDS is rejected either
 * way and that reject probe is not load-bearing on its own. MINUTES floor (3)
 * is strictly above `.min(1)`, so `duration_value: 2` for MINUTES clears
 * `.min(1)` and is rejected only by this `superRefine` — that probe is the
 * first genuinely load-bearing floor probe in this contract. Ceiling probes
 * on both duration types are load-bearing: nothing else bounds the top.
 */
const tuodContract: SchemaRefinementContract<TuodInput> = {
  schemaName: "TuodConfig",
  schema: TuodConfig,
  fields: [
    {
      field: "duration_value",
      accept: [
        {
          label: "duration_value 1 for ROUNDS, the floor",
          config: { ...tuodBase, duration_value: 1 },
        },
        {
          label: "duration_value 100 for ROUNDS, the ceiling",
          config: { ...tuodBase, duration_value: 100 },
        },
      ],
      reject: [
        {
          label: "duration_value 0 for ROUNDS, one below the floor",
          config: { ...tuodBase, duration_value: 0 },
        },
        {
          label: "duration_value 101 for ROUNDS, one past the ceiling",
          config: { ...tuodBase, duration_value: 101 },
        },
      ],
    },
    {
      field: "duration_value",
      accept: [
        {
          label: "duration_value 3 for MINUTES, the floor",
          config: { ...tuodMinutesBase, duration_value: 3 },
        },
        {
          label: "duration_value 30 for MINUTES, the ceiling",
          config: { ...tuodMinutesBase, duration_value: 30 },
        },
      ],
      reject: [
        {
          label: "duration_value 2 for MINUTES, one below the floor",
          config: { ...tuodMinutesBase, duration_value: 2 },
        },
        {
          label: "duration_value 31 for MINUTES, one past the ceiling",
          config: { ...tuodMinutesBase, duration_value: 31 },
        },
      ],
    },
  ],
};

/**
 * Every schema in `types.ts` that carries a `.superRefine(`/`.refine(`, with
 * the boundaries each refined field must accept and reject. Adding a
 * refinement without a matching entry here fails
 * `scripts/check-refinement-coverage.sh`.
 */
type AroundTheClockV2Input = z.input<typeof AroundTheClockV2Config>;

const aroundTheClockV2Base = {
  path_direction: "LOW_TO_HIGH",
  odds_first: false,
  segment_rule: "ANY",
  difficulty: "EASY",
  duration_type: "UNTIMED",
  duration_value: null,
} satisfies AroundTheClockV2Input;

type OptionalMinutes = {
  duration_type: "UNTIMED" | "MINUTES";
  duration_value: number | null;
};

/**
 * The probes of a `duration_value` bounded conditionally by `duration_type`:
 * null for UNTIMED, 3..30 for MINUTES. `base` is the ruleset's untimed config.
 */
function optionalMinutesField<T extends OptionalMinutes>(
  base: T,
): SchemaRefinementContract<T>["fields"][number] {
  const minutes = (value: number | null): T => ({
    ...base,
    duration_type: "MINUTES",
    duration_value: value,
  });
  return {
    field: "duration_value",
    accept: [
      { label: "UNTIMED with null", config: base },
      {
        label: "duration_value 3 for MINUTES, the floor",
        config: minutes(3),
      },
      {
        label: "duration_value 30 for MINUTES, the ceiling",
        config: minutes(30),
      },
    ],
    reject: [
      {
        label: "UNTIMED carrying a duration_value",
        config: { ...base, duration_value: 10 },
      },
      {
        label: "duration_value 2 for MINUTES, one below the floor",
        config: minutes(2),
      },
      {
        label: "duration_value 31 for MINUTES, one past the ceiling",
        config: minutes(31),
      },
      { label: "MINUTES with null", config: minutes(null) },
    ],
  };
}

/**
 * `AroundTheClockV2Config.duration_value` is bounded conditionally by
 * `duration_type` — null for UNTIMED, 3..30 for MINUTES — which is why it
 * lives in a whole-object `superRefine`. Every probe is load-bearing: the
 * field itself is only `.int().nullable()`.
 */
const aroundTheClockV2Contract: SchemaRefinementContract<AroundTheClockV2Input> =
  {
    schemaName: "AroundTheClockV2Config",
    schema: AroundTheClockV2Config,
    fields: [optionalMinutesField<AroundTheClockV2Input>(aroundTheClockV2Base)],
  };

type Bull500V2Input = z.input<typeof Bull500V2Config>;

/** `Bull500V2Config` bounds its optional clock the way Around the Clock V2 does. */
const bull500V2Contract: SchemaRefinementContract<Bull500V2Input> = {
  schemaName: "Bull500V2Config",
  schema: Bull500V2Config,
  fields: [
    optionalMinutesField<Bull500V2Input>({
      target: 500,
      live_number: 20,
      duration_type: "UNTIMED",
      duration_value: null,
    }),
  ],
};

type Bull500V3Input = z.input<typeof Bull500V3Config>;

/** V3 keeps V2's optional clock beside its chosen target and live number. */
const bull500V3Contract: SchemaRefinementContract<Bull500V3Input> = {
  schemaName: "Bull500V3Config",
  schema: Bull500V3Config,
  fields: [
    optionalMinutesField<Bull500V3Input>({
      target: 300,
      live_number: "19_20",
      duration_type: "UNTIMED",
      duration_value: null,
    }),
  ],
};

type AroundTheClockV5Input = z.input<typeof AroundTheClockV5Config>;

const aroundTheClockV5Base = {
  ...aroundTheClockV2Base,
  variant: "CLOCK",
  on_fail: "STEP_BACK",
  lives: null,
  bed_rule: null,
  course: null,
} satisfies AroundTheClockV5Input;

const clockV5With = (
  over: Partial<AroundTheClockV5Input>,
): AroundTheClockV5Input => ({ ...aroundTheClockV5Base, ...over });

const rallyCourse = (
  length: number,
): NonNullable<AroundTheClockV5Input["course"]> =>
  Array.from({ length }, () => ({ number: 20, hits: 1 }));

const bedV5With = (over: Partial<AroundTheClockV5Input>) =>
  clockV5With({ variant: "THREE_IN_A_BED", bed_rule: "WEDGE", ...over });

const minutesV5 = { duration_type: "MINUTES", duration_value: 10 } as const;

/**
 * `AroundTheClockV5Config` refines which settings combine: a variant fixes
 * every clock-only field, `bed_rule` and `course` belong to one variant each,
 * and the fail rules need a run they can end.
 */
const aroundTheClockV5Contract: SchemaRefinementContract<AroundTheClockV5Input> =
  {
    schemaName: "AroundTheClockV5Config",
    schema: AroundTheClockV5Config,
    fields: [
      {
        field: "duration_value",
        accept: [
          { label: "UNTIMED with null", config: aroundTheClockV5Base },
          {
            label: "duration_value 3 for MINUTES, the floor",
            config: clockV5With({ ...minutesV5, duration_value: 3 }),
          },
          {
            label: "duration_value 30 for MINUTES, the ceiling",
            config: clockV5With({ ...minutesV5, duration_value: 30 }),
          },
        ],
        reject: [
          {
            label: "UNTIMED carrying a duration_value",
            config: clockV5With({ duration_value: 10 }),
          },
          {
            label: "duration_value 2 for MINUTES, one below the floor",
            config: clockV5With({ ...minutesV5, duration_value: 2 }),
          },
          {
            label: "duration_value 31 for MINUTES, one past the ceiling",
            config: clockV5With({ ...minutesV5, duration_value: 31 }),
          },
        ],
      },
      {
        field: "path_direction",
        accept: [
          {
            label: "clockwise on the clock",
            config: clockV5With({ path_direction: "CLOCKWISE" }),
          },
        ],
        reject: [
          {
            label: "a path under Three in a Bed",
            config: bedV5With({ path_direction: "HIGH_TO_LOW" }),
          },
        ],
      },
      {
        field: "odds_first",
        accept: [
          {
            label: "odds first, high to low",
            config: clockV5With({
              odds_first: true,
              path_direction: "HIGH_TO_LOW",
            }),
          },
        ],
        reject: [
          {
            label: "odds first round the board",
            config: clockV5With({
              odds_first: true,
              path_direction: "CLOCKWISE",
            }),
          },
          {
            label: "odds first under Three in a Bed",
            config: bedV5With({ odds_first: true }),
          },
        ],
      },
      {
        field: "segment_rule",
        accept: [
          {
            label: "trebles on a timed Pro clock",
            config: clockV5With({
              ...minutesV5,
              segment_rule: "TREBLES",
              difficulty: "PRO",
            }),
          },
        ],
        reject: [
          {
            label: "a segment lock under Three in a Bed",
            config: bedV5With({ segment_rule: "DOUBLES" }),
          },
        ],
      },
      {
        field: "difficulty",
        accept: [
          {
            label: "Pro on the clock",
            config: clockV5With({ difficulty: "PRO" }),
          },
        ],
        reject: [
          {
            label: "a difficulty under Three in a Bed",
            config: bedV5With({ difficulty: "PRO" }),
          },
        ],
      },
      {
        field: "on_fail",
        accept: [
          {
            label: "game over with Intermediate",
            config: clockV5With({
              on_fail: "GAME_OVER",
              difficulty: "INTERMEDIATE",
            }),
          },
        ],
        reject: [
          {
            label: "game over with Easy",
            config: clockV5With({ on_fail: "GAME_OVER" }),
          },
          {
            label: "game over on a timed run",
            config: clockV5With({
              ...minutesV5,
              on_fail: "GAME_OVER",
              difficulty: "HARD",
            }),
          },
        ],
      },
      {
        field: "lives",
        accept: [
          { label: "three lives on Easy", config: clockV5With({ lives: 3 }) },
        ],
        reject: [
          {
            label: "lives with Hard",
            config: clockV5With({ lives: 3, difficulty: "HARD" }),
          },
          {
            label: "lives on a timed run",
            config: clockV5With({ ...minutesV5, lives: 3 }),
          },
          {
            label: "lives under Three in a Bed",
            config: bedV5With({ lives: 3 }),
          },
        ],
      },
      {
        field: "duration_type",
        accept: [
          { label: "a timed clock", config: clockV5With({ ...minutesV5 }) },
        ],
        reject: [
          {
            label: "a timed Three in a Bed",
            config: bedV5With({ ...minutesV5 }),
          },
        ],
      },
      {
        field: "bed_rule",
        accept: [
          {
            label: "a strict bed",
            config: bedV5With({ bed_rule: "STRICT" }),
          },
        ],
        reject: [
          {
            label: "a bed rule on the clock",
            config: clockV5With({ bed_rule: "WEDGE" }),
          },
          {
            label: "Three in a Bed without a bed rule",
            config: bedV5With({ bed_rule: null }),
          },
        ],
      },
      {
        field: "course",
        accept: [
          {
            label: "a course of 5 segments, the floor",
            config: clockV5With({
              variant: "CAR_RALLY",
              course: rallyCourse(5),
            }),
          },
          {
            label: "a course of 20 segments, the ceiling",
            config: clockV5With({
              variant: "CAR_RALLY",
              course: rallyCourse(20),
            }),
          },
        ],
        reject: [
          {
            label: "Car Rally without a course",
            config: clockV5With({ variant: "CAR_RALLY" }),
          },
          {
            label: "a course on Chase the Dragon",
            config: clockV5With({
              variant: "CHASE_THE_DRAGON",
              course: rallyCourse(5),
            }),
          },
        ],
      },
    ],
  };

type FiveOhOneV2Input = z.input<typeof FiveOhOneV2Config>;

const fiveOhOneV2Base = {
  starting_score: 501,
  check_in: "STRAIGHT_IN",
  check_out: "DOUBLE_OUT",
  max_darts_per_turn: 3,
  max_visit_score: 180,
  legs: { mode: "FIRST_TO", count: 3 },
  sets: null,
  win_by_two: null,
} satisfies FiveOhOneV2Input;

/**
 * `FiveOhOneV2Config` refines four cross-field rules in one `superRefine`:
 * best-of counts are odd, `win_by_two.cap` is at least the leg target, and
 * deciding-set scope needs sets. Each rejection is blamed on the field it
 * breaks, so the probes name the field the rule protects.
 */
const fiveOhOneV2Contract: SchemaRefinementContract<FiveOhOneV2Input> = {
  schemaName: "FiveOhOneV2Config",
  schema: FiveOhOneV2Config,
  fields: [
    {
      field: "legs",
      accept: [
        {
          label: "best of 5 legs",
          config: { ...fiveOhOneV2Base, legs: { mode: "BEST_OF", count: 5 } },
        },
      ],
      reject: [
        {
          label: "best of 4 legs, an even count",
          config: { ...fiveOhOneV2Base, legs: { mode: "BEST_OF", count: 4 } },
        },
      ],
    },
    {
      field: "sets",
      accept: [
        {
          label: "best of 3 sets",
          config: {
            ...fiveOhOneV2Base,
            sets: { mode: "BEST_OF", count: 3 },
          },
        },
      ],
      reject: [
        {
          label: "best of 2 sets, an even count",
          config: {
            ...fiveOhOneV2Base,
            sets: { mode: "BEST_OF", count: 2 },
          },
        },
      ],
    },
    {
      field: "win_by_two",
      accept: [
        {
          label: "cap equal to the first-to-3 leg target",
          config: {
            ...fiveOhOneV2Base,
            win_by_two: { cap: 3, scope: "EVERY_SET" },
          },
        },
      ],
      reject: [
        {
          label: "cap 2 below the first-to-3 leg target",
          config: {
            ...fiveOhOneV2Base,
            win_by_two: { cap: 2, scope: "EVERY_SET" },
          },
        },
        {
          label: "deciding-set scope without sets",
          config: {
            ...fiveOhOneV2Base,
            win_by_two: { cap: 5, scope: "DECIDING_SET" },
          },
        },
      ],
    },
  ],
};

type FiveOhOneV3Input = z.input<typeof FiveOhOneV3Config>;

const fiveOhOneV3Base = {
  ...fiveOhOneV2Base,
  duration_type: "MATCH",
  duration_value: null,
} satisfies FiveOhOneV3Input;

const fiveOhOneSpeedBase = {
  ...fiveOhOneV3Base,
  duration_type: "MINUTES",
  duration_value: 10,
  legs: null,
} satisfies FiveOhOneV3Input;

/** `FiveOhOneV3Config` adds the match-or-clock rules to the V2 match-format rules. */
const fiveOhOneV3Contract: SchemaRefinementContract<FiveOhOneV3Input> = {
  schemaName: "FiveOhOneV3Config",
  schema: FiveOhOneV3Config,
  fields: [
    {
      field: "duration_value",
      accept: [
        {
          label: "a 30-minute clock",
          config: { ...fiveOhOneSpeedBase, duration_value: 30 },
        },
      ],
      reject: [
        {
          label: "a 31-minute clock",
          config: { ...fiveOhOneSpeedBase, duration_value: 31 },
        },
        {
          label: "a match with minutes",
          config: { ...fiveOhOneV3Base, duration_value: 10 },
        },
      ],
    },
    {
      field: "legs",
      accept: [{ label: "a match with legs", config: fiveOhOneV3Base }],
      reject: [
        {
          label: "a match without legs",
          config: { ...fiveOhOneV3Base, legs: null },
        },
        {
          label: "best of 4 legs, an even count",
          config: { ...fiveOhOneV3Base, legs: { mode: "BEST_OF", count: 4 } },
        },
      ],
    },
    {
      field: "sets",
      accept: [{ label: "a clock without sets", config: fiveOhOneSpeedBase }],
      reject: [
        {
          label: "a clock with sets",
          config: {
            ...fiveOhOneSpeedBase,
            sets: { mode: "FIRST_TO", count: 2 },
          },
        },
      ],
    },
    {
      field: "win_by_two",
      accept: [
        {
          label: "cap equal to the first-to-3 leg target",
          config: {
            ...fiveOhOneV3Base,
            win_by_two: { cap: 3, scope: "EVERY_SET" },
          },
        },
      ],
      reject: [
        {
          label: "a clock with a margin",
          config: {
            ...fiveOhOneSpeedBase,
            win_by_two: { cap: 5, scope: "EVERY_SET" },
          },
        },
      ],
    },
  ],
};

type MulliganInput = z.input<typeof MulliganConfig>;

/** `MulliganConfig` refuses a repeated number; the field-level bounds cannot see the other entries. */
const mulliganContract: SchemaRefinementContract<MulliganInput> = {
  schemaName: "MulliganConfig",
  schema: MulliganConfig,
  fields: [
    {
      field: "numbers",
      accept: [
        {
          label: "six different numbers",
          config: { numbers: [17, 14, 20, 9, 11, 3] },
        },
      ],
      reject: [
        {
          label: "one number twice — load-bearing, every entry in bounds",
          config: { numbers: [17, 14, 20, 9, 11, 17] },
        },
      ],
    },
  ],
};

type BingoDartsInput = z.input<typeof BingoDartsConfig>;

/** `BingoDartsConfig` refuses a number twice on one card and a number on two cards; the field-level bounds cannot see the other entries. */
const bingoDartsContract: SchemaRefinementContract<BingoDartsInput> = {
  schemaName: "BingoDartsConfig",
  schema: BingoDartsConfig,
  fields: [
    {
      field: "cards",
      accept: [
        {
          label: "two cards of five different numbers",
          config: {
            cards: [
              [17, 14, 20, 9, 11],
              [3, 6, 12, 1, 19],
            ],
          },
        },
      ],
      reject: [
        {
          label:
            "one number twice on a card — load-bearing, every entry in bounds",
          config: {
            cards: [
              [17, 14, 20, 9, 17],
              [3, 6, 12, 1, 19],
            ],
          },
        },
        {
          label: "one number on two cards — load-bearing, each card valid",
          config: {
            cards: [
              [17, 14, 20, 9, 11],
              [3, 6, 12, 1, 17],
            ],
          },
        },
      ],
    },
  ],
};

type MulliganV2Input = z.input<typeof MulliganV2Config>;

const mulliganV2Base = {
  marks_with: "TREBLE",
  marks_to_close: 3,
  order: "ANY",
} as const;

/** `MulliganV2Config` refuses a repeated number, as V1. */
const mulliganV2Contract: SchemaRefinementContract<MulliganV2Input> = {
  schemaName: "MulliganV2Config",
  schema: MulliganV2Config,
  fields: [
    {
      field: "numbers",
      accept: [
        {
          label: "six different numbers",
          config: { ...mulliganV2Base, numbers: [17, 14, 20, 9, 11, 3] },
        },
      ],
      reject: [
        {
          label: "one number twice — load-bearing, every entry in bounds",
          config: { ...mulliganV2Base, numbers: [17, 14, 20, 9, 11, 17] },
        },
      ],
    },
  ],
};

type BingoDartsV2Input = z.input<typeof BingoDartsV2Config>;

const bingoCards = (...cards: number[][]): BingoDartsV2Input => ({
  cards,
  order: "ANY",
});

/** `BingoDartsV2Config` takes different cards or one card for all, every card as long as the others. */
const bingoDartsV2Contract: SchemaRefinementContract<BingoDartsV2Input> = {
  schemaName: "BingoDartsV2Config",
  schema: BingoDartsV2Config,
  fields: [
    {
      field: "cards",
      accept: [
        {
          label: "two different cards",
          config: bingoCards([17, 14, 20, 9, 11, 2], [3, 6, 12, 1, 19, 5]),
        },
        {
          label: "the same card for every seat",
          config: bingoCards([17, 14, 20, 9, 11], [17, 14, 20, 9, 11]),
        },
      ],
      reject: [
        {
          label:
            "one number twice on a card — load-bearing, every entry in bounds",
          config: bingoCards([17, 14, 20, 9, 17], [3, 6, 12, 1, 19]),
        },
        {
          label: "one number on two different cards — load-bearing",
          config: bingoCards([17, 14, 20, 9, 11], [3, 6, 12, 1, 17]),
        },
        {
          label: "cards of different lengths — load-bearing, each in bounds",
          config: bingoCards([17, 14, 20, 9, 11, 2], [3, 6, 12, 1, 19]),
        },
      ],
    },
  ],
};

export const REFINEMENT_CONTRACTS: readonly SchemaRefinementContract[] = [
  scoreTrainingContract,
  scoreTrainingV2Contract,
  singlesTrainingContract,
  singlesTrainingV2Contract,
  singlesTrainingV3Contract,
  singlesTrainingV4Contract,
  singlesTrainingV5Contract,
  doublesTrainingContract,
  doublesTrainingV2Contract,
  doublesTrainingV3Contract,
  oneTwentyOneV2Contract,
  oneTwentyOneV3Contract,
  tuodContract,
  aroundTheClockV2Contract,
  aroundTheClockV5Contract,
  bull500V2Contract,
  bull500V3Contract,
  fiveOhOneV2Contract,
  fiveOhOneV3Contract,
  shanghaiV3Contract,
  shanghaiV4Contract,
  mulliganContract,
  mulliganV2Contract,
  bingoDartsContract,
  bingoDartsV2Contract,
];
