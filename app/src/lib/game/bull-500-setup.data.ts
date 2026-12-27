import { createPresetSetupController } from "@lib/game/setup-controller";
import { takeTimedRunMinutes } from "@lib/game/timed-run-duration";
import { BULL_500_DEFAULTS } from "@lib/game/rulesets/default-settings";
import type { Bull500SetupContext } from "@lib/types";

/** Bull 500 setup controller: the preset controller, one seat, the target, the live number and the clock. */
export function bull500Setup() {
  return {
    ...createPresetSetupController<Bull500SetupContext>({
      gameTypeKey: "BULL_500",
      rulesetVersionKey: "BULL_500_V3",
      settings: BULL_500_DEFAULTS,
      playHref: "/games/bull-500/play",
      label: "Bull 500",
      configOverrides: (ctx) => {
        if (ctx.durationType === "UNTIMED") {
          return { duration_type: "UNTIMED", duration_value: null };
        }
        return {
          duration_type: "MINUTES",
          duration_value: takeTimedRunMinutes(ctx),
        };
      },
    }),
    durationType: "UNTIMED" as Bull500SetupContext["durationType"],
    durationValue: null as Bull500SetupContext["durationValue"],
  };
}
