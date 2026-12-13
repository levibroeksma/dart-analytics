import { createGuestRequiredSetupController } from "@lib/game/setup-controller";
import type { DolfSetupContext } from "@lib/types";

/** DOLF setup controller: the guest-required preset controller; every rule is locked. */
export function dolfSetup() {
  return createGuestRequiredSetupController<DolfSetupContext>({
    gameTypeKey: "DOLF",
    rulesetVersionKey: "DOLF_V1",
    playHref: "/games/dolf/play",
    label: "DOLF",
  });
}
