import { formatRemaining, timedFoldedState } from "@lib/game/play-countdown";
import { seatStateFor } from "@lib/game/play-screen.data";
import { foldScoreTrainingState } from "@modules/game/score-training.engine.module";
import type { ScoreTrainingPlayContext } from "@lib/types";

/** Where a Score Training session stands: totals, round and countdown. */
export const scoreTrainingReadouts = {
  state: timedFoldedState(foldScoreTrainingState),

  totalScoreFor(this: ScoreTrainingPlayContext, seatRef: string): number {
    const seat = seatStateFor(this.state(), seatRef);
    return seat?.totalScore ?? 0;
  },

  /** The first seat's total, for the solo screen. */
  totalScore(this: ScoreTrainingPlayContext): number {
    return this.state()?.seats[0]?.totalScore ?? 0;
  },

  remainingLabel(this: ScoreTrainingPlayContext): string {
    return formatRemaining(this.$store.game.timerRemainingMs);
  },
};
