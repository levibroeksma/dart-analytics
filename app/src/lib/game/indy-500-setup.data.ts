import { createGuestRequiredSetupController } from "@lib/game/setup-controller";
import { INDY_500_DEFAULTS } from "@lib/game/rulesets/default-settings";
import type { Indy500SetupContext } from "@lib/types";

/** Pit stops split the race in five: every 100 to 500, every 50 to 250. */
const STOPS_PER_RACE = 5;

/**
 * Indy 500 setup controller: the race, whose pit stops come with it, and the
 * pit stop target; Start needs a guest seated.
 */
export function indy500Setup() {
  return createGuestRequiredSetupController<Indy500SetupContext>({
    gameTypeKey: "INDY_500",
    rulesetVersionKey: "INDY_500_V2",
    settings: {
      target: INDY_500_DEFAULTS.target,
      pitStop: INDY_500_DEFAULTS.pitStop,
    },
    playHref: "/games/indy-500/play",
    label: "Indy 500",
    configOverrides: ({ settings: { target, pitStop } }) => ({
      pit_interval: Number(target) / STOPS_PER_RACE,
      pit_stop: pitStop === "BULL" ? pitStop : Number(pitStop),
    }),
  });
}
