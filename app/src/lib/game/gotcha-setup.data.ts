import { createGuestRequiredSetupController } from "@lib/game/setup-controller";
import type { GotchaSetupContext } from "@lib/types";

/**
 * Gotcha setup controller: the preset controller with no per-seat options;
 * Start needs a guest seated.
 */
export function gotchaSetup() {
  return createGuestRequiredSetupController<GotchaSetupContext>({
    gameTypeKey: "GOTCHA",
    rulesetVersionKey: "GOTCHA_V1",
    playHref: "/games/gotcha/play",
    label: "Gotcha",
  });
}
