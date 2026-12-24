import type { ModePair } from "@lib/types";
import {
  SCORE_TRAINING_STREAK_VISITS,
  TIMED_SCORE_TRAINING_VARIANTS,
  type ScoreTrainingVariant,
} from "./types";

const BOARD_ONLY_VARIANTS: readonly ScoreTrainingVariant[] = [
  "BIG_BULL",
  "MULTIPLE_COUNT_UP",
  "EAGLES_EYE",
];

/** The variants whose visits are plain scoring visits, so scoring statistics count them. */
export const SCORING_STATISTICS_VARIANTS: readonly ScoreTrainingVariant[] = [
  "STANDARD",
  "STREAK",
];

const VARIANT_VISITS: Partial<Record<ScoreTrainingVariant, number>> = {
  EAGLES_EYE: 8,
  STREAK: SCORE_TRAINING_STREAK_VISITS,
};

/** Whether a variant scores single darts, so a keypad visit total cannot play it. */
export function isBoardOnlyVariant(variant: ScoreTrainingVariant): boolean {
  return BOARD_ONLY_VARIANTS.includes(variant);
}

/** The mode pair a board-only variant plays in; undefined where the player's settings decide. */
export function variantModePair(
  variant: ScoreTrainingVariant,
): ModePair | undefined {
  return isBoardOnlyVariant(variant)
    ? { captureModeKey: "ANALYTICS", inputModeKey: "VISUAL_BOARD" }
    : undefined;
}

/** Whether a variant can be played against the clock. */
export function isTimedVariant(variant: ScoreTrainingVariant): boolean {
  return TIMED_SCORE_TRAINING_VARIANTS.includes(variant);
}

/** The visits a variant starts from; undefined where the preset's count applies. */
export function variantVisits(
  variant: ScoreTrainingVariant,
): number | undefined {
  return VARIANT_VISITS[variant];
}

/** Whether a session's visits are plain scoring visits; a snapshot without a variant is a V1 session and counts. */
export function countsAsScoring(
  configuration: Record<string, unknown> | null | undefined,
): boolean {
  const variant = configuration?.variant ?? "STANDARD";
  return SCORING_STATISTICS_VARIANTS.some((counted) => counted === variant);
}
