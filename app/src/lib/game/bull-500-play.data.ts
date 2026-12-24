import {
  playScreenState,
  boardPlayActions,
  playScreenActions,
  resetTimerForPlayAgain,
  seatStateFor,
  timedPlayData,
} from "@lib/game/play-screen.data";
import { playAgainStarterData } from "@lib/game/play-again-starter";
import {
  bull500BestRunLabel,
  bull500LastVisitLabel,
  bull500SeatResult,
} from "@lib/game/bull-500-seats";
import { numberBullMissTapActions } from "@lib/game/marks-play.data";
import {
  playPreviewSegments,
  playUploadAndCompleteSession,
  resumeVersionedEngine,
  runPlayAgain,
  variantsPlayAgain,
} from "@lib/game/play-lifecycle";
import { joinSubtitle } from "@lib/game/play-subtitle";
import {
  finishTimedRunIfExpired,
  formatRemaining,
  restartCountdown,
  resumeTimedRun,
} from "@lib/game/play-countdown";
import type { Bull500EngineConfig, RulesetVersionKey } from "@lib/types";
import type { Bull500State } from "@modules/types";
import type {
  Bull500PlayContext,
  Bull500ResultsSnapshot,
  CountdownConfig,
  GamePreviewSegment,
  MarksRing,
} from "./types";
import {
  BULL_500_LIVE_NUMBER,
  BULL_500_TARGET,
  Bull500Engine,
  bull500VisitPoints,
  foldBull500State,
  isTimedBull500,
} from "@modules/game/bull-500.engine.module";
import { BULL_TARGET_NUMBER } from "@modules/game/board-progression.module";

const GAME_TYPE_KEY = "BULL_500";
const RESUMABLE = new Set<RulesetVersionKey>(["BULL_500_V1", "BULL_500_V2"]);

/** The version a snapshot's shape names: only V2 carries a duration. */
function versionOf(config: Bull500EngineConfig): RulesetVersionKey {
  return "durationType" in config ? "BULL_500_V2" : "BULL_500_V1";
}

/** The countdown's view of a snapshot; null for V1, which has no clock. */
function countdownOf(
  config: Bull500EngineConfig | null,
): CountdownConfig | null {
  return config && "durationType" in config ? config : null;
}

/** Rebuilds the engine for the persisted session from the store's fact log. */
function resumeEngine(
  game: Bull500PlayContext["$store"]["game"],
): Bull500Engine | null {
  return resumeVersionedEngine(
    game,
    RESUMABLE,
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
      this.$store.game.timerExpired ?? false,
    );
  },

  /** Play-header subtitle: the target and the live segment; a timed session names its run and the best one so far. */
  subtitle(this: Bull500PlayContext): string {
    if (!this.$store.game.configSnapshot) return "";
    const timed = seatStateFor(this.state(), onlySeatRef(this) ?? "")?.timed;
    if (timed) {
      return joinSubtitle([
        `Run ${timed.run}`,
        timed.completed > 0
          ? `Best ${bull500BestRunLabel(timed)}`
          : `First to ${BULL_500_TARGET}`,
      ]);
    }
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

  isTimed(this: Bull500PlayContext): boolean {
    const config = this.$store.game.configSnapshot;
    return config !== null && isTimedBull500(config);
  },

  remainingLabel(this: Bull500PlayContext): string {
    return formatRemaining(this.$store.game.timerRemainingMs);
  },

  finishIfExpired(this: Bull500PlayContext): Promise<void> {
    return finishTimedRunIfExpired(this);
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
};

/** `bull500Play`'s result and replay methods; each reads its instance through `this`. */
const bull500PlayResults = {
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
    if (seat.runs !== null) {
      return `Time: ${seat.runs} ${seat.runs === 1 ? "run" : "runs"} completed`;
    }
    return `${BULL_500_TARGET} in ${seat.visits} visits`;
  },

  /** Replays under the session's own version and settings; a timed session restarts its countdown. */
  playAgain(this: Bull500PlayContext) {
    const config = this.$store.game.configSnapshot;
    if (!config) return Promise.resolve();
    const key = versionOf(config);
    return runPlayAgain(
      this,
      GAME_TYPE_KEY,
      key,
      (engine) => (engine instanceof Bull500Engine ? engine : null),
      variantsPlayAgain(key),
      () => resetTimerForPlayAgain(this),
      (engine) =>
        restartCountdown(
          this,
          countdownOf(this.$store.game.configSnapshot),
          engine,
        ),
    );
  },
};

export function bull500Play() {
  return {
    ...playScreenState<Bull500Engine, Bull500ResultsSnapshot>(),
    ...playAgainStarterData(),
    ...boardPlayActions({
      gameTypeKey: GAME_TYPE_KEY,
      resume: resumeEngine,
      afterInit: (context: Bull500PlayContext) =>
        resumeTimedRun(
          context,
          countdownOf(context.$store.game.configSnapshot),
        ),
    }),
    ...playScreenActions(),
    ...timedPlayData(),

    ring: "SINGLE" as MarksRing,
    ...bull500PlayMethods,
    ...numberBullMissTapActions(),
    ...bull500PlayResults,
  };
}
