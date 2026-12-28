import { daysUntil, SLOW_ANSWER_MS } from "./checkout-progress";
import { backLabel, CHECKOUT_STATES, stateCounts } from "./checkout-review";
import type {
  CheckoutProgressMap,
  CheckoutRunOptions,
  CheckoutSheet,
  CheckoutSheetRow,
  CheckoutTriviaResult,
} from "./types";

type Results = readonly CheckoutTriviaResult[];

const RIGHT = "bg-accent";
const ALTERNATE = "bg-caution";
const WRONG = "bg-error";

const missed = ({ tier }: CheckoutTriviaResult) => tier === "INCORRECT";
const seconds = (ms: number) => `${(ms / 1000).toFixed(1)} s`;

/** Counts the answers and draws them as the bar's parts; a part of zero is left out. */
function countTiers(results: Results) {
  const wrong = results.filter(missed).length;
  const alternate = results.filter(({ tier }) => tier === "ALTERNATE").length;
  const preferred = results.length - wrong - alternate;
  const parts: CheckoutSheet["bar"] = [
    [preferred, RIGHT],
    [alternate, ALTERNATE],
    [wrong, WRONG],
  ];
  const bar = parts.filter(([size]) => size > 0);
  return { preferred, alternate, wrong, correct: preferred + alternate, bar };
}

function quizSheet(results: Results): CheckoutSheet {
  const { preferred, alternate, wrong, correct, bar } = countTiers(results);
  return {
    name: "Quiz",
    score: `${correct} of ${results.length}`,
    of: "correct",
    bar,
    facts: [
      { label: "Preferred", value: preferred, dot: RIGHT },
      { label: "Alternate", value: alternate, dot: ALTERNATE },
      { label: "Incorrect", value: wrong, dot: WRONG },
    ],
    rows: [...results],
  };
}

/** Missed answers first, then the slowest. */
function speedRows(results: Results): CheckoutSheetRow[] {
  return [...results]
    .sort(
      (a, b) =>
        Number(missed(b)) - Number(missed(a)) || b.responseMs - a.responseMs,
    )
    .map((result) => ({
      ...result,
      misses: [],
      side: seconds(result.responseMs),
      slow: result.responseMs > SLOW_ANSWER_MS,
    }));
}

function speedSheet(results: Results, minutes: number): CheckoutSheet {
  const { correct, wrong, bar } = countTiers(results);
  const quick = results.filter(
    (result) => !missed(result) && result.responseMs <= SLOW_ANSWER_MS,
  );
  const total = results.reduce((sum, { responseMs }) => sum + responseMs, 0);
  return {
    name: "Speed round",
    score: String(correct),
    of: `right in ${minutes} ${minutes === 1 ? "minute" : "minutes"}`,
    bar,
    facts: [
      { label: "Missed", value: wrong, dot: WRONG },
      { label: "Within 3 s", value: quick.length },
      {
        label: "Average",
        value: results.length ? seconds(total / results.length) : "–",
      },
    ],
    rows: speedRows(results),
  };
}

function changeLabel(change: number): string {
  if (!change) return "";
  return change > 0 ? `+${change}` : `−${-change}`;
}

/** Missed answers first, then the ones that come back soonest. */
function reviewRows(
  results: Results,
  progress: CheckoutProgressMap,
  today: string,
): CheckoutSheetRow[] {
  return results
    .map((result) => {
      const days = daysUntil(today, progress[result.target].due);
      const back = backLabel(days);
      const side = back.charAt(0).toUpperCase() + back.slice(1);
      return { ...result, misses: [], days, side };
    })
    .sort((a, b) => Number(missed(b)) - Number(missed(a)) || a.days - b.days);
}

/** The progress at the start and the end of a run, read on `today`. */
type ProgressChange = {
  before: CheckoutProgressMap;
  after: CheckoutProgressMap;
  today: string;
};

function reviewSheet(
  results: Results,
  { before, after, today }: ProgressChange,
): CheckoutSheet {
  const { correct, bar } = countTiers(results);
  const [old, now] = [stateCounts(before), stateCounts(after)];
  return {
    name: "Weak spots",
    score: `${correct} of ${results.length}`,
    of: "known at once",
    bar,
    facts: CHECKOUT_STATES.slice(0, 3).map(({ state, label, dot }) => ({
      label,
      value: now[state],
      dot,
      change: changeLabel(now[state] - old[state]),
    })),
    rows: reviewRows(results, after, today),
  };
}

/** The results of a finished run, in the shape its way to practise asks for. */
export function checkoutSheet(
  { practice, speed }: Pick<CheckoutRunOptions, "practice" | "speed">,
  results: Results,
  change: ProgressChange,
): CheckoutSheet {
  if (speed) return speedSheet(results, speed.minutes);
  return practice === "REVIEW"
    ? reviewSheet(results, change)
    : quizSheet(results);
}
