import { createGuestRequiredSetupController } from "@lib/game/setup-controller";
import type { FollowTheLeaderSetupContext } from "@lib/types";

/**
 * Follow the Leader setup controller: the preset controller with no per-seat
 * options; Start needs a guest seated.
 */
export function followTheLeaderSetup() {
  return createGuestRequiredSetupController<FollowTheLeaderSetupContext>({
    gameTypeKey: "FOLLOW_THE_LEADER",
    rulesetVersionKey: "FOLLOW_THE_LEADER_V1",
    playHref: "/games/follow-the-leader/play",
    label: "Follow the Leader",
  });
}
