import { variantsPlayAgain } from "@lib/game/play-lifecycle";
import { variantModePair } from "@lib/game/rulesets/score-training-variants";
import type {
  AnyScoreTrainingSnapshot,
  PlayAgainOverrides,
  RulesetVersionKey,
  ScoreTrainingV2Snapshot,
  Seated,
} from "@lib/types";

const v2PlayAgain =
  variantsPlayAgain<ScoreTrainingV2Snapshot>("SCORE_TRAINING_V2");

/** The next session's settings: V1 resends its duration, V2 every option and the board its variant needs. */
export function playAgainOverrides(
  key: RulesetVersionKey,
  config: Seated<AnyScoreTrainingSnapshot>,
): PlayAgainOverrides<AnyScoreTrainingSnapshot> {
  if (key !== "SCORE_TRAINING_V2") {
    return {
      snapshot: config,
      wire: { duration_value: config.durationValue },
    };
  }
  const { variant = "STANDARD", targetScore = null } = config;
  return {
    ...v2PlayAgain({ ...config, variant, targetScore }),
    modePair: variantModePair(variant),
  };
}
