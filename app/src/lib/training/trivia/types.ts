export type CheckoutTriviaFinish = "ALL" | "TWO" | "THREE";

export type CheckoutTriviaFilter = {
  finish: CheckoutTriviaFinish;
  rangeMin: number;
  rangeMax: number;
};

/** A target with its four answers: checkout chart labels in throwing order ("T20 D7"), or `NOT_POSSIBLE`. */
export type CheckoutTriviaQuestion = {
  target: number;
  options: readonly string[];
};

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
