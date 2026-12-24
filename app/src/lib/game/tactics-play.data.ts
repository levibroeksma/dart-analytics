import {
  playScreenState,
  boardPlayActions,
  playScreenActions,
} from "@lib/game/play-screen.data";
import { playAgainStarterData } from "@lib/game/play-again-starter";
import { BULL_TARGET_NUMBER } from "@modules/game/board-progression.module";
import {
  marksClockActions,
  marksRunsResult,
  playMarksAgain,
  resumeMarksCountdown,
} from "@lib/game/marks-timed-play";
import { playUploadAndCompleteSession } from "@lib/game/play-lifecycle";
import {
  duelWinningSideKey,
  marksNumberTargets,
  marksObjectiveLabel,
  marksPlayAccessors,
  marksPreviewSegments,
  recordMarksMiss,
  recordMarksTap,
  resumeMarksEngine,
  toggleMarksRing,
} from "@lib/game/marks-play.data";
import type { RulesetVersionKey } from "@lib/types";
import type { TacticsSeatState, TacticsState } from "@modules/types";
import type {
  Bobs27PreviewSegment,
  TacticsPlayContext,
  TacticsResultsSnapshot,
  TacticsRing,
  TacticsSeatResult,
  TacticsTapTarget,
} from "./types";

// Value import, not `import type`: the class is the narrowing target below,
// and importing it also runs the module's side effect, which registers
// tacticsEngineFactory so the registry can resolve this page's own
// RULESET_VERSION_KEY.
import {
  foldTacticsState,
  isTacticsTarget,
  TACTICS_OBJECTIVES,
  TacticsEngine,
} from "@modules/game/tactics.engine.module";
import { marksPerRound, marksTotals } from "@modules/game/marks-close.module";

const GAME_TYPE_KEY = "TACTICS";
const RESUMABLE = new Set<RulesetVersionKey>([
  "TACTICS_V1",
  "TACTICS_V2",
  "TACTICS_V3",
]);

const NUMBER_TARGETS: TacticsTapTarget[] =
  marksNumberTargets(TACTICS_OBJECTIVES);

const LOW_TARGETS: TacticsTapTarget[] = Array.from({ length: 14 }, (_, i) => ({
  number: 14 - i,
  label: String(14 - i),
}));

/** One seat's results row: darts, MPR to 2 dp, bull hits, the dart each objective closed on; against the clock, over every run (`marksRunsResult`). */
export function tacticsSeatResult(seat: TacticsSeatState): TacticsSeatResult {
  return {
    participantRef: seat.participantRef,
    sideKey: seat.sideKey,
    darts: seat.dartsThrown,
    marksPerRound: marksPerRound(seat).toFixed(2),
    bulls:
      marksTotals(seat).objectiveHits[
        TACTICS_OBJECTIVES.indexOf(BULL_TARGET_NUMBER)
      ],
    points: seat.points,
    dartsToClose: [...seat.closedAtDart],
    ...marksRunsResult(seat),
  };
}

function computeStats(state: TacticsState): TacticsResultsSnapshot {
  return {
    status: "COMPLETE",
    winningSideKey: duelWinningSideKey(state),
    seats: state.seats.map(tacticsSeatResult),
  };
}

function resumeEngine(
  game: TacticsPlayContext["$store"]["game"],
): TacticsEngine | null {
  return resumeMarksEngine(
    game,
    RESUMABLE,
    (engine): engine is TacticsEngine => engine instanceof TacticsEngine,
  );
}

/** `tacticsPlay`'s methods, group 1 of 2; each reads its instance through `this`. */
const tacticsPlayMethods1 = {
  state(this: TacticsPlayContext): TacticsState | null {
    const config = this.$store.game.configSnapshot;
    if (!config) return null;
    return foldTacticsState(
      { stages: this.$store.game.stages, turns: this.$store.game.turns },
      config,
      this.$store.game.timerExpired ?? false,
    );
  },
};

/** `tacticsPlay`'s methods, group 2 of 2; each reads its instance through `this`. */
const tacticsPlayMethods2 = {
  previewSegments(this: TacticsPlayContext): Bobs27PreviewSegment[] {
    return marksPreviewSegments(
      this.$store.game.turns,
      this.hiddenTurnKey,
      isTacticsTarget,
    );
  },

  /** Tapping the selected ring again returns to SINGLE. */
  setRing(this: TacticsPlayContext, ring: TacticsRing) {
    toggleMarksRing(this, ring);
  },

  /** The buttons the recreational input shows: 20–15 and Bull, plus 14…1
   * once Double or Treble is selected so a D/T on any number can be entered. */
  tapTargets(this: TacticsPlayContext): TacticsTapTarget[] {
    return this.ring === "SINGLE"
      ? NUMBER_TARGETS
      : [...NUMBER_TARGETS, ...LOW_TARGETS];
  },

  /** The recreational input's entry point: a tap on a board number with the
   * selected ring. The ring resets after every tap; Treble on the bull
   * (which has no such ring) records a single bull. */
  async recordTarget(this: TacticsPlayContext, number: number) {
    await recordMarksTap(this, number);
  },

  /** A dart off every objective: counts as thrown, marks nothing. */
  async recordMiss(this: TacticsPlayContext) {
    await recordMarksMiss(this);
  },

  uploadAndCompleteSession(this: TacticsPlayContext): Promise<void> {
    return playUploadAndCompleteSession(this, computeStats);
  },

  /** Replays under the session's own ruleset key, with its minutes when timed. */
  playAgain(this: TacticsPlayContext) {
    return playMarksAgain(this, GAME_TYPE_KEY, (engine) =>
      engine instanceof TacticsEngine ? engine : null,
    );
  },
};

export function tacticsPlay() {
  return {
    ...playScreenState<TacticsEngine, TacticsResultsSnapshot>(),
    ...playAgainStarterData(),
    ...boardPlayActions({
      gameTypeKey: GAME_TYPE_KEY,
      resume: resumeEngine,
      afterInit: resumeMarksCountdown<TacticsEngine>,
    }),
    ...playScreenActions(),
    ...marksClockActions(),

    ring: "SINGLE" as TacticsRing,
    ...tacticsPlayMethods1,

    ...marksPlayAccessors(TACTICS_OBJECTIVES, marksObjectiveLabel),
    ...tacticsPlayMethods2,
  };
}
