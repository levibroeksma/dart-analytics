import { createGuestRequiredSetupController } from "@lib/game/setup-controller";
import { FIVES_DEFAULTS } from "@lib/game/rulesets/default-settings";
import type { FivesSetupContext } from "@lib/types";

/** Fives setup controller: the target, the finish and the off-board rule; Start needs a guest seated. */
export function fivesSetup() {
  return createGuestRequiredSetupController<FivesSetupContext>({
    gameTypeKey: "FIVES",
    rulesetVersionKey: "FIVES_V2",
    settings: FIVES_DEFAULTS,
    playHref: "/games/fives/play",
    label: "Fives",
  });
}
