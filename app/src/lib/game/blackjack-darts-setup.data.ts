import { createSeatOrderSetupController } from "@lib/game/setup-controller";
import {
  BLACKJACK_DARTS_MAX_GUESTS,
  BLACKJACK_DARTS_MIN_GUESTS,
} from "@lib/game/blackjack-darts-seats";
import { BLACKJACK_DARTS_DEFAULTS } from "@lib/game/rulesets/default-settings";
import type { BlackjackDartsSetupContext } from "@lib/types";

/** Blackjack Darts setup controller: one to three guests, thrown in setup order, and the round count (`blackjack-darts.md` §Config & presets). */
export function blackjackDartsSetup() {
  return createSeatOrderSetupController<BlackjackDartsSetupContext>(
    {
      gameTypeKey: "BLACKJACK_DARTS",
      rulesetVersionKey: "BLACKJACK_DARTS_V2",
      settings: BLACKJACK_DARTS_DEFAULTS,
      playHref: "/games/blackjack-darts/play",
      label: "Blackjack Darts",
    },
    { min: BLACKJACK_DARTS_MIN_GUESTS, max: BLACKJACK_DARTS_MAX_GUESTS },
  );
}
