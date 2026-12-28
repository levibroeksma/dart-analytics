import { activeSeatStateOf } from "@lib/game/play-screen.data";
import {
  bull500LastVisitLabel,
  bull500PreviewSegments,
  bull500ResultsTitle,
  bull500SeatResult,
  bull500Subtitle,
} from "@lib/game/bull-500-seats";
import { numberBullMissTapActions } from "@lib/game/marks-play.data";
import { playUploadAndCompleteSession } from "@lib/game/play-lifecycle";
import { timedBoardPlay } from "@lib/game/timed-board-play";
import type {
  Bull500Snapshot,
  Bull500V2Snapshot,
  Bull500V3Snapshot,
} from "@lib/types";
import type { Bull500SeatState, Bull500State } from "@modules/types";
import type {
  Bull500PlayContext,
  Bull500ResultsSnapshot,
  GamePreviewSegment,
  MarksRing,
} from "./types";
import {
  Bull500Engine,
  bull500RulesOf,
  foldBull500State,
} from "@modules/game/bull-500.engine.module";

/** A readout of the only seat; blank before the state holds it. */
function seatLabel(
  read: (
    seat: Bull500SeatState,
    game: Bull500PlayContext["$store"]["game"],
  ) => string,
) {
  return function label(this: Bull500PlayContext): string {
    const seat = activeSeatStateOf(this.state());
    return seat ? read(seat, this.$store.game) : "";
  };
}

/** `bull500Play`'s methods; each reads its instance through `this`. */
const bull500PlayMethods = {
  /** Play-header subtitle: the target and the live segment; a timed session names its run and the best one so far. */
  subtitle(this: Bull500PlayContext): string {
    const config = this.$store.game.configSnapshot;
    if (!config) return "";
    return bull500Subtitle(
      bull500RulesOf(config),
      activeSeatStateOf(this.state())?.timed,
    );
  },

  /** The running points total toward the target. */
  totalLabel: seatLabel((seat) => String(seat.total)),

  /** The open visit's points so far; `—` with no dart thrown yet. */
  visitLabel: seatLabel((seat) =>
    seat.dartsInVisit === 0 ? "—" : String(seat.latestPoints),
  ),

  /** How the last closed visit scored: `+80`, `0` or `Locked`. */
  lastLabel: seatLabel((seat, { configSnapshot, turns }) =>
    bull500LastVisitLabel(
      turns,
      seat.participantRef,
      bull500RulesOf(configSnapshot!).liveNumbers,
    ),
  ),

  /** Whether the open visit is unlocked: `Unlocked` after a bull, else `Locked`. */
  lockLabel: seatLabel((seat) => (seat.unlocked ? "Unlocked" : "Locked")),

  isBullVisit(): boolean {
    return false;
  },

  /** The open (or last) visit's darts: a bull or a live number is a hit. */
  previewSegments(this: Bull500PlayContext): GamePreviewSegment[] {
    const { configSnapshot, turns } = this.$store.game;
    return bull500PreviewSegments(
      turns,
      this.hiddenTurnKey,
      configSnapshot ? bull500RulesOf(configSnapshot).liveNumbers : [],
    );
  },

  uploadAndCompleteSession(this: Bull500PlayContext): Promise<void> {
    const turns = [...this.$store.game.turns];
    const { target } = bull500RulesOf(this.$store.game.configSnapshot!);
    return playUploadAndCompleteSession(this, (finalState) => ({
      status: "COMPLETE",
      winningSideKey: finalState.winningSideKey,
      seats: finalState.seats.map((seat) =>
        bull500SeatResult(seat, turns, target),
      ),
    }));
  },

  resultsTitle(this: Bull500PlayContext): string {
    const seat = this.resultsSnapshot?.seats[0];
    const config = this.$store.game.configSnapshot;
    if (!seat || !config) return "Session complete";
    return bull500ResultsTitle(seat, bull500RulesOf(config).target);
  },
};

export function bull500Play() {
  return {
    ...timedBoardPlay<
      Bull500Snapshot | Bull500V2Snapshot | Bull500V3Snapshot,
      Bull500Engine,
      Bull500State,
      Bull500ResultsSnapshot
    >({
      gameTypeKey: "BULL_500",
      versions: ["BULL_500_V1", "BULL_500_V2", "BULL_500_V3"],
      isEngine: (engine): engine is Bull500Engine =>
        engine instanceof Bull500Engine,
      fold: foldBull500State,
    }),
    ring: "SINGLE" as MarksRing,
    ...bull500PlayMethods,
    ...numberBullMissTapActions(),
  };
}
