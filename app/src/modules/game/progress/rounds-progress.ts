import type { ScoreTrainingSnapshot, Seated } from "@lib/types";
import { foldAceState } from "@modules/game/ace.engine.module";
import { foldGoldHuntState } from "@modules/game/gold-hunt.engine.module";
import { foldOversState } from "@modules/game/overs.engine.module";
import { foldScoreTrainingState } from "@modules/game/score-training.engine.module";
import { budgetedRound } from "@modules/game/session-context.module";
import { inExtraRounds } from "@modules/game/visit-points-kernel.module";
import type { EngineFacts, MultiSeatState, SeatState } from "@modules/types";
import { activeOf, countOf, playersLabel, seatProgress } from "./progress-kit";

/** The active seat's round of a fixed-rounds race, or that it is being played off. */
function roundOrExtra(
  state: MultiSeatState<SeatState & { visits: number }> & { status: string },
  rounds: number,
): string {
  if (inExtraRounds(state, rounds)) return "Extra round";
  return countOf("Round", (activeOf(state)?.visits ?? 0) + 1, rounds);
}

const ace = seatProgress({
  fold: foldAceState,
  value: "total",
  label: "POINTS",
  detail: ({ state, config }) => [
    playersLabel(config),
    roundOrExtra(state, config.rounds),
  ],
});

const goldHunt = seatProgress({
  fold: foldGoldHuntState,
  value: "gold",
  label: "GOLD",
  detail: ({ state, config }) => ["1v1", roundOrExtra(state, config.rounds)],
});

const overs = seatProgress({
  fold: foldOversState,
  value: "target",
  label: "TARGET",
  detail: ({ state }) => ["1v1", `Round ${state.round}`],
});

const scoreTraining = seatProgress({
  fold: (facts: EngineFacts, config: Seated<ScoreTrainingSnapshot>) =>
    foldScoreTrainingState(facts, config, false),
  value: "totalScore",
  label: "POINTS",
  detail: ({ seat, config }) => [budgetedRound(config, seat?.turnCount ?? 0)],
});

/** Session summaries of the games that score round by round, by ruleset version. */
export const roundsProgress = {
  ACE_V1: ace,
  ACE_V2: ace,
  GOLD_HUNT_V1: goldHunt,
  GOLD_HUNT_V2: goldHunt,
  OVERS_V1: overs,
  OVERS_V2: overs,
  SCORE_TRAINING_V1: scoreTraining,
  SCORE_TRAINING_V2: scoreTraining,
};
