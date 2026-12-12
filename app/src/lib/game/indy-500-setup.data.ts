import { createGuestRequiredSetupController } from "@lib/game/setup-controller";
import type { Indy500SetupContext } from "@lib/types";

/**
 * Indy 500 setup controller: the preset controller with no per-seat options;
 * Start needs a guest seated.
 */
export function indy500Setup() {
  return createGuestRequiredSetupController<Indy500SetupContext>({
    gameTypeKey: "INDY_500",
    rulesetVersionKey: "INDY_500_V1",
    playHref: "/games/indy-500/play",
    label: "Indy 500",
  });
}
