import { buildQuestion } from "./checkout-trivia-options";
import {
  buildCheckoutTriviaPool,
  clampQuestionCount,
  drawQuestions,
} from "./checkout-trivia-pool";
import type {
  CheckoutRunOptions,
  CheckoutTriviaFilter,
  CheckoutTriviaQuestion,
} from "./types";

type RunParts = Pick<
  CheckoutRunOptions,
  "practice" | "questions" | "rule" | "speed"
>;

/** The settings above the Start button; `minutes` is the Toggle's own text. */
type QuizSettings = CheckoutTriviaFilter & {
  practice: string;
  answers: "AT_ONCE" | "AT_END";
  minutes: string;
  questionCount: number;
};

/** Draws from the shuffled pool without end; it starts over when it runs out. */
function endlessQuestions(pool: number[]): () => CheckoutTriviaQuestion {
  let deck: number[] = [];
  return () => {
    if (!deck.length) deck = drawQuestions(pool, pool.length);
    return buildQuestion(deck.pop()!);
  };
}

/** The quiz or speed round the settings ask for, or `null` when they leave no checkout. */
export function quizRun(settings: QuizSettings): RunParts | null {
  const pool = buildCheckoutTriviaPool(settings);
  if (!pool.length) return null;
  if (settings.practice === "SPEED")
    return {
      practice: "SPEED",
      questions: [],
      rule: { atOnce: true },
      speed: {
        minutes: Number(settings.minutes),
        next: endlessQuestions(pool),
      },
    };
  const count = clampQuestionCount(settings.questionCount, pool.length);
  return {
    practice: "QUIZ",
    questions: drawQuestions(pool, count).map(buildQuestion),
    rule: { atOnce: settings.answers === "AT_ONCE" },
  };
}

/** The review of `targets`; a missed one comes back later in the same review. */
export function reviewRun(targets: readonly number[]): RunParts {
  return {
    practice: "REVIEW",
    questions: targets.map(buildQuestion),
    rule: { atOnce: true, repeatMissed: true },
  };
}
