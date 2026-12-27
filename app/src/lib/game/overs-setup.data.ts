import { createGuestRequiredSetupController } from "@lib/game/setup-controller";
import { OVERS_DEFAULTS } from "@lib/game/rulesets/default-settings";
import type { OversSetupContext } from "@lib/types";

/** Overs setup controller: the guest-required preset controller; the lives and the direction are settings. */
export function oversSetup() {
  return createGuestRequiredSetupController<OversSetupContext>({
    gameTypeKey: "OVERS",
    rulesetVersionKey: "OVERS_V2",
    settings: OVERS_DEFAULTS,
    playHref: "/games/overs/play",
    label: "Overs",
  });
}
