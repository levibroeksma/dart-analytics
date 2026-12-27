import { createGuestRequiredSetupController } from "@lib/game/setup-controller";
import { GOLF_DARTS_DEFAULTS } from "@lib/game/rulesets/default-settings";
import type { GolfDartsSetupContext } from "@lib/types";

/**
 * Golf Darts setup controller: the guest-required preset controller; the holes
 * and the inner single are settings. Only the board tells the inner single
 * apart, so outside ANALYTICS it is sent as any other single.
 */
export function golfDartsSetup() {
  return createGuestRequiredSetupController<GolfDartsSetupContext>({
    gameTypeKey: "GOLF_DARTS",
    rulesetVersionKey: "GOLF_DARTS_V2",
    settings: GOLF_DARTS_DEFAULTS,
    playHref: "/games/golf-darts/play",
    label: "Golf Darts",
    configOverrides: (ctx) =>
      ctx.$store.settings.captureModeKey === "ANALYTICS"
        ? undefined
        : { inner_single: GOLF_DARTS_DEFAULTS.innerSingle },
  });
}
