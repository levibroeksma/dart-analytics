import { activeSeatStateOf } from "@lib/game/play-screen.data";
import { countOfBudget, joinSubtitle } from "@lib/game/play-subtitle";
import { scoreTrainingVariantLabel } from "@lib/game/score-training-options.data";
import { variantOf } from "@lib/game/score-training/variant";
import type { ScoreTrainingPlayContext } from "@lib/types";

/** The play header of a Score Training session. */
export const scoreTrainingHeader = {
  /**
   * Play-header subtitle: `ROUND 3 OF 10`, or `ROUND 3` under MINUTES, with a
   * variant's name before it and a target score after it; blank before config
   * loads.
   */
  subtitle(this: ScoreTrainingPlayContext): string {
    const config = this.$store.game.configSnapshot;
    const seat = activeSeatStateOf(this.state());
    if (!config || !seat) return "";
    const variant = variantOf(this);
    const rounds = countOfBudget(
      "ROUND",
      seat.turnCount + 1,
      config.durationType === "MINUTES" ? null : config.durationValue,
    );
    return joinSubtitle([
      variant === "STANDARD"
        ? ""
        : scoreTrainingVariantLabel(variant).toUpperCase(),
      rounds,
      config.targetScore ? `TARGET ${config.targetScore}` : "",
    ]);
  },
};
