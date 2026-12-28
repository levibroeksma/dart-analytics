import { playUploadAndCompleteSession } from "@lib/game/play-lifecycle";
import { statsFor } from "@lib/game/score-training/results";
import {
  matchTitle,
  targetTitle,
} from "@lib/game/score-training/results-title";
import { summaryTitle, variantOf } from "@lib/game/score-training/variant";
import type { ScoreTrainingPlayContext } from "@lib/types";

/** What a finished session uploads, shows and replays. */
export const scoreTrainingEnding = {
  /**
   * Uploads the fact log, then marks the session COMPLETED. On this path
   * only, SESSION_ALREADY_COMPLETED counts as success — it covers "PATCH
   * reached the server, the client never saw the response". Stats are copied
   * into `resultsSnapshot` before any store mutation, so the results modal
   * never depends on `$store.game.turns` surviving a later reset.
   */
  async uploadAndCompleteSession(
    this: ScoreTrainingPlayContext,
  ): Promise<void> {
    return playUploadAndCompleteSession(
      this,
      (finalState) => ({
        status: finalState.status === "TIE" ? "TIE" : "COMPLETE",
        winningSideKey: finalState.winningSideKey,
        seats: finalState.seats.map((seat) =>
          statsFor(seat, this.$store.game.turns, variantOf(this)),
        ),
      }),
      () => this.state(),
    );
  },

  resultsTitle(this: ScoreTrainingPlayContext): string {
    const variant = variantOf(this);
    return (
      matchTitle(this, variant) ?? targetTitle(this) ?? summaryTitle(variant)
    );
  },
};
