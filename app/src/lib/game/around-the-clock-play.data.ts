import { clockPreviewSegments } from "@lib/game/around-the-clock-hits";
import { aroundTheClockHeader } from "@lib/game/around-the-clock-header";
import { aroundTheClockReadouts } from "@lib/game/around-the-clock-readouts";
import { clockSeatResult } from "@lib/game/around-the-clock-results";
import { clockResultsTitle } from "@lib/game/around-the-clock-results-title";
import {
  aroundTheClockTarget,
  clockBotTargetOf,
} from "@lib/game/around-the-clock-target";
import { playUploadAndCompleteSession } from "@lib/game/play-lifecycle";
import { ringTapObservation } from "@lib/game/target-practice-play";
import { dictatedBotPlay, targetTapActions } from "@lib/game/target-play";
import { timedBoardPlay } from "@lib/game/timed-board-play";
import type { AroundTheClockState } from "@modules/types";
import type {
  AroundTheClockConfigSnapshot,
  AroundTheClockPlayContext,
  AroundTheClockPreviewSegment,
  AroundTheClockResultsSnapshot,
} from "./types";

// Value import, not `import type`: the class is the narrowing target below,
// and importing it also runs the module's side effect, which registers
// aroundTheClockEngineFactory so the registry can resolve this page's own
// keys.
import { activeTargetOf } from "@modules/game/around-the-clock-rules.module";
import {
  AroundTheClockEngine,
  foldAroundTheClockState,
} from "@modules/game/around-the-clock.engine.module";

const EMPTY_SEGMENTS: readonly AroundTheClockPreviewSegment[] = [
  { status: "empty" },
  { status: "empty" },
  { status: "empty" },
];

/** `aroundTheClockPlay`'s methods; each reads its instance through `this`. */
const aroundTheClockPlayMethods = {
  ...aroundTheClockReadouts,
  ...aroundTheClockHeader,
  ...aroundTheClockTarget,

  previewSegments(
    this: AroundTheClockPlayContext,
  ): AroundTheClockPreviewSegment[] {
    const { configSnapshot, turns } = this.$store.game;
    if (!this.engine || !configSnapshot) return [...EMPTY_SEGMENTS];
    const thrower = turns.at(-1)?.participantRef;
    return clockPreviewSegments(
      configSnapshot,
      turns.filter((turn) => turn.participantRef === thrower),
      this.hiddenTurnKey,
    );
  },

  ...targetTapActions(activeTargetOf, ringTapObservation),

  uploadAndCompleteSession(this: AroundTheClockPlayContext): Promise<void> {
    const config = this.$store.game.configSnapshot!;
    return playUploadAndCompleteSession(this, (finalState) => ({
      winningSideKey: finalState.winningSideKey,
      status: (finalState.status ?? "COMPLETE") as "COMPLETE" | "TIE",
      seats: finalState.seats.map((seat) =>
        clockSeatResult(seat, this.$store.game.turns, config),
      ),
    }));
  },

  resultsTitle(this: AroundTheClockPlayContext): string {
    const { configSnapshot, seats } = this.$store.game;
    return this.resultsSnapshot && configSnapshot
      ? clockResultsTitle(this.resultsSnapshot, seats, configSnapshot)
      : "Session complete";
  },
};

/** The Around the Clock play page; V1 has no settings, so its Play Again resends none. */
export function aroundTheClockPlay() {
  return {
    ...timedBoardPlay<
      AroundTheClockConfigSnapshot,
      AroundTheClockEngine,
      AroundTheClockState,
      AroundTheClockResultsSnapshot
    >({
      gameTypeKey: "AROUND_THE_CLOCK",
      versions: [
        "AROUND_THE_CLOCK_V1",
        "AROUND_THE_CLOCK_V2",
        "AROUND_THE_CLOCK_V3",
        "AROUND_THE_CLOCK_V5",
      ],
      plain: ["AROUND_THE_CLOCK_V1"],
      isEngine: (engine): engine is AroundTheClockEngine =>
        engine instanceof AroundTheClockEngine,
      fold: foldAroundTheClockState,
    }),
    ...dictatedBotPlay(clockBotTargetOf),
    ...aroundTheClockPlayMethods,
  };
}
