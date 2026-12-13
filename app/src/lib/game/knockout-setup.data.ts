import { createPresetSetupController } from "@lib/game/setup-controller";
import { addTypedGuest } from "@lib/game/guest-list";
import {
  KNOCKOUT_MAX_GUESTS,
  KNOCKOUT_MIN_GUESTS,
} from "@lib/game/knockout-seats";
import type { KnockoutSetupContext } from "@lib/types";

/**
 * Knockout setup controller: the preset controller with every rule locked.
 * Start needs two or three guests; seat order is the setup order and seat 1
 * opens (`knockout.md` §Config & presets), so Start skips the two-sided
 * starter step.
 */
export function knockoutSetup() {
  const base = createPresetSetupController<KnockoutSetupContext>({
    gameTypeKey: "KNOCKOUT",
    rulesetVersionKey: "KNOCKOUT_V1",
    playHref: "/games/knockout/play",
    label: "Knockout",
  });
  return {
    ...base,

    canStart(this: KnockoutSetupContext) {
      const guests = this.guests.length;
      return guests >= KNOCKOUT_MIN_GUESTS && guests <= KNOCKOUT_MAX_GUESTS;
    },

    addGuest(this: KnockoutSetupContext) {
      addTypedGuest(this, KNOCKOUT_MAX_GUESTS);
    },

    async beginStart(this: KnockoutSetupContext) {
      if (!this.canStart()) return;
      await base.start.call(this);
    },
  };
}
