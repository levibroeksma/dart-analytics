import { createGuestRequiredSetupController } from "@lib/game/setup-controller";
import type { ScramSetupContext } from "@lib/types";

/**
 * Scram setup controller: every rule locked; Start needs a guest seated, and
 * the seat chosen to throw first is the first Stopper (`scram.md` §Config &
 * presets).
 */
export function scramSetup() {
  return createGuestRequiredSetupController<ScramSetupContext>({
    gameTypeKey: "SCRAM",
    rulesetVersionKey: "SCRAM_V1",
    playHref: "/games/scram/play",
    label: "Scram",
  });
}
