import { createSeatNumbersSetupController } from "@lib/game/setup-controller";
import type { CastleSetupContext } from "@lib/types";

/**
 * Castle setup controller: the preset controller plus the two seats' castle
 * numbers. Start needs exactly one guest and two different numbers; `start`
 * is a no-op while blocked.
 */
export function castleSetup() {
  return createSeatNumbersSetupController<CastleSetupContext>({
    gameTypeKey: "CASTLE",
    rulesetVersionKey: "CASTLE_V1",
    playHref: "/games/castle/play",
    label: "Castle",
  });
}
