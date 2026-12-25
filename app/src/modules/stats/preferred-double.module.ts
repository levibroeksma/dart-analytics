import type { CheckoutAttempt, PreferredDoubles } from "@modules/types";

const BULL_FINISH = 50;
const HIGHEST_DOUBLE_FINISH = 40;
const LOWEST_FINISH = 2;

/** Whether one dart in a double, or the bull where it may finish, takes `remaining` to zero. */
function isDoubleLeft(remaining: number, bullFinish: boolean): boolean {
  if (remaining === BULL_FINISH) return bullFinish;
  return (
    remaining >= LOWEST_FINISH &&
    remaining <= HIGHEST_DOUBLE_FINISH &&
    remaining % 2 === 0
  );
}

/** The scores of a visit a dart was thrown from, up to a bust. */
function scoresThrownFrom(visit: CheckoutAttempt["visits"][number]): number[] {
  const scores: number[] = [];
  let remaining = visit.startingRemaining;
  for (const dart of visit.darts) {
    if (remaining < LOWEST_FINISH) break;
    scores.push(remaining);
    remaining -= dart.score;
  }
  return scores;
}

/** The first double the player left and threw from; `null` when there was none or the game itself set the attempt on one. */
function firstDoubleLeft(attempt: CheckoutAttempt): number | null {
  const isDouble = (remaining: number) =>
    isDoubleLeft(remaining, attempt.bullFinish);
  const thrownFrom = attempt.visits.flatMap(scoresThrownFrom);
  if (thrownFrom.length === 0 || isDouble(thrownFrom[0]!)) return null;
  return thrownFrom.find(isDouble) ?? null;
}

/** How often each finish was the first double left, most often first and then the lower finish. */
export function preferredDoubles(
  attempts: readonly CheckoutAttempt[],
): PreferredDoubles {
  const counts = new Map<number, number>();
  for (const attempt of attempts) {
    const finish = firstDoubleLeft(attempt);
    if (finish !== null) counts.set(finish, (counts.get(finish) ?? 0) + 1);
  }
  const doubles = [...counts]
    .map(([finish, count]) => ({ finish, attempts: count }))
    .sort((a, b) => b.attempts - a.attempts || a.finish - b.finish);
  return {
    attempts: doubles.reduce((sum, double) => sum + double.attempts, 0),
    doubles,
  };
}
