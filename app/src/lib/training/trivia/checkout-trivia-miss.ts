import { checkoutPathWithin } from "@modules/game/checkout-path.module";
import { dartValue } from "./checkout-trivia-evaluation";

/** Darts left in the visit after the opening one. */
const DARTS_LEFT = 2;

/** The single beside a treble, a double or the bull: what a near miss scores. */
function singleOf(label: string): string {
  return label === "BULL" ? "25" : label.replace(/^[TD]/, "");
}

function firstDartMiss(target: number, route: readonly string[]): string {
  const single = singleOf(route[0]);
  const left = target - dartValue(single);
  const rest = checkoutPathWithin(left, DARTS_LEFT);
  const finish = rest ? rest.join(" ") : "no finish this visit";
  return `Single ${single} leaves ${left}, ${finish}.`;
}

function lastDartMiss(double: string): string {
  const single = singleOf(double);
  const left = dartValue(double) - dartValue(single);
  const next = left % 2 === 0 ? `D${left / 2}` : "no double";
  return `Single ${single} leaves ${left}, ${next}.`;
}

/**
 * What a route leaves when its opening treble, then its double, lands in the
 * single next to it. A route opening on a single has only the second line.
 */
export function missNotes(target: number, route: readonly string[]): string[] {
  const opensWide = route.length > 1 && singleOf(route[0]) !== route[0];
  const last = lastDartMiss(route[route.length - 1]);
  return opensWide ? [firstDartMiss(target, route), last] : [last];
}
