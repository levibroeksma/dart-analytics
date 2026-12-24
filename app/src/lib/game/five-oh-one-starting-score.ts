import { x01OpeningDart } from "@modules/game/x01-rules.module";
import type { X01Rules } from "@modules/types";

/**
 * `starting_score` bounds for the custom setup input, the 301/501/701/Custom
 * picker in `docs/game-rules/rulesets/501.md`, `FiveOhOneConfig` and the
 * statistics `variation` query.
 */
export const FIVE_OH_ONE_STARTING_SCORE_MIN = 2;
export const FIVE_OH_ONE_STARTING_SCORE_MAX = 999;
export const FIVE_OH_ONE_STARTING_SCORE_DEFAULT = 101;

export const FIVE_OH_ONE_STARTING_SCORE_NOTICE = "Allowed range: 2–999";

/**
 * Floors finite numbers, then clamps into the inclusive starting-score
 * bounds. Non-finite / non-number inputs clamp to the custom field's stated
 * default of 101 — what the input shows before the player types anything —
 * rather than the bare minimum of 2.
 */
export function clampFiveOhOneStartingScore(value: unknown): {
  value: number;
  clamped: boolean;
} {
  const numeric = typeof value === "number" ? value : Number.NaN;
  if (!Number.isFinite(numeric)) {
    return { value: FIVE_OH_ONE_STARTING_SCORE_DEFAULT, clamped: true };
  }
  const floored = Math.floor(numeric);
  const clampedValue = Math.min(
    FIVE_OH_ONE_STARTING_SCORE_MAX,
    Math.max(FIVE_OH_ONE_STARTING_SCORE_MIN, floored),
  );
  return { value: clampedValue, clamped: clampedValue !== numeric };
}

export const FIVE_OH_ONE_UNWINNABLE_START =
  "Nobody can finish from this start score with these in and out rules.";

/**
 * Whether a leg from `startingScore` can be won at all. A start of 3 with
 * double in and double or master out cannot: the only opening double leaves 1.
 */
export function isWinnableStart(
  startingScore: number,
  rules: X01Rules,
): boolean {
  return (
    rules.inRule === "STRAIGHT_IN" ||
    x01OpeningDart(startingScore, rules) !== null
  );
}
