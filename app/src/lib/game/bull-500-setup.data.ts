import { createPresetSetupController } from "@lib/game/setup-controller";
import type { Bull500SetupContext } from "@lib/types";

/** Bull 500 setup controller: the preset controller, one seat, every rule locked. */
export function bull500Setup() {
  return createPresetSetupController<Bull500SetupContext>({
    gameTypeKey: "BULL_500",
    rulesetVersionKey: "BULL_500_V1",
    playHref: "/games/bull-500/play",
    label: "Bull 500",
  });
}
