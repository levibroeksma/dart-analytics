import { createPresetSetupController } from "@lib/game/setup-controller";
import { bull500Minutes } from "@lib/game/bull-500-duration";
import type { Bull500SetupContext } from "@lib/types";

/** Bull 500 setup controller: the preset controller, one seat, every rule locked but the clock. */
export function bull500Setup() {
  return {
    ...createPresetSetupController<Bull500SetupContext>({
      gameTypeKey: "BULL_500",
      rulesetVersionKey: "BULL_500_V2",
      playHref: "/games/bull-500/play",
      label: "Bull 500",
      configOverrides: (ctx) => {
        if (ctx.durationType === "UNTIMED") {
          return { duration_type: "UNTIMED", duration_value: null };
        }
        const minutes = bull500Minutes(ctx.durationValue);
        ctx.durationValue = minutes;
        return { duration_type: "MINUTES", duration_value: minutes };
      },
    }),
    durationType: "UNTIMED" as Bull500SetupContext["durationType"],
    durationValue: null as Bull500SetupContext["durationValue"],
  };
}
