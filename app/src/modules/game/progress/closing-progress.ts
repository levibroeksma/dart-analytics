import { joinSubtitle } from "@lib/game/play-subtitle";
import {
  closedCount,
  foldBingoDartsState,
} from "@modules/game/bingo-darts.engine.module";
import { foldMulliganState } from "@modules/game/mulligan.engine.module";
import {
  NEIGHBOURS_TARGETS,
  foldNeighboursState,
  targetsMarked,
} from "@modules/game/neighbours.engine.module";
import { foldNoughtsAndCrossesState } from "@modules/game/noughts-and-crosses.engine.module";
import {
  closedBeds,
  foldShoveHapennyState,
} from "@modules/game/shove-hapenny.engine.module";
import type {
  EngineFacts,
  MultiSeatState,
  SeatState,
  SessionProgress,
} from "@modules/types";
import {
  activeOf,
  big,
  playersLabel,
  seatProgress,
  soloOr,
} from "./progress-kit";

/** A summary whose headline counts what the thrower's seat has closed. */
function closingProgress<
  TConfig extends { seats: readonly unknown[] },
  TSeat extends SeatState,
>(
  fold: (facts: EngineFacts, config: TConfig) => MultiSeatState<TSeat>,
  count: (seat: TSeat) => number,
  label: string,
  line: (seat: TSeat) => string,
) {
  return (config: TConfig, facts: EngineFacts): SessionProgress => {
    const seat = activeOf(fold(facts, config));
    return {
      detail: joinSubtitle([soloOr(config), seat ? line(seat) : ""]),
      big: big(seat && count(seat), label),
    };
  };
}

const bingoDarts = closingProgress(
  foldBingoDartsState,
  closedCount,
  "CLOSED",
  (seat) => `${seat.card.length - closedCount(seat)} to close`,
);

const shoveHapenny = closingProgress(
  foldShoveHapennyState,
  closedBeds,
  "CLOSED",
  (seat) => `${seat.marks.length - closedBeds(seat)} beds to close`,
);

const neighbours = closingProgress(
  foldNeighboursState,
  targetsMarked,
  "MARKED",
  () => `${NEIGHBOURS_TARGETS} targets`,
);

/** What Mulligan's thrower aims at: the bull, any open number, or the number in play. */
function mulliganAim(target: number | null): string {
  if (target === 25) return "On the bull";
  return target === null ? "On any open number" : `On ${target}`;
}

const mulligan = seatProgress({
  fold: foldMulliganState,
  value: "closed",
  label: "CLOSED",
  detail: ({ seat, config }) => [
    soloOr(config),
    mulliganAim(seat ? seat.target : config.numbers[0]),
  ],
});

const noughtsAndCrosses = seatProgress({
  fold: foldNoughtsAndCrossesState,
  value: "claimed",
  label: "SQUARES",
  detail: ({ state, config }) => [
    playersLabel(config),
    `${state.owners.filter((owner) => owner === null).length} open`,
  ],
});

/** Session summaries of the games that close targets or squares, by ruleset version. */
export const closingGamesProgress = {
  BINGO_DARTS_V1: bingoDarts,
  BINGO_DARTS_V2: bingoDarts,
  SHOVE_HAPENNY_V1: shoveHapenny,
  SHOVE_HAPENNY_V2: shoveHapenny,
  NEIGHBOURS_V1: neighbours,
  NEIGHBOURS_V2: neighbours,
  MULLIGAN_V1: mulligan,
  MULLIGAN_V2: mulligan,
  NOUGHTS_AND_CROSSES_V1: noughtsAndCrosses,
  NOUGHTS_AND_CROSSES_V2: noughtsAndCrosses,
};
