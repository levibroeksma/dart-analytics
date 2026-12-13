import { createGuestRequiredSetupController } from "@lib/game/setup-controller";
import type { OversSetupContext } from "@lib/types";

/** Overs setup controller: the guest-required preset controller; every rule is locked. */
export function oversSetup() {
  return createGuestRequiredSetupController<OversSetupContext>({
    gameTypeKey: "OVERS",
    rulesetVersionKey: "OVERS_V1",
    playHref: "/games/overs/play",
    label: "Overs",
  });
}
