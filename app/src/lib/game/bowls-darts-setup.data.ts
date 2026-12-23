import { createSeatOrderCountSetupController } from "@lib/game/setup-controller";
import {
  BOWLS_DARTS_MAX_GUESTS,
  BOWLS_DARTS_MIN_GUESTS,
} from "@lib/game/bowls-darts-seats";
import {
  BOWLS_DARTS_TARGET_MAX,
  BOWLS_DARTS_TARGET_MIN,
} from "@lib/game/rulesets/types";
import type { BowlsDartsSetupContext } from "@lib/types";

/** The target score a Bowls Darts game starts on (`bowls-darts.md` §Config & presets). */
const BOWLS_DARTS_DEFAULT_TARGET = 21;

/**
 * Bowls Darts setup controller: one guest in setup order (seat 1 throws the
 * first jack), plus the target score (21 by default, 1–99), sent as `target`.
 */
export function bowlsDartsSetup() {
  return createSeatOrderCountSetupController<BowlsDartsSetupContext, "target">(
    {
      gameTypeKey: "BOWLS_DARTS",
      rulesetVersionKey: "BOWLS_DARTS_V1",
      playHref: "/games/bowls-darts/play",
      label: "Bowls Darts",
    },
    { min: BOWLS_DARTS_MIN_GUESTS, max: BOWLS_DARTS_MAX_GUESTS },
    {
      key: "target",
      min: BOWLS_DARTS_TARGET_MIN,
      max: BOWLS_DARTS_TARGET_MAX,
      fallback: BOWLS_DARTS_DEFAULT_TARGET,
    },
  );
}
