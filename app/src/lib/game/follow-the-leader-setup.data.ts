import { createGuestRequiredSetupController } from "@lib/game/setup-controller";
import { FOLLOW_THE_LEADER_DEFAULTS } from "@lib/game/rulesets/default-settings";
import type { FollowTheLeaderSetupContext } from "@lib/types";

/**
 * Follow the Leader setup controller: the preset controller with no per-seat
 * options; Start needs a guest seated.
 */
export function followTheLeaderSetup() {
  return createGuestRequiredSetupController<FollowTheLeaderSetupContext>({
    gameTypeKey: "FOLLOW_THE_LEADER",
    rulesetVersionKey: "FOLLOW_THE_LEADER_V2",
    settings: FOLLOW_THE_LEADER_DEFAULTS,
    playHref: "/games/follow-the-leader/play",
    label: "Follow the Leader",
  });
}
