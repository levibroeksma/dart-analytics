import { createGuestRequiredSetupController } from "@lib/game/setup-controller";
import { HARE_AND_HOUNDS_DEFAULTS } from "@lib/game/rulesets/default-settings";
import type { HareAndHoundsSetupContext } from "@lib/types";

/**
 * Hare and Hounds setup controller: the preset controller with every rule
 * locked; Start needs a guest seated. The seat that throws first is the Hare.
 */
export function hareAndHoundsSetup() {
  return createGuestRequiredSetupController<HareAndHoundsSetupContext>({
    gameTypeKey: "HARE_AND_HOUNDS",
    rulesetVersionKey: "HARE_AND_HOUNDS_V2",
    settings: HARE_AND_HOUNDS_DEFAULTS,
    playHref: "/games/hare-and-hounds/play",
    label: "Hare and Hounds",
  });
}
