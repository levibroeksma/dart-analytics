import { createSeatOrderSetupController } from "@lib/game/setup-controller";
import {
  MULLIGAN_DEFAULT_NUMBERS,
  MULLIGAN_MAX_GUESTS,
  MULLIGAN_MIN_GUESTS,
  isMulliganNumberList,
} from "@lib/game/mulligan-seats";
import { MULLIGAN_DEFAULTS } from "@lib/game/rulesets/default-settings";
import type { MulliganSetupContext } from "@lib/types";

/**
 * Mulligan setup controller: one to three guests in setup order, and the six
 * numbers in closing order (preset 20 down to 15), sent as `numbers`; Start
 * needs the seats and six different numbers (`mulligan.md` §Config & presets).
 */
export function mulliganSetup() {
  const base = createSeatOrderSetupController<MulliganSetupContext>(
    {
      gameTypeKey: "MULLIGAN",
      rulesetVersionKey: "MULLIGAN_V2",
      settings: MULLIGAN_DEFAULTS,
      playHref: "/games/mulligan/play",
      label: "Mulligan",
      configOverrides: (ctx) => ({ numbers: ctx.numbers.map(Number) }),
    },
    { min: MULLIGAN_MIN_GUESTS, max: MULLIGAN_MAX_GUESTS },
  );
  return {
    ...base,
    numbers: [...MULLIGAN_DEFAULT_NUMBERS],

    numbersValid(this: MulliganSetupContext) {
      return isMulliganNumberList(this.numbers.map(Number));
    },

    canStart(this: MulliganSetupContext) {
      return base.canStart.call(this) && this.numbersValid();
    },
  };
}
