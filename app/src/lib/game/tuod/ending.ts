import { matchWinnerName } from "@lib/game/match-result-text";
import { playUploadAndCompleteSession } from "@lib/game/play-lifecycle";
import { computeStats } from "@lib/game/tuod/results";
import type { TuodPlayContext } from "@lib/types";

/** What a finished session uploads, shows and replays. */
export const tuodEnding = {
  async uploadAndCompleteSession(this: TuodPlayContext): Promise<void> {
    return playUploadAndCompleteSession(
      this,
      (finalState) =>
        computeStats(
          finalState,
          { stages: this.$store.game.stages, turns: this.$store.game.turns },
          this.$store.game.configSnapshot!,
          this.$store.game.inputModeKey,
        ),
      () => this.state(),
    );
  },

  resultsTitle(this: TuodPlayContext): string {
    if (this.resultsSnapshot?.status === "TIE") return "Tie — same target!";
    const winner = matchWinnerName(
      this.$store.game.seats,
      this.resultsSnapshot?.winningSideKey ?? null,
    );
    return winner ? `${winner} wins — highest target!` : "Game Summary";
  },
};
