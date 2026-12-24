import { timedRunMinuteBounds } from "@lib/game/timed-run-duration";
import { minutesInto } from "../minutes-into";
import type { RoutineGameStepHook } from "@services/types";

const hook: RoutineGameStepHook = {
  rulesetVersionKey: "BULL_500_V2",
  applyStepDuration: minutesInto,
  minuteBounds: timedRunMinuteBounds(),
};

export default hook;
