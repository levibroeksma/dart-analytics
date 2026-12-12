import { createGuestRequiredSetupController } from "@lib/game/setup-controller";
import type { FivesSetupContext } from "@lib/types";

/**
 * Fives setup controller: the preset controller with no per-seat options;
 * Start needs a guest seated.
 */
export function fivesSetup() {
  return createGuestRequiredSetupController<FivesSetupContext>({
    gameTypeKey: "FIVES",
    rulesetVersionKey: "FIVES_V1",
    playHref: "/games/fives/play",
    label: "Fives",
  });
}
