import { createPresetSetupController } from "@lib/game/setup-controller";
import { takeTimedRunMinutes } from "@lib/game/timed-run-duration";
import type { BaseballSetupContext } from "./types";

/** Baseball Darts setup. Time starts the solo V2; nine innings, or a seated guest, starts V1. */
export function baseballSetup() {
  return {
    durationType: "UNTIMED" as BaseballSetupContext["durationType"],
    durationValue: null as BaseballSetupContext["durationValue"],
    isTimed(this: BaseballSetupContext): boolean {
      return this.durationType === "MINUTES" && this.guests.length === 0;
    },
    ...createPresetSetupController<BaseballSetupContext>({
      gameTypeKey: "BASEBALL",
      rulesetVersionKey: (ctx) =>
        ctx.isTimed() ? "BASEBALL_V2" : "BASEBALL_V1",
      playHref: "/games/baseball/play",
      label: "Baseball Darts",
      configOverrides: (ctx) =>
        ctx.isTimed()
          ? {
              duration_type: "MINUTES",
              duration_value: takeTimedRunMinutes(ctx),
            }
          : undefined,
    }),
  };
}
