import { createSeatNumbersSetupController } from "@lib/game/setup-controller";
import { CASTLE_DEFAULTS } from "@lib/game/rulesets/default-settings";
import type { CastleSetupContext } from "@lib/types";

/**
 * Castle setup controller: the bricks and the bull finish as settings, plus the two seats'
 * castle numbers. Start needs exactly one guest and two different numbers; `start`
 * is a no-op while blocked.
 */
export function castleSetup() {
  return createSeatNumbersSetupController<CastleSetupContext>({
    gameTypeKey: "CASTLE",
    rulesetVersionKey: "CASTLE_V2",
    settings: CASTLE_DEFAULTS,
    playHref: "/games/castle/play",
    label: "Castle",
  });
}
