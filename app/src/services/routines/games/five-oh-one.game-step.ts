import {
  SPEED_MINUTES_MAX,
  SPEED_MINUTES_MIN,
} from "@lib/game/five-oh-one-speed";
import { minutesInto } from "../minutes-into";
import type { RoutineGameStepHook } from "@services/types";

const hook: RoutineGameStepHook = {
  rulesetVersionKey: "501_V3",
  applyStepDuration: minutesInto,
  minuteBounds: { min: SPEED_MINUTES_MIN, max: SPEED_MINUTES_MAX },
};

export default hook;
