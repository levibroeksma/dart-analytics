import type { Seated, TuodSnapshot } from "@lib/types";
import {
  durationOf,
  foldOneTwentyOneState,
} from "@modules/game/one-twenty-one.engine.module";
import { budgetedRound } from "@modules/game/session-context.module";
import { foldTuodState } from "@modules/game/tuod.engine.module";
import type { EngineFacts } from "@modules/types";
import { seatProgress } from "./progress-kit";

const oneTwentyOne = seatProgress({
  fold: (
    facts: EngineFacts,
    config: Parameters<typeof foldOneTwentyOneState>[1],
  ) => foldOneTwentyOneState(facts, config, false),
  value: "currentTarget",
  label: "TARGET",
  detail: ({ seat, config }) => [
    budgetedRound(durationOf(config), seat?.attemptsCompleted ?? 0, "Attempt"),
  ],
});

const tuod = seatProgress({
  fold: (facts: EngineFacts, config: Seated<TuodSnapshot>) =>
    foldTuodState(facts, config, false),
  value: "currentTarget",
  label: "TARGET",
  detail: ({ seat, config }) => [
    budgetedRound(config, seat?.attempts ?? 0, "Attempt"),
  ],
});

/** Session summaries of the games that raise a checkout target, by ruleset version. */
export const finishingProgress = {
  "121_V1": oneTwentyOne,
  "121_V2": oneTwentyOne,
  "121_V3": oneTwentyOne,
  TUOD_V1: tuod,
};
