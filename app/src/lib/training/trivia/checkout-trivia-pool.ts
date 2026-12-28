import { checkoutPathFor } from "@modules/game/checkout-path.module";
import type { CheckoutTriviaFilter } from "./types";

const TRIVIA_MIN_TARGET = 41;
const TRIVIA_MAX_TARGET = 170;
export const TRIVIA_MIN_QUESTIONS = 10;

/** `value` as a target of the pool; anything unreadable reads as `fallback`. */
function clampTarget(value: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.min(
    TRIVIA_MAX_TARGET,
    Math.max(TRIVIA_MIN_TARGET, Math.round(value)),
  );
}

function matchesFinish(
  target: number,
  finish: CheckoutTriviaFilter["finish"],
): boolean {
  if (finish === "ALL") return true;
  return checkoutPathFor(target)?.length === (finish === "TWO" ? 2 : 3);
}

/** The filter's range, clamped to the pool's bounds and in ascending order. */
export function clampRange(
  filter: Pick<CheckoutTriviaFilter, "rangeMin" | "rangeMax">,
): [number, number] {
  const low = clampTarget(filter.rangeMin, TRIVIA_MIN_TARGET);
  const high = clampTarget(filter.rangeMax, TRIVIA_MAX_TARGET);
  return low <= high ? [low, high] : [high, low];
}

/** Every target the filter leaves, ascending. A finish filter drops the bogeys: they have no route to count. */
export function buildCheckoutTriviaPool(
  filter: CheckoutTriviaFilter,
): number[] {
  const [low, high] = clampRange(filter);
  return Array.from({ length: high - low + 1 }, (_, i) => low + i).filter(
    (target) => matchesFinish(target, filter.finish),
  );
}

/** The question count kept between 10 and the pool size; a smaller pool is asked whole. */
export function clampQuestionCount(count: number, poolSize: number): number {
  const wanted = Number.isFinite(count) ? Math.round(count) : poolSize;
  return Math.min(poolSize, Math.max(TRIVIA_MIN_QUESTIONS, wanted));
}

/** The line under the question count: what the pool allows. */
export function questionHint(poolSize: number): string {
  if (poolSize === 0) return "No checkouts match these settings";
  if (poolSize <= TRIVIA_MIN_QUESTIONS) return `All ${poolSize} are asked`;
  return `Between ${TRIVIA_MIN_QUESTIONS} and ${poolSize}`;
}

/** `count` targets of the pool in random order, none twice. */
export function drawQuestions(
  pool: readonly number[],
  count: number,
): number[] {
  const rest = [...pool];
  return Array.from({ length: Math.min(count, rest.length) }, () => {
    const [target] = rest.splice(Math.floor(Math.random() * rest.length), 1);
    return target;
  });
}

/** Every target of the pool, ascending. */
export const TRIVIA_TARGETS: readonly number[] = buildCheckoutTriviaPool({
  finish: "ALL",
  rangeMin: TRIVIA_MIN_TARGET,
  rangeMax: TRIVIA_MAX_TARGET,
});
