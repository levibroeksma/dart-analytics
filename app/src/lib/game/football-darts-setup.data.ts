import { createGuestRequiredSetupController } from "@lib/game/setup-controller";
import { FOOTBALL_DARTS_DEFAULTS } from "@lib/game/rulesets/default-settings";
import type { FootballDartsSetupContext } from "@lib/types";

/**
 * Football Darts setup controller: the preset controller with every rule
 * locked; Start needs a guest seated. The first seat throws first.
 */
export function footballDartsSetup() {
  return createGuestRequiredSetupController<FootballDartsSetupContext>({
    gameTypeKey: "FOOTBALL_DARTS",
    rulesetVersionKey: "FOOTBALL_DARTS_V2",
    settings: FOOTBALL_DARTS_DEFAULTS,
    playHref: "/games/football-darts/play",
    label: "Football Darts",
  });
}
