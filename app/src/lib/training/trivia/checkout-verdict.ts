import { dartValue, NOT_POSSIBLE } from "./checkout-trivia-evaluation";
import type { CheckoutTriviaResult, CheckoutVerdict } from "./types";

/** What was wrong with the answer, in a few words. */
function missTitle({ target, answer }: CheckoutTriviaResult): string {
  if (answer === NOT_POSSIBLE) return `${target} can be finished`;
  const sum = answer.split(" ").reduce((all, dart) => all + dartValue(dart), 0);
  return `${answer} is ${sum}`;
}

function missLine({ right, target, misses }: CheckoutTriviaResult): string {
  if (right === NOT_POSSIBLE) return `No three darts finish ${target}.`;
  const [first = ""] = misses[0]?.lines ?? [];
  return `If you miss: ${first.charAt(0).toLowerCase()}${first.slice(1)}`;
}

/** The feedback on one answer; `tapOn` when the player taps the right key to go on. */
export function verdictOf(
  result: CheckoutTriviaResult,
  tapOn: boolean,
): CheckoutVerdict {
  const { tier, right } = result;
  if (tier === "PREFERRED" || tier === "NO_FINISH")
    return { tier, title: "Right", line: "", next: "" };
  const key = right === NOT_POSSIBLE ? "answer" : "route";
  return {
    tier,
    title:
      tier === "ALTERNATE"
        ? "Also finishes, but is not preferred"
        : missTitle(result),
    line: missLine(result),
    next: tapOn ? `Tap the blue ${key} to go on` : "",
  };
}

/** How a key is drawn while an answer shows: the right one, the player's own, or dimmed. Empty before the answer. */
export function keyState(
  shown: CheckoutTriviaResult | null,
  option: string,
): "" | "RIGHT" | "ALTERNATE" | "WRONG" | "REST" {
  if (!shown) return "";
  if (option === shown.right) return "RIGHT";
  if (option !== shown.answer) return "REST";
  return shown.tier === "ALTERNATE" ? "ALTERNATE" : "WRONG";
}
