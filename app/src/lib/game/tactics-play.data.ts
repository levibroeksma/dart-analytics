import {
  playScreenState,
  boardPlayActions,
  playScreenActions,
} from "@lib/game/play-screen.data";
import { playAgainStarterData } from "@lib/game/play-again-starter";
import {
  marksClockActions,
  marksRunsResult,
  playMarksAgain,
} from "@lib/game/marks-timed-play";
import { resumeTimedRun } from "@lib/game/timed-run-play";
import { playUploadAndCompleteSession } from "@lib/game/play-lifecycle";
import {
  marksBullSeatResult,
  marksCategoryInput,
  marksResultsSnapshot,
} from "@lib/game/marks-category-play";
import {
  marksObjectiveLabel,
  marksPlayAccessors,
  resumeMarksEngine,
} from "@lib/game/marks-play.data";
import type { RulesetVersionKey } from "@lib/types";
import type { TacticsSeatState, TacticsState } from "@modules/types";
import type {
  TacticsPlayContext,
  TacticsResultsSnapshot,
  TacticsRing,
  TacticsSeatResult,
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

const GAME_TYPE_KEY = "TACTICS";
const RESUMABLE = new Set<RulesetVersionKey>([
  "TACTICS_V1",
  "TACTICS_V2",
  "TACTICS_V3",
]);

/** One seat's results row: darts, MPR to 2 dp, bull hits, the dart each objective closed on; against the clock, over every run (`marksRunsResult`). */
export function tacticsSeatResult(seat: TacticsSeatState): TacticsSeatResult {
  return {
    ...marksBullSeatResult(seat, TACTICS_OBJECTIVES),
    ...marksRunsResult(seat),
  };
}

function computeStats(state: TacticsState): TacticsResultsSnapshot {
  return marksResultsSnapshot(state, tacticsSeatResult);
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
  ...marksCategoryInput(TACTICS_OBJECTIVES, 14, isTacticsTarget),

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
      afterInit: (context: TacticsPlayContext) => resumeTimedRun(context),
    }),
    ...playScreenActions(),
    ...marksClockActions(),

    ring: "SINGLE" as TacticsRing,
    ...tacticsPlayMethods1,

    ...marksPlayAccessors(TACTICS_OBJECTIVES, marksObjectiveLabel),
    ...tacticsPlayMethods2,
  };
}
