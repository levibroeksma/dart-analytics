import { timedRunMinuteBounds } from "@lib/game/timed-run-duration";
import { minutesInto } from "../minutes-into";
import type { RoutineGameStepHook } from "@services/types";

const hook: RoutineGameStepHook = {
  rulesetVersionKey: "DOUBLES_TRAINING_V3",
  applyStepDuration: minutesInto,
  minuteBounds: timedRunMinuteBounds(),
};

export default hook;
