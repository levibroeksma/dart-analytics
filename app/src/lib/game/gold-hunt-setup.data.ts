import { createGuestRequiredSetupController } from "@lib/game/setup-controller";
import { GOLD_HUNT_DEFAULTS } from "@lib/game/rulesets/default-settings";
import type { GoldHuntSetupContext } from "@lib/types";

/** Gold Hunt setup controller: the round count and the equal-gold rule; Start needs a guest seated. */
export function goldHuntSetup() {
  return createGuestRequiredSetupController<GoldHuntSetupContext>({
    gameTypeKey: "GOLD_HUNT",
    rulesetVersionKey: "GOLD_HUNT_V2",
    settings: GOLD_HUNT_DEFAULTS,
    playHref: "/games/gold-hunt/play",
    label: "Gold Hunt",
  });
}
