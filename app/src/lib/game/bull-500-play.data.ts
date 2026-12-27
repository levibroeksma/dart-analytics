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
  resumeTimedRun,
  startTimedRun,
  timedRunActions,
} from "@lib/game/timed-run-play";
import type { RulesetVersionKey } from "@lib/types";
import type { Bull500State } from "@modules/types";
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
import { BULL_TARGET_NUMBER } from "@modules/game/board-progression.module";

const GAME_TYPE_KEY = "BULL_500";
const RESUMABLE = new Set<RulesetVersionKey>([
  "BULL_500_V1",
  "BULL_500_V2",
  "BULL_500_V3",
]);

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
    const config = this.$store.game.configSnapshot;
    if (!config) return "";
    const { target, liveNumbers } = bull500RulesOf(config);
    const timed = seatStateFor(this.state(), onlySeatRef(this) ?? "")?.timed;
    if (timed) {
      return joinSubtitle([
        `Run ${timed.run}`,
        timed.completed > 0
          ? `Best ${bull500BestRunLabel(timed, target)}`
          : `First to ${target}`,
      ]);
    }
    return joinSubtitle([
      `Bull, then ${liveNumbers.length === 1 ? `${liveNumbers[0]}s` : liveNumbers.join("/")}`,
      `First to ${target}`,
    ]);
  },

  /** The running points total toward the target. */
  totalLabel(this: Bull500PlayContext): string {
    const seat = seatStateFor(this.state(), onlySeatRef(this) ?? "");
    return seat ? String(seat.total) : "";
  },

  /** The open visit's points so far; `—` with no dart thrown yet. */
  visitLabel(this: Bull500PlayContext): string {
    const seat = seatStateFor(this.state(), onlySeatRef(this) ?? "");
    if (!seat) return "";
    return seat.dartsInVisit === 0 ? "—" : String(seat.latestPoints);
  },

  /** How the last closed visit scored: `+80`, `0` or `Locked`. */
  lastLabel(this: Bull500PlayContext): string {
    const ref = onlySeatRef(this);
    const { configSnapshot, turns } = this.$store.game;
    if (!ref || !configSnapshot || !seatStateFor(this.state(), ref)) return "";
    const { liveNumbers } = bull500RulesOf(configSnapshot);
    return bull500LastVisitLabel(turns, ref, liveNumbers);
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

  /** The open (or last) visit's darts: a bull or a live number is a hit. */
  previewSegments(this: Bull500PlayContext): GamePreviewSegment[] {
    const config = this.$store.game.configSnapshot;
    const live = config ? bull500RulesOf(config).liveNumbers : [];
    return playPreviewSegments(
      this.$store.game.turns,
      this.hiddenTurnKey,
      (dart) =>
        dart.hitTargetNumber === BULL_TARGET_NUMBER ||
        live.includes(dart.hitTargetNumber ?? 0)
          ? "hit"
          : "miss",
    );
  },
};

/** `bull500Play`'s result and replay methods; each reads its instance through `this`. */
const bull500PlayResults = {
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
    if (seat.runs !== null) {
      return `Time: ${seat.runs} ${seat.runs === 1 ? "run" : "runs"} completed`;
    }
    return `${bull500RulesOf(config).target} in ${seat.visits} visits`;
  },

  /** Replays under the session's own version and settings; a timed session restarts its countdown. */
  playAgain(this: Bull500PlayContext) {
    const key = this.$store.game.rulesetVersionKey;
    if (!key) return Promise.resolve();
    return runPlayAgain(
      this,
      GAME_TYPE_KEY,
      key,
      (engine) => (engine instanceof Bull500Engine ? engine : null),
      variantsPlayAgain(key),
      () => resetTimerForPlayAgain(this),
      (engine) => startTimedRun(this, engine),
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
      afterInit: (context: Bull500PlayContext) => resumeTimedRun(context),
    }),
    ...playScreenActions(),
    ...timedPlayData(),
    ...timedRunActions(),

    ring: "SINGLE" as MarksRing,
    ...bull500PlayMethods,
    ...numberBullMissTapActions(),
    ...bull500PlayResults,
  };
}
