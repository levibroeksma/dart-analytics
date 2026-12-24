import { createPresetSetupController } from "@lib/game/setup-controller";
import { clampToBounds } from "./duration-clamp";
import {
  SHANGHAI_DEFAULT_MINUTES,
  SHANGHAI_MINUTES,
} from "./shanghai-duration";
import { SHANGHAI_RANGES } from "./shanghai-ranges.data";
import type { ShanghaiSetupContext } from "./types";

/** The clock's wire keys: null minutes unless the game is timed. */
function clockOverrides(ctx: ShanghaiSetupContext) {
  if (!ctx.isTimed()) return { duration_type: "UNTIMED", duration_value: null };
  const { value } = clampToBounds(SHANGHAI_MINUTES, ctx.durationValue);
  return { duration_type: "MINUTES", duration_value: value };
}

/**
 * Shanghai setup. A timed game is solo and score-only, so a second seat or
 * the clock overrules the setting the form then hides.
 */
export function shanghaiSetup() {
  return {
    difficulty: "NORMAL" as ShanghaiSetupContext["difficulty"],
    range: "1-20" as ShanghaiSetupContext["range"],
    winRule: "INSTANT" as ShanghaiSetupContext["winRule"],
    durationType: "UNTIMED" as ShanghaiSetupContext["durationType"],
    durationValue: SHANGHAI_DEFAULT_MINUTES as number | null,
    isTimed(this: ShanghaiSetupContext): boolean {
      return (
        this.durationType === "MINUTES" && this.guests.length === 0 && !this.bot
      );
    },
    ...createPresetSetupController<ShanghaiSetupContext>({
      gameTypeKey: "SHANGHAI",
      rulesetVersionKey: "SHANGHAI_V4",
      playHref: "/games/shanghai/play",
      label: "Shanghai",
      configOverrides: (ctx) => {
        const range =
          SHANGHAI_RANGES.find((entry) => entry.value === ctx.range) ??
          SHANGHAI_RANGES[0];
        return {
          difficulty: ctx.difficulty,
          range_start: range.rangeStart,
          range_end: range.rangeEnd,
          instant_win: ctx.winRule === "INSTANT" && !ctx.isTimed(),
          ...clockOverrides(ctx),
        };
      },
    }),
  };
}
