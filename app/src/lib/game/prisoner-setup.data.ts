import { createGuestRequiredSetupController } from "@lib/game/setup-controller";
import type { PrisonerSetupContext } from "@lib/types";

/**
 * Prisoner setup controller: the preset controller with no per-seat
 * options; Start needs a guest seated.
 */
export function prisonerSetup() {
  return createGuestRequiredSetupController<PrisonerSetupContext>({
    gameTypeKey: "PRISONER",
    rulesetVersionKey: "PRISONER_V1",
    playHref: "/games/prisoner/play",
    label: "Prisoner",
  });
}
