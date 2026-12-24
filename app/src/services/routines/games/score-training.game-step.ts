import { scoreTrainingDurationBounds } from "@lib/game/score-training-duration";
import { minutesInto } from "../minutes-into";
import type { RoutineGameStepHook } from "@services/types";

const hook: RoutineGameStepHook = {
  rulesetVersionKey: "SCORE_TRAINING_V1",
  applyStepDuration: minutesInto,
  minuteBounds: scoreTrainingDurationBounds("MINUTES"),
};

export default hook;
