import { createGuestRequiredSetupController } from "@lib/game/setup-controller";
import type { GolfDartsSetupContext } from "@lib/types";

/** Golf Darts setup controller: the guest-required preset controller; every rule is locked. */
export function golfDartsSetup() {
  return createGuestRequiredSetupController<GolfDartsSetupContext>({
    gameTypeKey: "GOLF_DARTS",
    rulesetVersionKey: "GOLF_DARTS_V1",
    playHref: "/games/golf-darts/play",
    label: "Golf Darts",
  });
}
