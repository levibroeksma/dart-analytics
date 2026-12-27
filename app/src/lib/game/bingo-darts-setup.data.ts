import { createSeatOrderSetupController } from "@lib/game/setup-controller";
import {
  BINGO_DARTS_MAX_GUESTS,
  BINGO_DARTS_MIN_GUESTS,
  bingoCardLimit,
  dealBingoCards,
} from "@lib/game/bingo-darts-seats";
import { BINGO_DARTS_DEFAULTS } from "@lib/game/rulesets/default-settings";
import { BINGO_CARD_SIZE_MIN } from "@lib/game/rulesets/types";
import type { BingoDartsSetupContext } from "@lib/types";

/** The cards Start sends: dealt for the seats, each in ascending order unless the numbers close as dealt. */
function dealtCards(ctx: BingoDartsSetupContext): number[][] {
  const cards = dealBingoCards(ctx.guests.length + 1, {
    size: Number(ctx.cardSize),
    deal: ctx.cardDeal,
  });
  return ctx.settings.order === "AS_DEALT"
    ? cards
    : cards.map((card) => card.sort((a, b) => a - b));
}

/**
 * Bingo Darts setup controller: one to three guests in setup order, and the
 * cards: different or the same for all, how many numbers on one, and the
 * closing order. Start deals the cards at random and sends them in seat order;
 * it is blocked while 1–20 cannot fill them (`bingo-darts.md` §Config &
 * presets).
 */
export function bingoDartsSetup() {
  const base = createSeatOrderSetupController<BingoDartsSetupContext>(
    {
      gameTypeKey: "BINGO_DARTS",
      rulesetVersionKey: "BINGO_DARTS_V2",
      settings: BINGO_DARTS_DEFAULTS,
      playHref: "/games/bingo-darts/play",
      label: "Bingo Darts",
      configOverrides: (ctx) => ({ cards: dealtCards(ctx) }),
    },
    { min: BINGO_DARTS_MIN_GUESTS, max: BINGO_DARTS_MAX_GUESTS },
  );
  return {
    ...base,
    cardDeal: "DIFFERENT" as BingoDartsSetupContext["cardDeal"],
    cardSize: BINGO_CARD_SIZE_MIN,

    cardLimit(this: BingoDartsSetupContext) {
      return bingoCardLimit(this.guests.length + 1, this.cardDeal);
    },

    canStart(this: BingoDartsSetupContext) {
      return (
        base.canStart.call(this) && Number(this.cardSize) <= this.cardLimit()
      );
    },
  };
}
