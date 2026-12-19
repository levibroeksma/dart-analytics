import {
  clampRoundCount,
  createSeatOrderSetupController,
} from "@lib/game/setup-controller";
import {
  POKER_DARTS_MAX_GUESTS,
  POKER_DARTS_MIN_GUESTS,
} from "@lib/game/poker-darts-seats";
import {
  POKER_DARTS_ROUNDS_MAX,
  POKER_DARTS_ROUNDS_MIN,
} from "@lib/game/rulesets/types";
import type { PokerDartsSetupContext } from "@lib/types";

/** The round count a Poker Darts game starts on (`poker-darts.md` §Config & presets). */
const POKER_DARTS_DEFAULT_ROUNDS = 5;

/**
 * Poker Darts setup controller: one to three guests in setup order, plus the
 * round count (5 by default, 1–20), sent as `rounds`.
 */
export function pokerDartsSetup() {
  return {
    ...createSeatOrderSetupController<PokerDartsSetupContext>(
      {
        gameTypeKey: "POKER_DARTS",
        rulesetVersionKey: "POKER_DARTS_V1",
        playHref: "/games/poker-darts/play",
        label: "Poker Darts",
        configOverrides: (ctx) => ({
          rounds: clampRoundCount(
            ctx.rounds,
            POKER_DARTS_ROUNDS_MIN,
            POKER_DARTS_ROUNDS_MAX,
            POKER_DARTS_DEFAULT_ROUNDS,
          ),
        }),
      },
      { min: POKER_DARTS_MIN_GUESTS, max: POKER_DARTS_MAX_GUESTS },
    ),
    rounds: POKER_DARTS_DEFAULT_ROUNDS,
  };
}
