import { joinSubtitle, orderModeSentenceLabel } from "@lib/game/play-subtitle";
import type { DoublesTrainingSnapshot, Seated } from "@lib/types";
import {
  doublesPath,
  numbersPath,
} from "@modules/game/board-progression.module";
import { foldBobs27State } from "@modules/game/bobs27.engine.module";
import { foldDoublesTrainingState } from "@modules/game/doubles-training.engine.module";
import {
  activeNumberOf,
  foldShanghaiState,
  roundCountOf,
  roundOf,
} from "@modules/game/shanghai.engine.module";
import { foldSinglesTrainingState } from "@modules/game/singles-training.engine.module";
import type { EngineFacts, SessionProgress } from "@modules/types";
import { activeOf, big, countOf, labelAt, seatProgress } from "./progress-kit";

function singles(
  config: Parameters<typeof foldSinglesTrainingState>[1],
  facts: EngineFacts,
): SessionProgress {
  const seat = activeOf(foldSinglesTrainingState(facts, config));
  const path = numbersPath(config.targetOrder);
  return {
    detail: orderModeSentenceLabel(config.orderMode),
    big: big(labelAt(path, seat?.targetIndex), "TARGET"),
  };
}

function doublesTraining(
  config: Seated<DoublesTrainingSnapshot>,
  facts: EngineFacts,
): SessionProgress {
  const seat = activeOf(foldDoublesTrainingState(facts, config));
  const path = doublesPath(config.targetOrder);
  return {
    detail: orderModeSentenceLabel(config.orderMode),
    big: big(labelAt(path, seat?.targetIndex), "TARGET"),
  };
}

const bobs27 = seatProgress({
  fold: foldBobs27State,
  value: "score",
  label: "POINTS",
  detail: ({ seat }) => [
    countOf("Double", (seat?.targetIndex ?? 0) + 1, doublesPath().length),
  ],
});

function shanghai(
  config: Parameters<typeof foldShanghaiState>[1],
  facts: EngineFacts,
): SessionProgress {
  const seat = activeOf(foldShanghaiState(facts, config));
  if (!seat) return { detail: "", big: null };
  return {
    detail: joinSubtitle([
      seat.runs ? `Run ${seat.runs.completed + 1}` : "",
      countOf("Round", roundOf(seat), roundCountOf(seat)),
    ]),
    big: big(activeNumberOf(seat), "TARGET"),
  };
}

/** Session summaries of the games that walk the board in order, by ruleset version. */
export const boardOrderProgress = {
  SINGLES_V1: singles,
  SINGLES_V2: singles,
  SINGLES_V3: singles,
  SINGLES_V4: singles,
  SINGLES_V5: singles,
  DOUBLES_TRAINING_V1: doublesTraining,
  DOUBLES_TRAINING_V2: doublesTraining,
  DOUBLES_TRAINING_V3: doublesTraining,
  BOBS27_V1: bobs27,
  BOBS27_V2: bobs27,
  BOBS27_V3: bobs27,
  SHANGHAI_V1: shanghai,
  SHANGHAI_V2: shanghai,
  SHANGHAI_V3: shanghai,
  SHANGHAI_V4: shanghai,
};
