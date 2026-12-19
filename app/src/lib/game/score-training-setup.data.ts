import { durationSetupController } from "@lib/game/duration-setup.data";
import { clampScoreTrainingDuration } from "@lib/game/score-training-duration";
import type { ScoreTrainingDurationType } from "./types";

const FALLBACK_DURATION: Record<ScoreTrainingDurationType, number> = {
  ROUNDS: 10,
  MINUTES: 5,
};

export function scoreTrainingSetup() {
  return durationSetupController<ScoreTrainingDurationType>({
    gameTypeKey: "SCORE_TRAINING",
    rulesetVersionKey: "SCORE_TRAINING_V1",
    playHref: "/games/score-training/play",
    fallback: FALLBACK_DURATION,
    clamp: clampScoreTrainingDuration,
  });
}
