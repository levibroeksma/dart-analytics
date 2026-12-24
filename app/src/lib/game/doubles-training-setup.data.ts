import { createPresetSetupController } from "@lib/game/setup-controller";
import { targetOrderFor } from "@lib/game/target-order";
import { takeTimedRunMinutes } from "@lib/game/timed-run-duration";
import type { RulesetVersionKey } from "@lib/types";
import type { DoublesTrainingSetupContext } from "./types";

/** Whether a countdown is on offer: one player, and a mode without a game over. */
function canBeTimed(ctx: DoublesTrainingSetupContext): boolean {
  return ctx.mode !== "CHALLENGE" && ctx.guests.length === 0 && !ctx.bot;
}

function isTimed(ctx: DoublesTrainingSetupContext): boolean {
  return canBeTimed(ctx) && ctx.durationType === "MINUTES";
}

function rulesetKeyFor(ctx: DoublesTrainingSetupContext): RulesetVersionKey {
  if (isTimed(ctx)) return "DOUBLES_TRAINING_V3";
  return ctx.mode === "EASY" ? "DOUBLES_TRAINING_V1" : "DOUBLES_TRAINING_V2";
}

function durationOverrides(
  ctx: DoublesTrainingSetupContext,
): Record<string, unknown> {
  return isTimed(ctx)
    ? { duration_type: "MINUTES", duration_value: takeTimedRunMinutes(ctx) }
    : {};
}

/** Doubles Training setup. A setting the form hides is left out, never refused. */
export function doublesTrainingSetup() {
  return {
    mode: "EASY" as DoublesTrainingSetupContext["mode"],
    orderMode: "LOW_TO_HIGH" as DoublesTrainingSetupContext["orderMode"],
    durationType: "UNTIMED" as DoublesTrainingSetupContext["durationType"],
    durationValue: null as DoublesTrainingSetupContext["durationValue"],
    ...createPresetSetupController<DoublesTrainingSetupContext>({
      gameTypeKey: "DOUBLES_TRAINING",
      rulesetVersionKey: rulesetKeyFor,
      playHref: "/games/doubles-training/play",
      label: "Doubles Training",
      configOverrides: (ctx) => ({
        ...(ctx.mode === "EASY" ? {} : { mode: ctx.mode }),
        order_mode: ctx.orderMode,
        target_order: targetOrderFor(ctx.orderMode),
        ...durationOverrides(ctx),
      }),
    }),
    showsDuration(this: DoublesTrainingSetupContext): boolean {
      return canBeTimed(this);
    },
  };
}
