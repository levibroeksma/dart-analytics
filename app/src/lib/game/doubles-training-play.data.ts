import {
  activeSeatStateOf,
  seatLabelReadouts,
  seatReadouts,
} from "@lib/game/play-screen.data";
import {
  doublesPathObservation,
  doublesPathPreviewSegments,
} from "@lib/game/doubles-path-play";
import {
  doublesTargetLabel,
  doublesTargetOf,
  doublesTrainingSeatResult,
} from "@lib/game/doubles-training-results";
import { doublesTrainingResultsTitle } from "@lib/game/doubles-training-results-title";
import { playUploadAndCompleteSession } from "@lib/game/play-lifecycle";
import { dictatedBotPlay, targetTapActions } from "@lib/game/target-play";
import { timedBoardPlay } from "@lib/game/timed-board-play";
import { timedRunConfig } from "@lib/game/timed-run-play";
import { targetOrderFor } from "@lib/game/target-order";
import { joinSubtitle, orderModeLabel } from "@lib/game/play-subtitle";
import type { DoublesTrainingSnapshot } from "@lib/types";
import type {
  DoublesTrainingSeatState,
  DoublesTrainingState,
} from "@modules/types";
import type {
  DoublesPreviewSegment,
  DoublesTrainingPlayContext,
  DoublesTrainingResultsSnapshot,
  PlayAgainOverrides,
} from "./types";

// Value import, not `import type`: the class is the narrowing target below,
// and importing it also runs the module's side effect, which registers
// every Doubles Training factory so the registry can resolve this page's keys.
import {
  doublesRuns,
  DoublesTrainingEngine,
  foldDoublesTrainingState,
} from "@modules/game/doubles-training.engine.module";

/** The seat's visits that hit their double, or missed it, as a readout. */
function visitCount(seat: DoublesTrainingSeatState, hit: boolean): string {
  return String(seat.outcomes.filter((outcome) => outcome.hit === hit).length);
}

/** Play Again's overrides: the same mode, order and clock, with a random order drawn afresh. */
function replayOverrides(
  priorConfig: DoublesTrainingSnapshot,
): PlayAgainOverrides<DoublesTrainingSnapshot> {
  const targetOrder = targetOrderFor(priorConfig.orderMode);
  return {
    snapshot: { ...priorConfig, targetOrder },
    wire: {
      ...(priorConfig.mode === "EASY" ? {} : { mode: priorConfig.mode }),
      order_mode: priorConfig.orderMode,
      target_order: targetOrder,
      ...(timedRunConfig(priorConfig)
        ? {
            duration_type: priorConfig.durationType,
            duration_value: priorConfig.durationValue,
          }
        : {}),
    },
  };
}

/** `doublesTrainingPlay`'s methods; each reads its instance through `this`. */
const doublesTrainingPlayMethods = {
  /** Runs a timed session has completed so far. */
  runCount(this: DoublesTrainingPlayContext): string {
    const { configSnapshot } = this.$store.game;
    const seat = activeSeatStateOf(this.state());
    return configSnapshot && seat
      ? String(doublesRuns(seat.outcomes, configSnapshot.mode).length)
      : "0";
  },

  /** Play-header subtitle: the target order in setup wording (`LOW → HIGH`), after the mode for Hard and Challenge (`HARD · LOW → HIGH`); blank before config loads. */
  subtitle(this: DoublesTrainingPlayContext): string {
    const config = this.$store.game.configSnapshot;
    if (!config) return "";
    const order = orderModeLabel(config.orderMode);
    return config.mode === "HARD" || config.mode === "CHALLENGE"
      ? joinSubtitle([config.mode, order])
      : order;
  },

  ...seatLabelReadouts<
    DoublesTrainingPlayContext,
    DoublesTrainingSeatState,
    "currentTarget"
  >({
    currentTarget: (seat, { $store }) =>
      doublesTargetLabel(seat, $store.game.configSnapshot!),
  }),

  ...seatReadouts<
    DoublesTrainingPlayContext,
    DoublesTrainingSeatState,
    "hitCount" | "missCount"
  >(
    {
      hitCount: (seat) => visitCount(seat, true),
      missCount: (seat) => visitCount(seat, false),
    },
    "0",
  ),

  previewSegments(this: DoublesTrainingPlayContext): DoublesPreviewSegment[] {
    return doublesPathPreviewSegments(
      this.$store.game.turns,
      this.hiddenTurnKey,
    );
  },

  /** The recreational tap row: a hit or miss on the current double. */
  ...targetTapActions(doublesTargetOf, doublesPathObservation),

  uploadAndCompleteSession(this: DoublesTrainingPlayContext): Promise<void> {
    return playUploadAndCompleteSession(this, (finalState) => ({
      status: finalState.status === "TIE" ? "TIE" : "COMPLETE",
      winningSideKey: finalState.winningSideKey,
      seats: finalState.seats.map(
        doublesTrainingSeatResult.bind(null, this.$store.game.configSnapshot),
      ),
    }));
  },

  resultsTitle(this: DoublesTrainingPlayContext): string {
    const { configSnapshot, seats } = this.$store.game;
    return this.resultsSnapshot && configSnapshot
      ? doublesTrainingResultsTitle(
          this.resultsSnapshot,
          seats,
          configSnapshot.mode,
        )
      : "Session complete";
  },
};

export function doublesTrainingPlay() {
  return {
    ...timedBoardPlay<
      DoublesTrainingSnapshot,
      DoublesTrainingEngine,
      DoublesTrainingState,
      DoublesTrainingResultsSnapshot
    >({
      gameTypeKey: "DOUBLES_TRAINING",
      versions: [
        "DOUBLES_TRAINING_V1",
        "DOUBLES_TRAINING_V2",
        "DOUBLES_TRAINING_V3",
      ],
      isEngine: (engine): engine is DoublesTrainingEngine =>
        engine instanceof DoublesTrainingEngine,
      fold: foldDoublesTrainingState,
      overrides: replayOverrides,
    }),
    ...dictatedBotPlay(doublesTargetOf),
    ...doublesTrainingPlayMethods,
  };
}
