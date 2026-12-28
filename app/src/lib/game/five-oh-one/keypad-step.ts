import { checkoutPathFor } from "@modules/game/checkout-path.module";
import { canFinishVisit, x01RulesOf } from "@modules/game/x01-rules.module";
import type { FiveOhOneAnySnapshot } from "@lib/types";

/**
 * What a keypad total does: `CONFIRM` asks about the last dart, `FINISH` is a
 * straight-out checkout, `RECORD` is any other visit. A zeroing total no legal
 * finish can make is a `RECORD`: the engine busts it, or refuses it under
 * straight out.
 */
export function keypadStepOf(
  config: FiveOhOneAnySnapshot,
  remaining: number,
  score: number,
  closed: boolean,
): "CONFIRM" | "FINISH" | "RECORD" {
  if (remaining !== score || score > config.maxVisitScore) return "RECORD";
  if (!("durationType" in config)) {
    return checkoutPathFor(remaining) === null ? "RECORD" : "CONFIRM";
  }
  const { inRule, outRule } = x01RulesOf(config);
  const finishable = canFinishVisit(
    remaining,
    closed ? inRule : "STRAIGHT_IN",
    outRule,
    config.maxDartsPerTurn,
  );
  if (!finishable) return "RECORD";
  return outRule === "STRAIGHT_OUT" ? "FINISH" : "CONFIRM";
}
