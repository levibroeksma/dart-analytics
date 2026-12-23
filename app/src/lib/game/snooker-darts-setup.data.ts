import { createSeatOrderSetupController } from "@lib/game/setup-controller";
import {
  SNOOKER_DARTS_MAX_GUESTS,
  SNOOKER_DARTS_MIN_GUESTS,
} from "@lib/game/snooker-darts-seats";
import type { SnookerDartsSetupContext } from "@lib/types";

/** Snooker Darts setup controller: one guest, seat 1 at the table first (`snooker-darts.md` §Config & presets); nothing else is editable. */
export function snookerDartsSetup() {
  return createSeatOrderSetupController<SnookerDartsSetupContext>(
    {
      gameTypeKey: "SNOOKER_DARTS",
      rulesetVersionKey: "SNOOKER_DARTS_V1",
      playHref: "/games/snooker-darts/play",
      label: "Snooker Darts",
    },
    { min: SNOOKER_DARTS_MIN_GUESTS, max: SNOOKER_DARTS_MAX_GUESTS },
  );
}
