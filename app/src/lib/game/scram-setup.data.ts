import { createGuestRequiredSetupController } from "@lib/game/setup-controller";
import { SCRAM_DEFAULTS } from "@lib/game/rulesets/default-settings";
import type { ScramSetupContext } from "@lib/types";

/**
 * Scram setup controller: the targets, the marks to close and the closing order are settings; Start needs a guest seated, and
 * the seat chosen to throw first is the first Stopper (`scram.md` §Config &
 * presets).
 */
export function scramSetup() {
  return createGuestRequiredSetupController<ScramSetupContext>({
    gameTypeKey: "SCRAM",
    rulesetVersionKey: "SCRAM_V2",
    settings: SCRAM_DEFAULTS,
    playHref: "/games/scram/play",
    label: "Scram",
  });
}
