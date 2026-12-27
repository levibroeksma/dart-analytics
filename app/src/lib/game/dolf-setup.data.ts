import { createGuestRequiredSetupController } from "@lib/game/setup-controller";
import { DOLF_DEFAULTS } from "@lib/game/rulesets/default-settings";
import type { DolfSetupContext } from "@lib/types";

/** DOLF setup controller: the guest-required preset controller; the holes and the bull bonus are settings. */
export function dolfSetup() {
  return createGuestRequiredSetupController<DolfSetupContext>({
    gameTypeKey: "DOLF",
    rulesetVersionKey: "DOLF_V2",
    settings: DOLF_DEFAULTS,
    playHref: "/games/dolf/play",
    label: "DOLF",
  });
}
