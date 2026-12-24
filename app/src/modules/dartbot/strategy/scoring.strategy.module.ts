import { isMinusVisit } from "@modules/game/score-training-rules.module";
import type { ScoreTrainingVariant } from "@lib/types";
import type { ThrowIntent } from "@modules/types";

/**
 * Score Training's target: treble 20, the bull where a variant pays the bull
 * most, and a single 1 on a visit Up Down subtracts. `closedVisits` is the
 * bot's own visits so far. The level never changes the aim (D-G,
 * `08-DartBot.md` §Guiding Principle).
 */
export function chooseTarget(
  variant: ScoreTrainingVariant = "STANDARD",
  closedVisits = 0,
): ThrowIntent {
  if (variant === "BIG_BULL" || variant === "EAGLES_EYE") {
    return { targetNumber: 25, zoneKey: "INNER_BULL" };
  }
  if (isMinusVisit(variant, closedVisits)) {
    return { targetNumber: 1, zoneKey: "OUTER_SINGLE" };
  }
  return { targetNumber: 20, zoneKey: "TREBLE" };
}
