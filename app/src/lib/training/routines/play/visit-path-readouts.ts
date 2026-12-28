import type { BoardTarget } from "@modules/types";
import type { RoutinePlayContext } from "@lib/types";
import { boardTargetLabel } from "@modules/game/board-progression.module";
import { dartsPerSuccessDisplay } from "@lib/game/play-visit-stats";
import { SETUP_FINISH_PATH } from "@modules/training/exercises/setup-finish.engine.module";
import {
  WIDE_CHIPS,
  countReadouts,
  pathChipReadouts,
  rateReadouts,
  stateReadouts,
} from "./readouts";

/** The targets the open Frustration run clears; the full path while none is open. */
function setupFinishPathOf(ctx: RoutinePlayContext): readonly BoardTarget[] {
  return SETUP_FINISH_PATH.slice(
    0,
    ctx.setupFinishEngine?.state().pathLength ?? SETUP_FINISH_PATH.length,
  );
}

/** Panel readouts of the exercises that judge a whole visit: a fixed route, a setup or an exact total. */
export const visitPathReadouts = {
  ...countReadouts("visitPathEngine", {
    visitPathCheckouts: "checkouts",
    visitPathAttempts: "attempts",
  }),
  /** The last judged attempt's darts on target, as "2/3"; "—" before the first. */
  ...stateReadouts("visitPathEngine", "—", {
    visitPathLastResult: ({ lastAttempt }) =>
      lastAttempt === null ? "—" : `${lastAttempt}/3`,
  }),
  ...rateReadouts("visitPathEngine", {
    visitPathTrebleRate: ["trebleHits", "trebleDarts"],
    visitPathBullRate: ["bullseyes", "bullDarts"],
  }),

  ...countReadouts("setupFinishEngine", {
    setupFinishTotal: "setupTotal",
    setupFinishAttempts: "attempts",
  }),
  ...stateReadouts("setupFinishEngine", "", {
    setupFinishTargetLabel: (state) =>
      boardTargetLabel(SETUP_FINISH_PATH[state.targetIndex]),
  }),
  /** Targets cleared out of the run's path, as "3/21". */
  ...stateReadouts("setupFinishEngine", `0/${SETUP_FINISH_PATH.length}`, {
    setupFinishCleared: (state) => `${state.cleared}/${state.pathLength}`,
  }),
  ...rateReadouts("setupFinishEngine", {
    setupFinishSetupRate: ["setups", "attempts"],
  }),
  ...pathChipReadouts(
    "setupFinish",
    setupFinishPathOf,
    (ctx) => ctx.setupFinishEngine?.state().targetIndex ?? 0,
    WIDE_CHIPS,
  ),

  ...countReadouts("exactTotalEngine", {
    exactTotalTotal: "total",
    exactTotalLeft: "remaining",
    exactTotalAttemptDart: "attemptDart",
  }),
  /** How the last attempt ended: "100", "OVER" or "UNDER", a dash before the first. */
  ...stateReadouts("exactTotalEngine", "—", {
    exactTotalLastResult: ({ lastAttempt }) =>
      lastAttempt === "SUCCESS" ? "100" : (lastAttempt ?? "—"),
  }),
  /** Successes over judged attempts, "2/5". */
  ...stateReadouts("exactTotalEngine", "0/0", {
    exactTotalSuccesses: (state) => `${state.successes}/${state.attempts}`,
  }),
  ...rateReadouts(
    "exactTotalEngine",
    { exactTotalDartsPerSuccess: ["successDarts", "successes"] },
    dartsPerSuccessDisplay,
  ),
};
