import { createGuestRequiredSetupController } from "@lib/game/setup-controller";
import { ENGLISH_CRICKET_DEFAULTS } from "@lib/game/rulesets/default-settings";
import type { EnglishCricketSetupContext } from "@lib/types";

/**
 * English Cricket setup controller: the preset controller with every rule
 * locked; Start needs a guest seated. The first seat bats first.
 */
export function englishCricketSetup() {
  return createGuestRequiredSetupController<EnglishCricketSetupContext>({
    gameTypeKey: "ENGLISH_CRICKET",
    rulesetVersionKey: "ENGLISH_CRICKET_V2",
    settings: ENGLISH_CRICKET_DEFAULTS,
    playHref: "/games/english-cricket/play",
    label: "English Cricket",
  });
}
