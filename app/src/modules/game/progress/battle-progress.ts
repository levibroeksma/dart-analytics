import type { WarfareEngineConfig } from "@lib/types";
import {
  battleshipFleetOf,
  foldBattleshipDartsState,
  shipsIn,
} from "@modules/game/battleship-darts.engine.module";
import { foldBlackjackDartsState } from "@modules/game/blackjack-darts.engine.module";
import { foldPokerDartsState } from "@modules/game/poker-darts.engine.module";
import { foldWarfareState } from "@modules/game/warfare.engine.module";
import type { EngineFacts, SessionProgress } from "@modules/types";
import {
  activeOf,
  big,
  countOf,
  playersLabel,
  seatProgress,
  soloOr,
} from "./progress-kit";

const battleshipDarts = seatProgress({
  fold: foldBattleshipDartsState,
  value: "sunk",
  label: "SUNK",
  detail: ({ config }) => [
    soloOr(config),
    `First to sink ${shipsIn(battleshipFleetOf(config))}`,
  ],
});

function warfare(
  config: WarfareEngineConfig,
  facts: EngineFacts,
): SessionProgress {
  const seat = activeOf(foldWarfareState(facts, config));
  return {
    detail: `1v1 · ${seat?.army === "BOTTOM" ? "Bottom" : "Top"}`,
    big: big(seat?.alive.length, "SOLDIERS"),
  };
}

const blackjackDarts = seatProgress({
  fold: foldBlackjackDartsState,
  value: "total",
  label: "TOTAL",
  detail: ({ state, config }) => {
    const left = state.seats.filter((each) => !each.done).length;
    return [
      playersLabel(config),
      state.rounds > 1 ? `Round ${state.round} of ${state.rounds}` : "",
      left > 0 ? `${left} to throw` : "",
    ];
  },
});

const pokerDarts = seatProgress({
  fold: foldPokerDartsState,
  value: "points",
  label: "POINTS",
  detail: ({ state, config }) => [
    playersLabel(config),
    state.suddenDeath
      ? "Sudden death"
      : countOf("Round", state.round, config.rounds),
  ],
});

/** Session summaries of the battle and card games, by ruleset version. */
export const battleProgress = {
  BATTLESHIP_DARTS_V1: battleshipDarts,
  BATTLESHIP_DARTS_V2: battleshipDarts,
  WARFARE_V1: warfare,
  WARFARE_V2: warfare,
  BLACKJACK_DARTS_V1: blackjackDarts,
  BLACKJACK_DARTS_V2: blackjackDarts,
  POKER_DARTS_V1: pokerDarts,
};
