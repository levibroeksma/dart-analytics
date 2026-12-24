import { createPresetSetupController } from "@lib/game/setup-controller";
import { targetOrderFor } from "@lib/game/target-order";
import type { SinglesTrainingSetupContext } from "./types";

/** The scoring value to send: Accuracy needs a captured location, so the keypad falls back to Standard. */
function scoringModeFor(
  ctx: SinglesTrainingSetupContext,
): SinglesTrainingSetupContext["scoringMode"] {
  const { captureModeKey } = ctx.$store.settings;
  return ctx.scoringMode === "ACCURACY" && captureModeKey !== "ANALYTICS"
    ? "STANDARD"
    : ctx.scoringMode;
}

/** The target set to send: 180 has no value for a bull, so it always plays 1-20. */
function targetSetFor(
  ctx: SinglesTrainingSetupContext,
): SinglesTrainingSetupContext["targetSet"] {
  return ctx.scoringMode === "ONE_EIGHTY" ? "NUMBERS_ONLY" : ctx.targetSet;
}

export function singlesTrainingSetup() {
  return {
    orderMode: "LOW_TO_HIGH" as SinglesTrainingSetupContext["orderMode"],
    targetSet: "NUMBERS_AND_BULL" as SinglesTrainingSetupContext["targetSet"],
    difficulty: "EASY" as SinglesTrainingSetupContext["difficulty"],
    scoringMode: "STANDARD" as SinglesTrainingSetupContext["scoringMode"],
    ...createPresetSetupController<SinglesTrainingSetupContext>({
      gameTypeKey: "SINGLES_TRAINING",
      rulesetVersionKey: "SINGLES_V4",
      playHref: "/games/singles-training/play",
      label: "Singles Training",
      configOverrides: (ctx) => {
        const targetSet = targetSetFor(ctx);
        return {
          order_mode: ctx.orderMode,
          target_set: targetSet,
          target_order: targetOrderFor(ctx.orderMode, targetSet),
          difficulty: ctx.difficulty,
          scoring_mode: scoringModeFor(ctx),
        };
      },
    }),
  };
}
