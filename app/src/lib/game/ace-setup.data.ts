import { createGuestRequiredSetupController } from "@lib/game/setup-controller";
import { mintAceDrawSeed } from "@lib/game/ace-seats";
import { ACE_DEFAULTS } from "@lib/game/rulesets/default-settings";
import type { AceSetupContext } from "@lib/types";

/**
 * Ace setup controller: the round count and the equal-totals rule. The draw
 * seed is minted at Start and sent beside them, since the preset carries
 * none. Start needs a guest seated.
 */
export function aceSetup() {
  return createGuestRequiredSetupController<AceSetupContext>({
    gameTypeKey: "ACE",
    rulesetVersionKey: "ACE_V2",
    settings: ACE_DEFAULTS,
    playHref: "/games/ace/play",
    label: "Ace",
    configOverrides: () => ({ draw_seed: mintAceDrawSeed() }),
  });
}
