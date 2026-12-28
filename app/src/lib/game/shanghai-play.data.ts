import {
  activeSeatStateOf,
  seatLabelReadouts,
  seatReadouts,
} from "@lib/game/play-screen.data";
import {
  lastTurnSeatRound,
  ringTapObservation,
} from "@lib/game/target-practice-play";
import { playUploadAndCompleteSession } from "@lib/game/play-lifecycle";
import { playPreviewSegments } from "@lib/game/play-visit";
import { joinSubtitle } from "@lib/game/play-subtitle";
import {
  shanghaiBestRunLabel,
  shanghaiResultsTitle,
  shanghaiSeatResult,
} from "@lib/game/shanghai-results";
import { dictatedBotPlay, targetTapActions } from "@lib/game/target-play";
import { timedBoardPlay } from "@lib/game/timed-board-play";
import type {
  ShanghaiSeatState,
  ShanghaiState,
  TurnFact,
} from "@modules/types";
import type {
  ShanghaiConfigSnapshot,
  ShanghaiPlayContext,
  ShanghaiPreviewSegment,
  ShanghaiResultsSnapshot,
} from "./types";

// Value import, not `import type`: the class is the narrowing target below,
// and importing it also runs the module's side effect, which registers
// shanghaiEngineFactory so the registry can resolve this page's own keys.
import {
  ShanghaiEngine,
  activeNumberOf,
  activeTargetOf,
  foldShanghaiState,
  numberAtVisit,
  roundCountOf,
  roundOf,
} from "@modules/game/shanghai.engine.module";

/**
 * The last resolved turn maps 1:1 to the round at its own array index within
 * that turn's own seat's history — never `turns.length - 1`, which counts
 * every seat's turns together and is wrong the moment a 1v1 session's turns
 * interleave (issue #166). `seatRoundIndex` is computed once from a count of
 * `turns` filtered to the last turn's own `participantRef`, so a solo
 * session (where every turn already belongs to the one seat) computes the
 * exact same value `turns.length - 1` always gave it — no behavior change
 * there.
 */
function previewSegmentsFor(
  turns: readonly TurnFact[],
  hiddenTurnKey: string | null,
  seat: Pick<ShanghaiSeatState, "rangeStart" | "rangeEnd">,
): ShanghaiPreviewSegment[] {
  const seatRoundIndex = lastTurnSeatRound(turns);
  return playPreviewSegments(turns, hiddenTurnKey, (dart) => {
    const targetNumber = numberAtVisit(seat, seatRoundIndex);
    return dart.hitTargetNumber === targetNumber ? "hit" : "miss";
  });
}

/** `shanghaiPlay`'s methods; each reads its instance through `this`. */
const shanghaiPlayMethods = {
  /** Play-header subtitle: `ROUND 7 OF 20` (the range's length), after `RUN 2` in a timed game; blank before config loads. */
  subtitle(this: ShanghaiPlayContext): string {
    const seat = activeSeatStateOf(this.state());
    if (!seat) return "";
    return joinSubtitle([
      ...(seat.runs ? [`RUN ${seat.runs.completed + 1}`] : []),
      `ROUND ${Math.min(roundOf(seat), roundCountOf(seat))} OF ${roundCountOf(seat)}`,
    ]);
  },

  ...seatLabelReadouts<
    ShanghaiPlayContext,
    ShanghaiSeatState,
    "currentTarget" | "round"
  >({
    currentTarget: (seat) => String(activeNumberOf(seat)),
    round: (seat) => `${roundOf(seat)}/${roundCountOf(seat)}`,
  }),

  ...seatReadouts<
    ShanghaiPlayContext,
    ShanghaiSeatState,
    "currentScore" | "bestRun"
  >({
    currentScore: (seat) => String(seat.totalScore),
    bestRun: shanghaiBestRunLabel,
  }),

  isBullVisit(this: ShanghaiPlayContext): boolean {
    return false;
  },

  previewSegments(this: ShanghaiPlayContext): ShanghaiPreviewSegment[] {
    const seat = this.state()?.seats[0];
    return previewSegmentsFor(
      this.$store.game.turns,
      this.hiddenTurnKey,
      seat ?? { rangeStart: 1, rangeEnd: 20 },
    );
  },

  ...targetTapActions(activeTargetOf, ringTapObservation),

  uploadAndCompleteSession(this: ShanghaiPlayContext): Promise<void> {
    const turns = this.$store.game.turns;
    return playUploadAndCompleteSession(this, (finalState) => ({
      status: finalState.status as "SHANGHAI" | "COMPLETE" | "TIE",
      winningSideKey: finalState.winningSideKey,
      seats: finalState.seats.map((seat) => shanghaiSeatResult(seat, turns)),
    }));
  },

  resultsTitle(this: ShanghaiPlayContext): string {
    return this.completionStatus === "succeeded" && this.resultsSnapshot
      ? shanghaiResultsTitle(this.resultsSnapshot, this.$store.game.seats)
      : "Session complete";
  },
};

export function shanghaiPlay() {
  return {
    ...timedBoardPlay<
      ShanghaiConfigSnapshot,
      ShanghaiEngine,
      ShanghaiState,
      ShanghaiResultsSnapshot
    >({
      gameTypeKey: "SHANGHAI",
      versions: ["SHANGHAI_V1", "SHANGHAI_V2", "SHANGHAI_V3", "SHANGHAI_V4"],
      plain: ["SHANGHAI_V1"],
      isEngine: (engine): engine is ShanghaiEngine =>
        engine instanceof ShanghaiEngine,
      fold: foldShanghaiState,
    }),
    ...dictatedBotPlay(activeTargetOf),
    ...shanghaiPlayMethods,
  };
}
