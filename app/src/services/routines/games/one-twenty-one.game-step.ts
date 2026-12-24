import { oneTwentyOneDurationBounds } from "@lib/game/one-twenty-one-duration";
import { minutesInto } from "../minutes-into";
import type { RoutineGameStepHook } from "@services/types";

const hook: RoutineGameStepHook = {
  rulesetVersionKey: "121_V2",
  applyStepDuration: minutesInto,
  minuteBounds: oneTwentyOneDurationBounds("MINUTES"),
};

export default hook;
