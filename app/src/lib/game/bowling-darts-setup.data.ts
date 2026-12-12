import { createGuestRequiredSetupController } from "@lib/game/setup-controller";
import type { BowlingDartsSetupContext } from "@lib/types";

/**
 * Bowling Darts setup controller: the guest-required preset controller plus
 * the alley number, which has no default (`bowling-darts.md` §Config &
 * presets) and is sent as `alley_number`; Start needs a guest and a number.
 */
export function bowlingDartsSetup() {
  const base = createGuestRequiredSetupController<BowlingDartsSetupContext>({
    gameTypeKey: "BOWLING_DARTS",
    rulesetVersionKey: "BOWLING_DARTS_V1",
    playHref: "/games/bowling-darts/play",
    label: "Bowling Darts",
    configOverrides: (ctx) => ({ alley_number: ctx.alleyNumber }),
  });
  return {
    ...base,
    alleyNumber: null as BowlingDartsSetupContext["alleyNumber"],

    canStart(this: BowlingDartsSetupContext) {
      return this.guests.length > 0 && this.alleyNumber !== null;
    },
  };
}
