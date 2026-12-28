import { joinSubtitle } from "@lib/game/play-subtitle";
import type {
  HighAndLowEngineConfig,
  KnockoutEngineConfig,
  ScramEngineConfig,
} from "@lib/types";
import { foldHighAndLowState } from "@modules/game/high-and-low.engine.module";
import { foldKnockoutState } from "@modules/game/knockout.engine.module";
import { foldScramState } from "@modules/game/scram.engine.module";
import { foldShootOutState } from "@modules/game/shoot-out.engine.module";
import type { EngineFacts, SessionProgress } from "@modules/types";
import { big, playersLabel, seatProgress } from "./progress-kit";

/** A last-seat-standing game's progress: the round, seats still in, and the shared target. */
function lastStandingProgress(state: {
  round: number;
  target: number | null;
  seats: { out: boolean }[];
}): SessionProgress {
  const left = state.seats.filter((seat) => !seat.out).length;
  return {
    detail: joinSubtitle([`Round ${state.round}`, `${left} left`]),
    big: big(state.target, "TARGET"),
  };
}

const knockout = (config: KnockoutEngineConfig, facts: EngineFacts) =>
  lastStandingProgress(foldKnockoutState(facts, config));

const highAndLow = (config: HighAndLowEngineConfig, facts: EngineFacts) =>
  lastStandingProgress(foldHighAndLowState(facts, config));

const shootOut = seatProgress({
  fold: foldShootOutState,
  value: "total",
  label: "POINTS",
  detail: ({ state, config }) => [
    playersLabel(config),
    `${state.open.length} open`,
  ],
});

/** Scram's headline is the scorer's total, whoever throws. */
function scram(config: ScramEngineConfig, facts: EngineFacts): SessionProgress {
  const state = foldScramState(facts, config);
  const scorer = state.seats.find((seat) => seat.role === "SCORER");
  return {
    detail: joinSubtitle([
      `Phase ${state.phase} of 2`,
      `${state.open.length} open`,
    ]),
    big: big(scorer?.total, "POINTS"),
  };
}

/** Session summaries of the games that take seats or numbers out of play, by ruleset version. */
export const eliminationProgress = {
  KNOCKOUT_V1: knockout,
  KNOCKOUT_V2: knockout,
  HIGH_AND_LOW_V1: highAndLow,
  HIGH_AND_LOW_V2: highAndLow,
  SHOOT_OUT_V1: shootOut,
  SHOOT_OUT_V2: shootOut,
  SCRAM_V1: scram,
  SCRAM_V2: scram,
};
