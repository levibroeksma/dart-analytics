import { createGuestRequiredSetupController } from "@lib/game/setup-controller";
import { GOTCHA_DEFAULTS } from "@lib/game/rulesets/default-settings";
import type { GotchaSetupContext } from "@lib/types";

/** Gotcha setup controller: the target, the finish and what a kill costs; Start needs a guest seated. */
export function gotchaSetup() {
  return createGuestRequiredSetupController<GotchaSetupContext>({
    gameTypeKey: "GOTCHA",
    rulesetVersionKey: "GOTCHA_V2",
    settings: GOTCHA_DEFAULTS,
    playHref: "/games/gotcha/play",
    label: "Gotcha",
  });
}
