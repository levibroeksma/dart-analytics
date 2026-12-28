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
  responseMs: number;
  /** The option that was right: the chart's route, or `NOT_POSSIBLE`. */
  right: string;
  /** The chart's route when the answer was another one; empty otherwise. */
  preferred: string;
  /** "If you miss" lines per route, the chart's first; empty without a `preferred`. */
  misses: { label: string; lines: string[] }[];
};

/** Quiz, speed round or weak spots. */
export type CheckoutPractice = "QUIZ" | "SPEED" | "REVIEW";

/** How a set moves on after an answer. */
export type CheckoutSetRule = {
  /** Every answer is shown on the keys before the next question; the last one is not confirmed. */
  atOnce?: boolean;
  /** A wrong answer asks the question again at the end, until it is right. */
  repeatMissed?: boolean;
};

/** One given answer, as it is saved. */
export type CheckoutAnswerFact = {
  target: number;
  answer: string;
  responseMs: number;
  /** ISO instant. */
  answeredAt: string;
};

/** Where one target stands, folded from its answers. Days are local `YYYY-MM-DD`. */
export type CheckoutProgress = {
  /** Days between the last counted answer and `due`. */
  gap: number;
  due: string;
  /** Whether the last counted answer was wrong. */
  missed: boolean;
  /** The day the target was first asked. */
  first: string;
};

/** Progress per target; a target never asked has no entry. */
export type CheckoutProgressMap = Record<number, CheckoutProgress>;

export type CheckoutState = "KNOWN" | "LEARNING" | "WEAK" | "NEW";

/** The feedback under the number after an answer. */
export type CheckoutVerdict = {
  tier: CheckoutAnswerTier;
  title: string;
  line: string;
  next: string;
};

/** The review overview's card. */
export type CheckoutDueCard = {
  count: number | string;
  title: string;
  line: string;
  button: string;
};

type CheckoutSheetFact = {
  label: string;
  value: string | number;
  /** The colour class of the fact's mark. */
  dot?: string;
  change?: string;
};

export type CheckoutSheetRow = CheckoutTriviaResult & {
  /** The answering time or the next day, right of the row. */
  side?: string;
  slow?: boolean;
};

/** The results sheet of a finished set. */
export type CheckoutSheet = {
  name: string;
  score: string;
  of: string;
  /** Share per part: its size and colour class. */
  bar: [size: number, colour: string][];
  facts: CheckoutSheetFact[];
  rows: CheckoutSheetRow[];
};

/** The parts of the `checkoutAnswers` store the Checkout Trivia page uses. */
export type CheckoutAnswersAccess = {
  progress: CheckoutProgressMap | null;
  failed: boolean;
  load(): Promise<void>;
  add(answer: CheckoutAnswerFact): void;
  flush(): Promise<void>;
};

/** What starts a run of questions, whichever way it is practised. */
export type CheckoutRunOptions = {
  practice: CheckoutPractice;
  questions: CheckoutTriviaQuestion[];
  rule: CheckoutSetRule;
  /** A speed round: its length and where every next question comes from. */
  speed?: { minutes: number; next: () => CheckoutTriviaQuestion };
  onAnswer: (answer: CheckoutAnswerFact) => void;
  onEnd: () => void;
};
