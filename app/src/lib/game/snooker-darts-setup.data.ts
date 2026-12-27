import { createSeatOrderSetupController } from "@lib/game/setup-controller";
import {
  SNOOKER_DARTS_MAX_GUESTS,
  SNOOKER_DARTS_MIN_GUESTS,
} from "@lib/game/snooker-darts-seats";
import { SNOOKER_DARTS_DEFAULTS } from "@lib/game/rulesets/default-settings";
import type { SnookerDartsSetupContext } from "@lib/types";

/** Snooker Darts setup controller: one guest, seat 1 at the table first (`snooker-darts.md` §Config & presets); nothing else is editable. */
export function snookerDartsSetup() {
  return createSeatOrderSetupController<SnookerDartsSetupContext>(
    {
      gameTypeKey: "SNOOKER_DARTS",
      rulesetVersionKey: "SNOOKER_DARTS_V2",
      settings: SNOOKER_DARTS_DEFAULTS,
      playHref: "/games/snooker-darts/play",
      label: "Snooker Darts",
    },
    { min: SNOOKER_DARTS_MIN_GUESTS, max: SNOOKER_DARTS_MAX_GUESTS },
  );
}
