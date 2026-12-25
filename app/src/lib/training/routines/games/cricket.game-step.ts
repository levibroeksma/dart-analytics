import { cricketPlay } from "@lib/game/cricket-play.data";
import { summariseMarksRuns } from "@modules/training/routines/routine-summary.module";
import { gameAdapter } from "../adapters/game.adapter";
import type { CricketSeatResult } from "@lib/types";

export default gameAdapter({
  rulesetVersionKey: "CRICKET_V3",
  headerLabel: "cricket",
  title: "Cricket",
  playFactory: cricketPlay,
  summarise: (seat: CricketSeatResult) => summariseMarksRuns("Cricket", seat),
});
