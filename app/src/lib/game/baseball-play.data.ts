import {
  activeSeatStateOf,
  seatLabelReadouts,
  seatReadouts,
} from "@lib/game/play-screen.data";
import { joinSubtitle } from "@lib/game/play-subtitle";
import {
  lastTurnSeatRound,
  ringTapObservation,
} from "@lib/game/target-practice-play";
import {
  baseballResultsTitle,
  baseballSeatResult,
  inningIndexOf,
} from "@lib/game/baseball-results";
import { playUploadAndCompleteSession } from "@lib/game/play-lifecycle";
import { playPreviewSegments } from "@lib/game/play-visit";
import { targetTapActions } from "@lib/game/target-play";
import { timedBoardPlay } from "@lib/game/timed-board-play";
import type {
  BaseballPlayContext,
  BaseballResultsSnapshot,
  BaseballSnapshot,
  BaseballV2Snapshot,
  GamePreviewSegment,
} from "@lib/types";
import type {
  BaseballSeatState,
  BaseballState,
  BoardTarget,
} from "@modules/types";
import {
  BASEBALL_INNINGS,
  BaseballEngine,
  bestGameOf,
  foldBaseballState,
} from "@modules/game/baseball.engine.module";

const NO_GAME = "—";

/** The 1-indexed inning a seat is on, capped at 9 once the game ends. */
function inningOf(seat: BaseballSeatState): number {
  return Math.min(seat.targetIndex + 1, BASEBALL_INNINGS);
}

/** The inning's number, the target of all three darts. */
function targetOf(seat: BaseballSeatState): BoardTarget {
  return { kind: "NUMBER", number: inningOf(seat) };
}

/** `baseballPlay`'s methods; each reads its instance through `this`. */
const baseballPlayMethods = {
  /** Play-header subtitle: `INNING 3 OF 9`, after `GAME 2` in a timed session; blank before config loads. */
  subtitle(this: BaseballPlayContext): string {
    const seat = activeSeatStateOf(this.state());
    if (!seat) return "";
    return joinSubtitle([
      ...(seat.games ? [`GAME ${seat.games.completed + 1}`] : []),
      `INNING ${inningOf(seat)} OF ${BASEBALL_INNINGS}`,
    ]);
  },

  ...seatLabelReadouts<
    BaseballPlayContext,
    BaseballSeatState,
    "currentTarget" | "inning"
  >({
    currentTarget: (seat) => String(inningOf(seat)),
    inning: (seat) => `${inningOf(seat)}/${BASEBALL_INNINGS}`,
  }),

  /** `bestGame` is a timed seat's most runs in a finished game: a dash before the first, blank for nine innings. */
  ...seatReadouts<
    BaseballPlayContext,
    BaseballSeatState,
    "currentScore" | "bestGame"
  >({
    currentScore: (seat) => String(seat.runs),
    bestGame: (seat) => (seat.games ? String(bestGameOf(seat) ?? NO_GAME) : ""),
  }),

  isBullVisit(): boolean {
    return false;
  },

  /** The open (or last) visit's darts against its own inning's number. */
  previewSegments(this: BaseballPlayContext): GamePreviewSegment[] {
    const turns = this.$store.game.turns;
    const inning = inningIndexOf(lastTurnSeatRound(turns)) + 1;
    return playPreviewSegments(turns, this.hiddenTurnKey, (dart) =>
      dart.hitTargetNumber === inning ? "hit" : "miss",
    );
  },

  /** The recreational tap: S/D/T on the inning's number, or MISS. */
  ...targetTapActions(targetOf, ringTapObservation),

  uploadAndCompleteSession(this: BaseballPlayContext): Promise<void> {
    const turns = this.$store.game.turns;
    return playUploadAndCompleteSession(this, (finalState) => ({
      status: finalState.status === "TIE" ? "TIE" : "COMPLETE",
      winningSideKey: finalState.winningSideKey,
      seats: finalState.seats.map((seat) => baseballSeatResult(seat, turns)),
    }));
  },

  resultsTitle(this: BaseballPlayContext): string {
    return baseballResultsTitle(
      this.resultsSnapshot,
      this.$store.game.seats,
      this.isTimed(),
    );
  },
};

/** The Baseball play page; nine innings replay with nothing to resend, a timed session with its minutes. */
export function baseballPlay() {
  return {
    ...timedBoardPlay<
      BaseballSnapshot | BaseballV2Snapshot,
      BaseballEngine,
      BaseballState,
      BaseballResultsSnapshot
    >({
      gameTypeKey: "BASEBALL",
      versions: ["BASEBALL_V1", "BASEBALL_V2"],
      plain: ["BASEBALL_V1"],
      isEngine: (engine): engine is BaseballEngine =>
        engine instanceof BaseballEngine,
      fold: foldBaseballState,
    }),
    ...baseballPlayMethods,
  };
}
