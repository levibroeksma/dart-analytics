import type { EngineFacts, SessionProgress } from "@modules/types";
import { aroundTheClockProgress } from "./around-the-clock-progress";
import { battleProgress } from "./battle-progress";
import { boardOrderProgress } from "./board-order-progress";
import { closingGamesProgress } from "./closing-progress";
import { courtSportsProgress } from "./court-sports-progress";
import { duelProgress } from "./duel-progress";
import { eliminationProgress } from "./elimination-progress";
import { fieldSportsProgress } from "./field-sports-progress";
import { laneSportsProgress } from "./lane-sports-progress";
import { marksProgress } from "./marks-progress";
import { raceProgress } from "./race-progress";
import { roundsProgress } from "./rounds-progress";
import { finishingProgress } from "./finishing-progress";
import { fiveOhOneProgress } from "./five-oh-one-progress";

type Summarizer = (config: never, facts: EngineFacts) => SessionProgress;

/** Every game's session summary, by ruleset version; each family file lists its own. */
export const SUMMARIZERS: Readonly<Record<string, Summarizer>> = {
  ...fiveOhOneProgress,
  ...finishingProgress,
  ...marksProgress,
  ...closingGamesProgress,
  ...raceProgress,
  ...roundsProgress,
  ...eliminationProgress,
  ...duelProgress,
  ...battleProgress,
  ...fieldSportsProgress,
  ...courtSportsProgress,
  ...laneSportsProgress,
  ...boardOrderProgress,
  ...aroundTheClockProgress,
};
