import { playAgainStarterData } from "@lib/game/play-again-starter";
import {
  playUploadAndCompleteSession,
  runPlayAgain,
} from "@lib/game/play-lifecycle";
import {
  boardPlayActions,
  playScreenActions,
  playScreenState,
} from "@lib/game/play-screen.data";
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
import type { MickeyMouseSeatState, MickeyMouseState } from "@modules/types";
import type {
  MickeyMousePlayContext,
  MickeyMouseResultsSnapshot,
  MickeyMouseSeatResult,
  MickeyMouseRing,
} from "./types";

// Value import, not `import type`: the class is the narrowing target below,
// and importing it also runs the module's side effect, which registers
// mickeyMouseEngineFactory so the registry can resolve this page's own
// RULESET_VERSION_KEY.
import {
  foldMickeyMouseState,
  isMickeyMouseTarget,
  MICKEY_MOUSE_OBJECTIVES,
  MickeyMouseEngine,
} from "@modules/game/mickey-mouse.engine.module";

const GAME_TYPE_KEY = "MICKEY_MOUSE";
const RESUMABLE = new Set<RulesetVersionKey>(["MICKEY_MOUSE_V1"]);

/** One seat's results row: darts, MPR to 2 dp, bull hits, points, the dart each objective closed on. */
export function mickeyMouseSeatResult(
  seat: MickeyMouseSeatState,
): MickeyMouseSeatResult {
  return marksBullSeatResult(seat, MICKEY_MOUSE_OBJECTIVES);
}

function computeStats(state: MickeyMouseState): MickeyMouseResultsSnapshot {
  return marksResultsSnapshot(state, mickeyMouseSeatResult);
}

function resumeEngine(
  game: MickeyMousePlayContext["$store"]["game"],
): MickeyMouseEngine | null {
  return resumeMarksEngine(
    game,
    RESUMABLE,
    (engine): engine is MickeyMouseEngine =>
      engine instanceof MickeyMouseEngine,
  );
}

/** `mickeyMousePlay`'s methods, group 1 of 2; each reads its instance through `this`. */
const mickeyMousePlayMethods1 = {
  state(this: MickeyMousePlayContext): MickeyMouseState | null {
    const config = this.$store.game.configSnapshot;
    if (!config) return null;
    return foldMickeyMouseState(
      { stages: this.$store.game.stages, turns: this.$store.game.turns },
      config,
    );
  },
};

/** `mickeyMousePlay`'s methods, group 2 of 2; each reads its instance through `this`. */
const mickeyMousePlayMethods2 = {
  ...marksCategoryInput(MICKEY_MOUSE_OBJECTIVES, 11, isMickeyMouseTarget),

  uploadAndCompleteSession(this: MickeyMousePlayContext): Promise<void> {
    return playUploadAndCompleteSession(this, computeStats);
  },

  /**
   * Replays the same configuration template the first session used, under
   * the session's own ruleset key, with no overrides.
   */
  playAgain(this: MickeyMousePlayContext) {
    const key = this.$store.game.rulesetVersionKey;
    if (!key) return Promise.resolve();
    return runPlayAgain(this, GAME_TYPE_KEY, key, (engine) =>
      engine instanceof MickeyMouseEngine ? engine : null,
    );
  },
};

export function mickeyMousePlay() {
  return {
    ...playScreenState<MickeyMouseEngine, MickeyMouseResultsSnapshot>(),
    ...playAgainStarterData(),
    ...boardPlayActions({ gameTypeKey: GAME_TYPE_KEY, resume: resumeEngine }),
    ...playScreenActions(),
    ring: "SINGLE" as MickeyMouseRing,
    ...mickeyMousePlayMethods1,

    ...marksPlayAccessors(MICKEY_MOUSE_OBJECTIVES, marksObjectiveLabel),
    ...mickeyMousePlayMethods2,
  };
}
