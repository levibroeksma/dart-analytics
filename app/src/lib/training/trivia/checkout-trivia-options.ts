import { checkoutPathFor } from "@modules/game/checkout-path.module";
import {
  dartValue,
  isValidFinish,
  NOT_POSSIBLE,
} from "./checkout-trivia-evaluation";
import type { CheckoutTriviaQuestion } from "./types";

const OPTION_COUNT = 4;
/** From the lowest bogey up, Not possible is always among the answers, so its presence gives nothing away. */
const LOWEST_BOGEY = 159;
/** How far from a bogey the routes offered at it may lie. */
const BOGEY_NEIGHBOURS = [-6, -5, -4, -3, -2, -1, 1, 2, 3, 4, 5, 6];
const NUMBER_SHIFTS = [-3, -2, -1, 1, 2, 3];

const NUMBERS = Array.from({ length: 20 }, (_, i) => i + 1);
const DOUBLES = [...NUMBERS.map((n) => `D${n}`), "BULL"];
const OPENERS = ["T20", "T19", "T18", "T17"];
const SETUPS = [
  ...NUMBERS.map((n) => `T${n}`),
  ...NUMBERS.map(String),
  "25",
  "BULL",
];

function shuffled<T>(items: readonly T[]): T[] {
  return items
    .map((item) => ({ item, order: Math.random() }))
    .sort((a, b) => a.order - b.order)
    .map(({ item }) => item);
}

const sameDarts = (a: readonly string[], b: readonly string[]) =>
  [...a].sort().join() === [...b].sort().join();

/** The routes that finish `target` on `setups` and one double. */
function finishesOver(
  target: number,
  setups: readonly (readonly string[])[],
): string[][] {
  return setups.flatMap((setup) =>
    DOUBLES.map((double) => [...setup, double]).filter((route) =>
      isValidFinish(target, route),
    ),
  );
}

/** Finishes with as many darts as the chart's route but other darts, not the same ones reordered. */
function alternatesTo(target: number, route: readonly string[]): string[] {
  const setups =
    route.length === 3
      ? OPENERS.flatMap((first) => SETUPS.map((second) => [first, second]))
      : SETUPS.map((first) => [first]);
  return finishesOver(target, setups)
    .filter((other) => !sameDarts(other, route))
    .map((other) => other.join(" "));
}

/** `label` in the same ring with its number shifted; the bulls stay. */
function shiftNumber(label: string, shift: number): string {
  const [, ring, number] = /^([TD]?)(\d+)$/.exec(label) ?? [];
  const next = Number(number) + shift;
  return next >= 1 && next <= 20 && label !== "25" ? `${ring}${next}` : label;
}

/** The route with one dart a few numbers off, so it no longer finishes `target`. */
function nearMisses(target: number, route: readonly string[]): string[] {
  return route
    .flatMap((label, index) =>
      NUMBER_SHIFTS.map((shift) =>
        route.with(index, shiftNumber(label, shift)),
      ),
    )
    .filter(
      (other) => other.reduce((sum, d) => sum + dartValue(d), 0) !== target,
    )
    .map((other) => other.join(" "));
}

function neighbourRoutes(target: number): string[] {
  return BOGEY_NEIGHBOURS.flatMap(
    (step) => checkoutPathFor(target + step)?.join(" ") ?? [],
  );
}

/**
 * Wrong routes, one off each right answer in turn, so the answer that looks
 * most like the others is not always the chart's.
 */
function wrongRoutes(target: number, right: readonly string[]): string[] {
  const perAnswer = right.map((route) =>
    shuffled(nearMisses(target, route.split(" "))),
  );
  return [0, 1, 2].flatMap((i) =>
    perAnswer.flatMap((routes) => routes[i] ?? []),
  );
}

/**
 * The question for `target`: the chart's route, another finish when there is
 * one, and wrong routes a few numbers off, in random order. A bogey offers Not
 * possible and the routes of numbers near it.
 */
export function buildQuestion(target: number): CheckoutTriviaQuestion {
  const route = checkoutPathFor(target);
  const notPossible = target >= LOWEST_BOGEY ? [NOT_POSSIBLE] : [];
  const right = route
    ? [route.join(" "), ...shuffled(alternatesTo(target, route)).slice(0, 1)]
    : [];
  const wrong = route
    ? wrongRoutes(target, right)
    : shuffled(neighbourRoutes(target));
  const options = [...new Set([...right, ...notPossible, ...wrong])];
  return { target, options: shuffled(options.slice(0, OPTION_COUNT)) };
}
