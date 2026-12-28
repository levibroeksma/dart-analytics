import { classifyCheckoutAnswer } from "./checkout-trivia-evaluation";
import type {
  CheckoutAnswerFact,
  CheckoutProgress,
  CheckoutProgressMap,
  CheckoutState,
} from "./types";

/** A right answer that took longer than this keeps the gap it had. */
export const SLOW_ANSWER_MS = 3000;
/** The days between two asks, one step further after every quick right answer. */
const GAPS = [3, 7, 14, 30];
const FIRST_GAP = 1;
const KNOWN_GAP = 14;

/** The calendar day of `instant` in `tz`, or in the device's own time zone. */
export function dayOf(instant: Date, tz?: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: tz }).format(instant);
}

export function addDays(day: string, days: number): string {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function daysUntil(from: string, to: string): number {
  return (Date.parse(to) - Date.parse(from)) / 86_400_000;
}

function gapAfter(gap: number, quick: boolean): number {
  if (!quick) return Math.max(gap, FIRST_GAP);
  return GAPS.find((step) => step > gap) ?? GAPS[GAPS.length - 1];
}

/**
 * Where a target stands after one more answer. A wrong answer brings it back
 * the next day. A quick preferred answer on its day or later takes the next
 * gap; a slow one, or another finish, keeps the gap. Not wrong before its day
 * changes nothing.
 */
export function advanceProgress(
  current: CheckoutProgress | undefined,
  fact: Omit<CheckoutAnswerFact, "answeredAt">,
  day: string,
): CheckoutProgress {
  const tier = classifyCheckoutAnswer(fact.target, fact.answer);
  const first = current?.first ?? day;
  if (tier === "INCORRECT")
    return {
      gap: FIRST_GAP,
      due: addDays(day, FIRST_GAP),
      missed: true,
      first,
    };
  if (current && current.due > day) return current;
  const quick = tier !== "ALTERNATE" && fact.responseMs <= SLOW_ANSWER_MS;
  const gap = gapAfter(current?.gap ?? 0, quick);
  return { gap, due: addDays(day, gap), missed: false, first };
}

/** Folds answers in the order they were given into progress per target. */
export function foldAnswers(
  answers: readonly CheckoutAnswerFact[],
  tz?: string,
  from: CheckoutProgressMap = {},
): CheckoutProgressMap {
  const progress = { ...from };
  for (const fact of answers)
    progress[fact.target] = advanceProgress(
      progress[fact.target],
      fact,
      dayOf(new Date(fact.answeredAt), tz),
    );
  return progress;
}

export function stateOf(progress: CheckoutProgress | undefined): CheckoutState {
  if (!progress) return "NEW";
  if (progress.missed) return "WEAK";
  return progress.gap >= KNOWN_GAP ? "KNOWN" : "LEARNING";
}
