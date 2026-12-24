import { ORDER_MODE_LABELS } from "@lib/game/play-subtitle";

/** Whether the form shows the settings of the plain clock, as an Alpine expression. */
export const CLOCK_VARIANT_EXPR = "variant === 'CLOCK'";

/** The games the Around the Clock form starts; each shows only its own settings. */
export const CLOCK_VARIANTS = [
  { value: "CLOCK", label: "Around the Clock" },
  { value: "THREE_IN_A_BED", label: "Three in a Bed" },
  { value: "CHASE_THE_DRAGON", label: "Chase the Dragon" },
  { value: "CAR_RALLY", label: "Car Rally" },
];

export const CLOCK_DIRECTIONS = [
  { value: "LOW_TO_HIGH", label: ORDER_MODE_LABELS.LOW_TO_HIGH },
  { value: "HIGH_TO_LOW", label: ORDER_MODE_LABELS.HIGH_TO_LOW },
  { value: "CLOCKWISE", label: "Clockwise" },
  { value: "COUNTER_CLOCKWISE", label: "Counter-clockwise" },
];

const ANY_SEGMENTS = [
  { value: "ANY", label: "Any segment" },
  { value: "DOUBLES", label: "Doubles" },
  { value: "TREBLES", label: "Trebles" },
];

/** Segment choices: outer single needs a board position, so only Analytics offers it. */
export const CLOCK_SEGMENTS = {
  recreational: ANY_SEGMENTS,
  analytics: [
    ...ANY_SEGMENTS,
    { value: "OUTER_SINGLE", label: "Outer single" },
  ],
};

/** The hits a visit needs, as `ToggleSetting` props. */
export const CLOCK_DIFFICULTY = {
  label: "DIFFICULTY",
  model: "difficulty",
  options: [
    { value: "EASY", label: "Easy" },
    { value: "INTERMEDIATE", label: "1 dart" },
    { value: "HARD", label: "2 darts" },
    { value: "PRO", label: "3 darts" },
  ],
  hint: "difficulty === 'EASY' ? 'Any hit moves you up.' : 'Hits a visit needs to move up.'",
};

/** What a failed visit does, as `ToggleSetting` props. */
export const CLOCK_ON_FAIL = {
  label: "ON FAIL",
  model: "onFail",
  options: [
    { value: "STEP_BACK", label: "Step back" },
    { value: "GAME_OVER", label: "Game over" },
  ],
  hint: "onFail === 'GAME_OVER' ? 'One failed visit ends your run.' : 'A failed visit drops you back one.'",
};

export const CLOCK_DURATIONS = [
  { value: "UNTIMED", label: "Untimed" },
  { value: "MINUTES", label: "Timed" },
];

/** Which darts share a bed in Three in a Bed, as `ToggleSetting` props. */
export const CLOCK_BED_RULE = {
  label: "BED",
  model: "bedRule",
  options: [
    { value: "WEDGE", label: "Whole number" },
    { value: "STRICT", label: "Same ring" },
  ],
  hint: "bedRule === 'STRICT' ? 'All three darts in the same ring: single, double or treble.' : 'All three darts anywhere in the number.'",
};

/** Targets a Car Rally segment can hold: 1-20, then the bull. */
export const RALLY_TARGETS = [
  ...Array.from({ length: 20 }, (_, index) => ({
    value: index + 1,
    label: String(index + 1),
  })),
  { value: 25, label: "Bull" },
];

/** The rules card of each variant, keyed by its form value. */
export const CLOCK_INFO: Readonly<
  Record<string, { title: string; description: string }>
> = {
  CLOCK: {
    title: "Around the Clock rules",
    description:
      "Hit every number in order, then finish on the bull — either bull ring counts. Go low to high, high to low, or around the board from 20; number order can play odds before evens. Doubles or Trebles counts only that ring. Outer single counts just the large single ring (Analytics mode). On Easy any hit advances immediately, so a great turn can clear several numbers in three darts. On 1, 2 or 3 darts, a visit needs that many hits to move up one; fall short and you step back one, or the game is over if you chose that. Timed runs restart at the first number after the bull until time runs out; in 1v1 the round is finished and the most targets wins. Nine Lives locks the run to Easy and untimed: a visit with no hit costs one of three lives, and the run ends on the bull or at zero lives. Playing the DartBot always uses the classic rules.",
  },
  THREE_IN_A_BED: {
    title: "Three in a Bed rules",
    description:
      "Go from 1 to 20. All three darts of a visit must land in the bed to move up one; anything less and you stay. Whole number counts any part of the number, Same ring needs three singles, three doubles or three trebles. First to clear 20 wins once the round is finished. If both clear it in the same round, one visit each at the bull decides: most darts in the bed wins, level is a tie.",
  },
  CHASE_THE_DRAGON: {
    title: "Chase the Dragon rules",
    description:
      "Hit the trebles from 10 up to 20, then the outer bull, then the inner bull. Every hit moves you up at once and a miss costs nothing. First to the inner bull wins, straight away.",
  },
  CAR_RALLY: {
    title: "Car Rally rules",
    description:
      "Drive the course you set, segment by segment. Any part of the number counts, and either bull ring. An obstacle needs two hits, which you keep between visits. First to clear the last segment wins, straight away.",
  },
};
