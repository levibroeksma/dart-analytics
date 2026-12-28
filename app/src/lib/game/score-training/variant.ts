import { scoreTrainingVariantLabel } from "@lib/game/score-training-options.data";
import type {
  ScoreTrainingPlayContext,
  ScoreTrainingVariant,
} from "@lib/types";

/** The session's scoring variant; a V1 session plays Standard. */
export function variantOf(
  context: ScoreTrainingPlayContext,
): ScoreTrainingVariant {
  return context.$store.game.configSnapshot?.variant ?? "STANDARD";
}

export function isV2(context: ScoreTrainingPlayContext): boolean {
  return context.$store.game.rulesetVersionKey === "SCORE_TRAINING_V2";
}

/** The results title of a solo session without a target score. */
export function summaryTitle(variant: ScoreTrainingVariant): string {
  return variant === "STANDARD"
    ? "Game Summary"
    : `${scoreTrainingVariantLabel(variant)} summary`;
}
