import { createSeatNumbersSetupController } from "@lib/game/setup-controller";
import type { KillerSetupContext } from "@lib/types";

/**
 * Killer setup controller: the preset controller plus the two seats' target
 * numbers. Start needs exactly one guest and two different numbers; `start`
 * is a no-op while blocked.
 */
export function killerSetup() {
  return createSeatNumbersSetupController<KillerSetupContext>({
    gameTypeKey: "KILLER",
    rulesetVersionKey: "KILLER_V1",
    playHref: "/games/killer/play",
    label: "Killer",
  });
}
