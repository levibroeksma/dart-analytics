import { createGuestRequiredSetupController } from "@lib/game/setup-controller";
import type { WarfareSetupContext } from "@lib/types";

/**
 * Warfare setup controller: the guest-required preset controller plus the
 * player's army (Top by default), sent as `player_army`; the guest holds the
 * other half of the board.
 */
export function warfareSetup() {
  return {
    ...createGuestRequiredSetupController<WarfareSetupContext>({
      gameTypeKey: "WARFARE",
      rulesetVersionKey: "WARFARE_V1",
      playHref: "/games/warfare/play",
      label: "Warfare",
      configOverrides: (ctx) => ({ player_army: ctx.playerArmy }),
    }),
    playerArmy: "TOP" as WarfareSetupContext["playerArmy"],
  };
}
