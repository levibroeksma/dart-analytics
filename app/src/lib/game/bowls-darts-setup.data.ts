import { createSeatOrderSetupController } from "@lib/game/setup-controller";
import {
  BOWLS_DARTS_MAX_GUESTS,
  BOWLS_DARTS_MIN_GUESTS,
} from "@lib/game/bowls-darts-seats";
import { BOWLS_DARTS_DEFAULTS } from "@lib/game/rulesets/default-settings";
import type { BowlsDartsSetupContext } from "@lib/types";

/**
 * Bowls Darts setup controller: one guest in setup order (seat 1 throws the
 * first jack); the target score and how an end scores are settings
 * (`bowls-darts.md` §Config & presets).
 */
export function bowlsDartsSetup() {
  return createSeatOrderSetupController<BowlsDartsSetupContext>(
    {
      gameTypeKey: "BOWLS_DARTS",
      rulesetVersionKey: "BOWLS_DARTS_V2",
      settings: BOWLS_DARTS_DEFAULTS,
      playHref: "/games/bowls-darts/play",
      label: "Bowls Darts",
    },
    { min: BOWLS_DARTS_MIN_GUESTS, max: BOWLS_DARTS_MAX_GUESTS },
  );
}
