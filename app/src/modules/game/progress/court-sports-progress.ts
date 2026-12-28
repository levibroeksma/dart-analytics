import { foldAcesState } from "@modules/game/aces.engine.module";
import {
  foldSnookerDartsState,
  snookerTableLabel,
} from "@modules/game/snooker-darts.engine.module";
import { foldTennisDartsState } from "@modules/game/tennis-darts.engine.module";
import { playersLabel, seatProgress } from "./progress-kit";

const snookerDarts = seatProgress({
  fold: foldSnookerDartsState,
  value: "score",
  label: "SCORE",
  detail: ({ state, config }) => [
    playersLabel(config),
    snookerTableLabel(state),
  ],
});

const tennisDarts = seatProgress({
  fold: foldTennisDartsState,
  value: "games",
  label: "GAMES",
  detail: ({ state, config }) => [
    playersLabel(config),
    `Set ${state.setNumber}`,
  ],
});

const aces = seatProgress({
  fold: foldAcesState,
  value: "games",
  label: "GAMES",
  detail: ({ state, config }) => [
    playersLabel(config),
    `Set ${state.setNumber}`,
  ],
});

/** Session summaries of the tennis and snooker games, by ruleset version. */
export const courtSportsProgress = {
  SNOOKER_DARTS_V1: snookerDarts,
  SNOOKER_DARTS_V2: snookerDarts,
  TENNIS_DARTS_V1: tennisDarts,
  TENNIS_DARTS_V2: tennisDarts,
  ACES_V1: aces,
};
