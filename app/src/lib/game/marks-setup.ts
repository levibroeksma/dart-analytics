import { createPresetSetupController } from "@lib/game/setup-controller";
import { takeTimedRunMinutes } from "./timed-run-duration";
import type { RulesetVersionKey } from "@lib/types";
import type { TimedMarksSetupContext } from "./types";

/** Whether the form starts a run against the clock: Time picked and nobody else seated. */
function isTimed(ctx: TimedMarksSetupContext): boolean {
  return ctx.durationType === "MINUTES" && ctx.guests.length === 0 && !ctx.bot;
}

/**
 * The setup controller of a marks game with a solo, a two-seat and a timed
 * ruleset version (Cricket): a seated guest or DartBot starts `duel` and
 * ignores the format, Time starts `timed` with the clamped minutes, anything
 * else starts `solo`.
 */
export function marksSetupController(options: {
  gameTypeKey: string;
  playHref: string;
  label: string;
  versions: Record<"solo" | "duel" | "timed", RulesetVersionKey>;
}) {
  const { versions, ...shared } = options;
  return {
    durationType: "UNTIMED" as TimedMarksSetupContext["durationType"],
    durationValue: null as TimedMarksSetupContext["durationValue"],
    ...createPresetSetupController<TimedMarksSetupContext>({
      ...shared,
      rulesetVersionKey: (ctx) => {
        if (isTimed(ctx)) return versions.timed;
        return ctx.guests.length > 0 || ctx.bot ? versions.duel : versions.solo;
      },
      configOverrides: (ctx) => {
        if (!isTimed(ctx)) return undefined;
        return {
          duration_type: "MINUTES",
          duration_value: takeTimedRunMinutes(ctx),
        };
      },
    }),
  };
}
