export type CheckoutTriviaFinish = "ALL" | "TWO" | "THREE";

export type CheckoutTriviaFilter = {
  finish: CheckoutTriviaFinish;
  rangeMin: number;
  rangeMax: number;
};

/** The darts as checkout chart labels ("T20", "16", "25", "BULL"), or the claim that no route exists. */
export type CheckoutTriviaAnswer = readonly string[] | "NOT_POSSIBLE";

/** `NO_FINISH` is a bogey rightly called not possible. */
export type CheckoutAnswerTier =
  "PREFERRED" | "ALTERNATE" | "INCORRECT" | "NO_FINISH";

export type CheckoutTriviaResult = {
  target: number;
  answer: string;
  tier: CheckoutAnswerTier;
  /** The chart's route when the answer was another one; empty otherwise. */
  preferred: string;
  /** "If you miss" lines per route, the chart's first; empty without a `preferred`. */
  misses: { label: string; lines: string[] }[];
};
