import { boardTargetLabel } from "@modules/game/board-progression.module";
import {
  DOUBLES_COUNTDOWN_PATH,
  DOUBLES_COUNTDOWN_START,
} from "@modules/training/exercises/doubles-countdown.engine.module";
import { HALVING_DOUBLES_PATH } from "@modules/training/exercises/halving-doubles.engine.module";
import { SNAKES_LADDERS_PATH } from "@modules/training/exercises/snakes-ladders.engine.module";
import {
  WIDE_CHIPS,
  countReadouts,
  pathChipReadouts,
  rateReadouts,
  stateReadouts,
} from "./readouts";
import { checkoutMark, signedPoints } from "./result-labels";

/** The round in play out of Doubles Countdown's 21, as "7/21". */
const countdownRound = (targetIndex: number): string => {
  const rounds = DOUBLES_COUNTDOWN_PATH.length;
  return `${Math.min(targetIndex + 1, rounds)}/${rounds}`;
};

/** Panel readouts of the exercises thrown at doubles. */
export const doublesReadouts = {
  ...countReadouts("doublesLockEngine", {
    doublesLockBonus: "bonus",
    doublesLockPasses: "passes",
  }),
  ...stateReadouts("doublesLockEngine", "", {
    doublesLockTargetLabel: (state) => boardTargetLabel(state.currentDouble),
  }),
  ...stateReadouts("doublesLockEngine", "—", {
    doublesLockLastLockLabel: ({ lastLock }) =>
      lastLock ? boardTargetLabel(lastLock) : "—",
    doublesLockBestPass: ({ bestPassDarts }) =>
      bestPassDarts === null ? "—" : `${bestPassDarts} darts`,
  }),

  /** Snakes & Ladders' LEVEL score: 1 for D1 up to 21 for the bull. */
  ...stateReadouts("snakesLaddersEngine", 1, {
    snakesLaddersLevel: (state) => state.levelIndex + 1,
  }),
  ...stateReadouts("snakesLaddersEngine", "", {
    snakesLaddersTargetLabel: (state) => boardTargetLabel(state.currentLevel),
    snakesLaddersHighest: (state) => boardTargetLabel(state.highestLevel),
  }),
  ...countReadouts("snakesLaddersEngine", { snakesLaddersRounds: "rounds" }),
  ...rateReadouts("snakesLaddersEngine", {
    snakesLaddersRate: ["hits", "dartsThrown"],
  }),
  ...pathChipReadouts(
    "snakesLadders",
    SNAKES_LADDERS_PATH,
    (ctx) => ctx.snakesLaddersEngine?.state().levelIndex ?? 0,
  ),

  ...stateReadouts("doublesCountdownEngine", DOUBLES_COUNTDOWN_START, {
    doublesCountdownRemaining: (state) => state.remaining,
  }),
  ...stateReadouts("doublesCountdownEngine", countdownRound(0), {
    doublesCountdownRound: (state) => countdownRound(state.targetIndex),
  }),
  ...countReadouts("doublesCountdownEngine", { doublesCountdownHits: "hits" }),
  ...rateReadouts("doublesCountdownEngine", {
    doublesCountdownRate: ["hits", "dartsThrown"],
  }),
  ...pathChipReadouts(
    "doublesCountdown",
    DOUBLES_COUNTDOWN_PATH,
    (ctx) => ctx.doublesCountdownEngine?.state().targetIndex ?? 0,
  ),

  ...countReadouts("halvingDoublesEngine", {
    halvingDoublesPoints: "points",
    halvingDoublesLeft: "remaining",
  }),
  /** The double in play: half of what is left. */
  ...stateReadouts("halvingDoublesEngine", "", {
    halvingDoublesTargetLabel: (state) => `D${state.remaining / 2}`,
  }),
  /** Listed doubles checked out of the ten, as "3/10". */
  ...stateReadouts("halvingDoublesEngine", `0/${HALVING_DOUBLES_PATH.length}`, {
    halvingDoublesHit: (state) =>
      `${state.checkouts}/${HALVING_DOUBLES_PATH.length}`,
  }),
  ...stateReadouts("halvingDoublesEngine", "—", {
    halvingDoublesLastResult: (state) => signedPoints(state.lastPoints),
  }),
  ...pathChipReadouts(
    "halvingDoubles",
    HALVING_DOUBLES_PATH,
    (ctx) => ctx.halvingDoublesEngine?.state().targetIndex ?? 0,
    WIDE_CHIPS,
  ),

  ...countReadouts("doubleDownEngine", {
    doubleDownLeft: "remaining",
    doubleDownOutshot: "outshot",
    doubleDownTry: "currentTry",
    doubleDownCheckouts: "checkouts",
  }),
  ...stateReadouts("doubleDownEngine", "—", {
    doubleDownLastResult: (state) => checkoutMark(state.lastAttempt),
  }),
  ...rateReadouts("doubleDownEngine", {
    doubleDownRate: ["checkouts", "attempts"],
  }),
};
