import { checkoutPathFor } from "@modules/game/checkout-path.module";
import type { CheckoutAnswerTier } from "./types";

/** The answer that no route exists. */
export const NOT_POSSIBLE = "Not possible";

/** Board value of a chart label: "20", "T20", "D8", "25" or "BULL". */
export function dartValue(label: string): number {
  if (label === "BULL") return 50;
  if (label.startsWith("T")) return Number(label.slice(1)) * 3;
  if (label.startsWith("D")) return Number(label.slice(1)) * 2;
  return Number(label);
}

function isDouble(label: string | undefined): boolean {
  return label === "BULL" || Boolean(label?.startsWith("D"));
}

/** Whether the darts take `target` to exactly zero with the last one in a double or the bull. */
export function isValidFinish(
  target: number,
  darts: readonly string[],
): boolean {
  const total = darts.reduce((sum, label) => sum + dartValue(label), 0);
  return total === target && isDouble(darts.at(-1));
}

/** Rates an answer against the checkout chart (`checkoutPathFor`), dart order included. */
export function classifyCheckoutAnswer(
  target: number,
  answer: string,
): CheckoutAnswerTier {
  const route = checkoutPathFor(target);
  if (answer === NOT_POSSIBLE) return route ? "INCORRECT" : "NO_FINISH";
  if (!isValidFinish(target, answer.split(" "))) return "INCORRECT";
  return answer === route?.join(" ") ? "PREFERRED" : "ALTERNATE";
}
