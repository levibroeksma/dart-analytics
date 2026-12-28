import { matchWinnerName } from "@lib/game/match-result-text";
import { computeStats } from "@lib/game/one-twenty-one/results";
import { playUploadAndCompleteSession } from "@lib/game/play-lifecycle";
import type { OneTwentyOnePlayContext } from "@lib/types";

/** What a finished session uploads, shows and replays. */
export const oneTwentyOneEnding = {
  async uploadAndCompleteSession(this: OneTwentyOnePlayContext): Promise<void> {
    return playUploadAndCompleteSession(
      this,
      (finalState) =>
        computeStats(
          finalState,
          this.$store.game.stages,
          this.$store.game.turns,
          this.$store.game.configSnapshot!,
          this.$store.game.inputModeKey,
        ),
      () => this.state(),
    );
  },

  resultsTitle(this: OneTwentyOnePlayContext): string {
    if (this.resultsSnapshot?.status !== "WON") return "Session complete";
    const winner = matchWinnerName(
      this.$store.game.seats,
      this.resultsSnapshot?.winningSideKey ?? null,
    );
    return winner ? `${winner} checks out 170!` : "170 checked out!";
  },
};
