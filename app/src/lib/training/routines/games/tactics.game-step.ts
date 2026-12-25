import { tacticsPlay } from "@lib/game/tactics-play.data";
import { summariseMarksRuns } from "@modules/training/routines/routine-summary.module";
import { gameAdapter } from "../adapters/game.adapter";
import type { TacticsSeatResult } from "@lib/types";

export default gameAdapter({
  rulesetVersionKey: "TACTICS_V3",
  headerLabel: "tactics",
  title: "Tactics",
  playFactory: tacticsPlay,
  summarise: (seat: TacticsSeatResult) => summariseMarksRuns("Tactics", seat),
});
