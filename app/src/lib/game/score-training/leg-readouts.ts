import {
  dartsThrownCount,
  perVisitAverageDisplay,
  previousScoreDisplay,
} from "@lib/game/play-visit-stats";
import { variantOf } from "@lib/game/score-training/variant";
import { scoreTrainingPointTurns } from "@modules/game/score-training-rules.module";
import type { ScoreTrainingPlayContext } from "@lib/types";
import type { TurnFact } from "@modules/types";

/** One seat's turns with their totals in the variant's game points. */
function pointTurnsFor(
  context: ScoreTrainingPlayContext,
  seatRef: string,
): TurnFact[] {
  return scoreTrainingPointTurns(
    context.$store.game.turns.filter((turn) => turn.participantRef === seatRef),
    variantOf(context),
  );
}

/** Every turn of a solo session with its total in the variant's game points. */
function soloPointTurns(context: ScoreTrainingPlayContext): TurnFact[] {
  return scoreTrainingPointTurns(context.$store.game.turns, variantOf(context));
}

/** Averages, darts and previous score, per seat and for the solo screen. */
export const scoreTrainingLegReadouts = {
  threeDartAverageFor(this: ScoreTrainingPlayContext, seatRef: string): string {
    return perVisitAverageDisplay(pointTurnsFor(this, seatRef));
  },

  dartsThrownThisLegFor(
    this: ScoreTrainingPlayContext,
    seatRef: string,
  ): number {
    const maxDartsPerTurn =
      this.$store.game.configSnapshot?.maxDartsPerTurn ?? 3;
    return dartsThrownCount(
      this.$store.game.turns.filter((turn) => turn.participantRef === seatRef),
      maxDartsPerTurn,
    );
  },

  previousScoreThisLegFor(
    this: ScoreTrainingPlayContext,
    seatRef: string,
  ): string {
    return previousScoreDisplay(pointTurnsFor(this, seatRef));
  },

  threeDartAverage(this: ScoreTrainingPlayContext): string {
    return perVisitAverageDisplay(soloPointTurns(this));
  },

  dartsThrownThisLeg(this: ScoreTrainingPlayContext): number {
    const maxDartsPerTurn =
      this.$store.game.configSnapshot?.maxDartsPerTurn ?? 3;
    return dartsThrownCount(this.$store.game.turns, maxDartsPerTurn);
  },

  previousScoreThisLeg(this: ScoreTrainingPlayContext): string {
    return previousScoreDisplay(soloPointTurns(this));
  },
};
