import { tuodDurationBounds } from "@lib/game/tuod-duration";
import { minutesInto } from "../minutes-into";
import type { RoutineGameStepHook } from "@services/types";

const hook: RoutineGameStepHook = {
  rulesetVersionKey: "TUOD_V1",
  applyStepDuration: minutesInto,
  minuteBounds: tuodDurationBounds("MINUTES"),
};

export default hook;
