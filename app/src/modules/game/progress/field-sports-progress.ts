import { joinSubtitle } from "@lib/game/play-subtitle";
import type { EnglishCricketEngineConfig } from "@lib/types";
import {
  BASEBALL_INNINGS,
  foldBaseballState,
} from "@modules/game/baseball.engine.module";
import { foldEnglishCricketState } from "@modules/game/english-cricket.engine.module";
import { foldFootballDartsState } from "@modules/game/football-darts.engine.module";
import type { EngineFacts, SessionProgress } from "@modules/types";
import { big, countOf, seatProgress } from "./progress-kit";

const baseball = seatProgress({
  fold: foldBaseballState,
  value: "runs",
  label: "RUNS",
  detail: ({ seat }) => [
    seat?.games ? `Game ${seat.games.completed + 1}` : "",
    countOf("Inning", (seat?.targetIndex ?? 0) + 1, BASEBALL_INNINGS),
  ],
});

/** English Cricket's headline is the batter's runs, whoever throws. */
function englishCricket(
  config: EnglishCricketEngineConfig,
  facts: EngineFacts,
): SessionProgress {
  const state = foldEnglishCricketState(facts, config);
  const batter = state.seats.find(
    (seat) => seat.participantRef === state.batterRef,
  );
  return {
    detail: joinSubtitle(["1v1", `Innings ${state.innings}`]),
    big: big(batter?.runs, "RUNS"),
  };
}

const footballDarts = seatProgress({
  fold: foldFootballDartsState,
  value: "goals",
  label: "GOALS",
  detail: ({ config }) => ["1v1", `First to ${config.goalsToWin}`],
});

/** Session summaries of the games named after a field sport, by ruleset version. */
export const fieldSportsProgress = {
  BASEBALL_V1: baseball,
  BASEBALL_V2: baseball,
  ENGLISH_CRICKET_V1: englishCricket,
  ENGLISH_CRICKET_V2: englishCricket,
  FOOTBALL_DARTS_V1: footballDarts,
  FOOTBALL_DARTS_V2: footballDarts,
};
