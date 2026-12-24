import { createPresetSetupController } from "@lib/game/setup-controller";
import { targetOrderFor } from "@lib/game/target-order";
import type { DoublesTrainingSetupContext } from "./types";

export function doublesTrainingSetup() {
  return {
    mode: "EASY" as DoublesTrainingSetupContext["mode"],
    orderMode: "LOW_TO_HIGH" as DoublesTrainingSetupContext["orderMode"],
    ...createPresetSetupController<DoublesTrainingSetupContext>({
      gameTypeKey: "DOUBLES_TRAINING",
      rulesetVersionKey: (ctx) =>
        ctx.mode === "EASY" ? "DOUBLES_TRAINING_V1" : "DOUBLES_TRAINING_V2",
      playHref: "/games/doubles-training/play",
      label: "Doubles Training",
      configOverrides: (ctx) => ({
        ...(ctx.mode === "EASY" ? {} : { mode: ctx.mode }),
        order_mode: ctx.orderMode,
        target_order: targetOrderFor(ctx.orderMode),
      }),
    }),
  };
}
