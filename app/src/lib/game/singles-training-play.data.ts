import {
  activeSeatStateOf,
  seatLabelReadouts,
  seatReadouts,
} from "@lib/game/play-screen.data";
import { ringTapObservation } from "@lib/game/target-practice-play";
import { singlesPreviewSegments } from "@lib/game/singles-training-preview";
import { ringCountReadouts } from "@lib/game/singles-training-ring-counts";
import {
  singlesSubtitle,
  singlesTargetLabel,
  singlesTrainingSeatResult,
} from "@lib/game/singles-training-results";
import { singlesTrainingResultsTitle } from "@lib/game/singles-training-results-title";
import { playUploadAndCompleteSession } from "@lib/game/play-lifecycle";
import { dictatedBotPlay, targetTapActions } from "@lib/game/target-play";
import { timedBoardPlay } from "@lib/game/timed-board-play";
import { targetOrderFor } from "@lib/game/target-order";
import type {
  SinglesTrainingSeatState,
  SinglesTrainingState,
} from "@modules/types";
import type {
  PlayAgainOverrides,
  SinglesConfigSnapshot,
  SinglesPreviewSegment,
  SinglesTrainingPlayContext,
  SinglesTrainingResultsSnapshot,
} from "./types";

// Value import, not `import type`: the class is the narrowing target below,
// and importing it also runs the module's side effect, which registers
// singlesTrainingEngineFactory so the registry can resolve this page's own keys.
import {
  activeTargetOf,
  bestRunOf,
  foldSinglesTrainingState,
  SinglesTrainingEngine,
} from "@modules/game/singles-training.engine.module";

/** Play Again's overrides: every setting of the prior run, with a random order drawn afresh. */
function replayOverrides(
  priorConfig: SinglesConfigSnapshot,
): PlayAgainOverrides<SinglesConfigSnapshot> {
  const targetSet =
    "targetSet" in priorConfig ? priorConfig.targetSet : undefined;
  const targetOrder = targetOrderFor(priorConfig.orderMode, targetSet);
  return {
    snapshot: { ...priorConfig, targetOrder },
    wire: {
      order_mode: priorConfig.orderMode,
      target_order: targetOrder,
      difficulty: priorConfig.difficulty,
      ...(targetSet ? { target_set: targetSet } : {}),
      ...("scoringMode" in priorConfig
        ? { scoring_mode: priorConfig.scoringMode }
        : {}),
      ...("durationType" in priorConfig
        ? {
            duration_type: priorConfig.durationType,
            duration_value: priorConfig.durationValue,
          }
        : {}),
    },
  };
}

/** `singlesTrainingPlay`'s methods; each reads its instance through `this`. */
const singlesTrainingPlayMethods = {
  /** Play-header subtitle: the run being played when timed (`RUN 2`), then the target order in setup wording, `RANDOM ORDER` for Random; blank before config loads. */
  subtitle(this: SinglesTrainingPlayContext): string {
    const config = this.$store.game.configSnapshot;
    if (!config) return "";
    return singlesSubtitle(config, activeSeatStateOf(this.state()));
  },

  /** The best run of a timed seat so far, the one in progress included; blank when untimed. */
  bestRun(this: SinglesTrainingPlayContext): string {
    const seat = this.state()?.seats[0];
    return seat?.runs ? String(bestRunOf(seat)) : "";
  },

  ...seatLabelReadouts<
    SinglesTrainingPlayContext,
    SinglesTrainingSeatState,
    "currentTarget"
  >({
    currentTarget: (seat, { $store }) =>
      singlesTargetLabel(seat, $store.game.configSnapshot!),
  }),

  ...seatReadouts<
    SinglesTrainingPlayContext,
    SinglesTrainingSeatState,
    "currentPoints"
  >({
    currentPoints: (seat) => String(seat.totalPoints),
  }),

  isBullVisit(this: SinglesTrainingPlayContext): boolean {
    const config = this.$store.game.configSnapshot;
    const seat = activeSeatStateOf(this.state());
    return seat ? activeTargetOf(seat, config!).kind === "BULL" : false;
  },

  previewSegments(this: SinglesTrainingPlayContext): SinglesPreviewSegment[] {
    const { configSnapshot, turns } = this.$store.game;
    return singlesPreviewSegments(
      turns,
      this.engine && configSnapshot,
      this.hiddenTurnKey,
    );
  },

  ...ringCountReadouts({
    missCount: "misses",
    singleCount: "singles",
    doubleCount: "doubles",
    trebleCount: "trebles",
  }),

  ...targetTapActions(activeTargetOf, ringTapObservation),

  uploadAndCompleteSession(this: SinglesTrainingPlayContext): Promise<void> {
    const config = this.$store.game.configSnapshot;
    return playUploadAndCompleteSession(this, (finalState) => ({
      winningSideKey: finalState.winningSideKey,
      seats: finalState.seats.map((seat) =>
        singlesTrainingSeatResult(
          seat,
          finalState,
          this.$store.game.turns,
          config,
        ),
      ),
    }));
  },

  resultsTitle(this: SinglesTrainingPlayContext): string {
    return singlesTrainingResultsTitle(
      this.$store.game.seats,
      this.resultsSnapshot,
    );
  },
};

export function singlesTrainingPlay() {
  return {
    ...timedBoardPlay<
      SinglesConfigSnapshot,
      SinglesTrainingEngine,
      SinglesTrainingState,
      SinglesTrainingResultsSnapshot
    >({
      gameTypeKey: "SINGLES_TRAINING",
      versions: [
        "SINGLES_V1",
        "SINGLES_V2",
        "SINGLES_V3",
        "SINGLES_V4",
        "SINGLES_V5",
      ],
      isEngine: (engine): engine is SinglesTrainingEngine =>
        engine instanceof SinglesTrainingEngine,
      fold: foldSinglesTrainingState,
      overrides: replayOverrides,
    }),
    ...dictatedBotPlay(activeTargetOf),
    ...singlesTrainingPlayMethods,
  };
}
