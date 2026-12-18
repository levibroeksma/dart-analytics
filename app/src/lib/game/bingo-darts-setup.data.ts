import { createSeatOrderSetupController } from "@lib/game/setup-controller";
import {
  BINGO_DARTS_MAX_GUESTS,
  BINGO_DARTS_MIN_GUESTS,
  dealBingoCards,
} from "@lib/game/bingo-darts-seats";
import type { BingoDartsSetupContext } from "@lib/types";

/**
 * Bingo Darts setup controller: one to three guests in setup order; Start
 * deals one card per seat at random and sends them as `cards`, in seat order
 * (`bingo-darts.md` §Config & presets).
 */
export function bingoDartsSetup() {
  return createSeatOrderSetupController<BingoDartsSetupContext>(
    {
      gameTypeKey: "BINGO_DARTS",
      rulesetVersionKey: "BINGO_DARTS_V1",
      playHref: "/games/bingo-darts/play",
      label: "Bingo Darts",
      configOverrides: (ctx) => ({
        cards: dealBingoCards(ctx.guests.length + 1),
      }),
    },
    { min: BINGO_DARTS_MIN_GUESTS, max: BINGO_DARTS_MAX_GUESTS },
  );
}
