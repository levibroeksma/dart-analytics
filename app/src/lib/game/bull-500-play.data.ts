import {
  playScreenState,
  boardPlayActions,
  playScreenActions,
  seatStateFor,
} from "@lib/game/play-screen.data";
import { playAgainStarterData } from "@lib/game/play-again-starter";
import {
  bull500LastVisitLabel,
  bull500SeatResult,
} from "@lib/game/bull-500-seats";
import {
  recordMarksMiss,
  recordMarksTap,
  toggleMarksRing,
} from "@lib/game/marks-play.data";
import {
  playPreviewSegments,
  playUploadAndCompleteSession,
  runPlayAgain,
  resumeGameEngine,
} from "@lib/game/play-lifecycle";
import { joinSubtitle } from "@lib/game/play-subtitle";
import type { RulesetVersionKey } from "@lib/types";
import type { Bull500State } from "@modules/types";
import type {
  Bull500PlayContext,
  Bull500ResultsSnapshot,
  GamePreviewSegment,
  MarksRing,
} from "./types";
import {
  BULL_500_LIVE_NUMBER,
  BULL_500_TARGET,
  Bull500Engine,
  bull500VisitPoints,
  foldBull500State,
} from "@modules/game/bull-500.engine.module";
import { BULL_TARGET_NUMBER } from "@modules/game/board-progression.module";

const GAME_TYPE_KEY = "BULL_500";
const RULESET_VERSION_KEY: RulesetVersionKey = "BULL_500_V1";

/** Rebuilds the engine for the persisted session from the store's fact log. */
function resumeEngine(
  game: Bull500PlayContext["$store"]["game"],
): Bull500Engine | null {
  return resumeGameEngine(
    game,
    RULESET_VERSION_KEY,
    (engine): engine is Bull500Engine => engine instanceof Bull500Engine,
  );
}

function onlySeatRef(context: Bull500PlayContext): string | null {
  return context.$store.game.seats[0]?.participantRef ?? null;
}

/** `bull500Play`'s methods; each reads its instance through `this`. */
const bull500PlayMethods = {
  state(this: Bull500PlayContext): Bull500State | null {
    const config = this.$store.game.configSnapshot;
    if (!config) return null;
    return foldBull500State(
      { stages: this.$store.game.stages, turns: this.$store.game.turns },
      config,
    );
  },

  /** Play-header subtitle: the target and the live segment. */
  subtitle(this: Bull500PlayContext): string {
    if (!this.$store.game.configSnapshot) return "";
    return joinSubtitle([
      `Bull, then ${BULL_500_LIVE_NUMBER}s`,
      `First to ${BULL_500_TARGET}`,
    ]);
  },

  /** The running points total toward 500. */
  totalLabel(this: Bull500PlayContext): string {
    const seat = seatStateFor(this.state(), onlySeatRef(this) ?? "");
    return seat ? String(seat.total) : "";
  },

  /** The open visit's points so far; `—` with no dart thrown yet. */
  visitLabel(this: Bull500PlayContext): string {
    const seat = seatStateFor(this.state(), onlySeatRef(this) ?? "");
    if (!seat) return "";
    if (seat.dartsInVisit === 0) return "—";
    const open = this.$store.game.turns.at(-1);
    return String(open ? bull500VisitPoints(open.darts) : 0);
  },

  /** How the last closed visit scored: `+80`, `0` or `Locked`. */
  lastLabel(this: Bull500PlayContext): string {
    const ref = onlySeatRef(this);
    if (!ref || !seatStateFor(this.state(), ref)) return "";
    return bull500LastVisitLabel(this.$store.game.turns, ref);
  },

  /** Whether the open visit is unlocked: `Unlocked` after a bull, else `Locked`. */
  lockLabel(this: Bull500PlayContext): string {
    const seat = seatStateFor(this.state(), onlySeatRef(this) ?? "");
    if (!seat) return "";
    return seat.unlocked ? "Unlocked" : "Locked";
  },

  isBullVisit(): boolean {
    return false;
  },

  /** The open (or last) visit's darts: a bull or a scoring 20 is a hit. */
  previewSegments(this: Bull500PlayContext): GamePreviewSegment[] {
    return playPreviewSegments(
      this.$store.game.turns,
      this.hiddenTurnKey,
      (dart) =>
        dart.hitTargetNumber === BULL_TARGET_NUMBER ||
        dart.hitTargetNumber === BULL_500_LIVE_NUMBER
          ? "hit"
          : "miss",
    );
  },

  /** Tapping the selected ring again returns to SINGLE. */
  setRing(this: Bull500PlayContext, ring: MarksRing) {
    toggleMarksRing(this, ring);
  },

  /** A tap on a board number with the selected ring; the ring then resets. */
  async recordNumber(this: Bull500PlayContext, n: number) {
    await recordMarksTap(this, n);
  },

  /** A tap on the bull with the selected ring: double is the inner bull. */
  async recordBull(this: Bull500PlayContext) {
    await recordMarksTap(this, BULL_TARGET_NUMBER);
  },

  /** A dart off the board: scores nothing. */
  async recordMiss(this: Bull500PlayContext) {
    await recordMarksMiss(this);
  },

  uploadAndCompleteSession(this: Bull500PlayContext): Promise<void> {
    const turns = [...this.$store.game.turns];
    return playUploadAndCompleteSession(this, (finalState) => ({
      status: "COMPLETE",
      winningSideKey: finalState.winningSideKey,
      seats: finalState.seats.map((seat) => bull500SeatResult(seat, turns)),
    }));
  },

  resultsTitle(this: Bull500PlayContext): string {
    const seat = this.resultsSnapshot?.seats[0];
    if (!seat) return "Session complete";
    return `${BULL_500_TARGET} in ${seat.visits} visits`;
  },

  /** Replays the same preset. */
  playAgain(this: Bull500PlayContext) {
    return runPlayAgain(this, GAME_TYPE_KEY, RULESET_VERSION_KEY, (engine) =>
      engine instanceof Bull500Engine ? engine : null,
    );
  },
};

export function bull500Play() {
  return {
    ...playScreenState<Bull500Engine, Bull500ResultsSnapshot>(),
    ...playAgainStarterData(),
    ...boardPlayActions({ gameTypeKey: GAME_TYPE_KEY, resume: resumeEngine }),
    ...playScreenActions(),

    ring: "SINGLE" as MarksRing,
    ...bull500PlayMethods,
  };
}
