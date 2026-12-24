import { SetupFinishV1Config } from "@lib/training/exercises/rulesets/types";
import type { SetupFinishConfigData } from "@lib/types";
import type {
  BoardTarget,
  CheckoutSeat,
  TurnFact,
  VisitVerdict,
} from "@modules/types";
import { doublesPath, isHitOn } from "@modules/game/board-progression.module";
import {
  doubleTargetIntent,
  NO_INTENT,
  sumDartScores,
} from "@modules/game/turn-log.module";
import { checkoutRunExercise } from "./checkout-exercise-spec.module";
import type { CheckoutRunRules } from "./interfaces";

/** What the first two darts must total before the finish dart is thrown. */
const SETUP_THRESHOLD = 80;
const SETUP_DARTS = 2;

/** The doubles a run clears in order: D1 to D20, then the bullseye. */
export const SETUP_FINISH_PATH: readonly BoardTarget[] = doublesPath();

/** How many of the path's targets a run clears: all 21, or 20 without the bullseye. */
function pathLengthOf(config: SetupFinishConfigData): number {
  return SETUP_FINISH_PATH.length - (config.bullFinish === false ? 1 : 0);
}

/**
 * Judges a visit: two free darts under 80 fail it, a setup leaves it open
 * for the finish dart, which passes only in the current target's double. The
 * seat's `target` is an index into the path; `remaining` is the setup so far.
 */
function judgeSetupFinish(
  seat: CheckoutSeat<null>,
  { darts }: TurnFact,
): VisitVerdict {
  const setup = sumDartScores(darts.slice(0, SETUP_DARTS));
  if (darts.length < SETUP_DARTS)
    return { kind: "OPEN", remaining: setup, darts: darts.length };
  if (setup < SETUP_THRESHOLD) return { kind: "FAIL" };
  const finish = darts.at(SETUP_DARTS);
  if (!finish) return { kind: "OPEN", remaining: setup, darts: SETUP_DARTS };
  return isHitOn(SETUP_FINISH_PATH[seat.target], finish)
    ? { kind: "CHECKOUT", darts: darts.length }
    : { kind: "FAIL" };
}

/** One visit per attempt; the targets cleared so far index the next one. */
function setupFinishRules(
  config: SetupFinishConfigData,
): CheckoutRunRules<null> {
  return {
    judge: judgeSetupFinish,
    onAttemptClose: (seat) => seat,
    nextTarget: ({ checkouts }) =>
      checkouts < pathLengthOf(config) ? checkouts : null,
  };
}

const run = checkoutRunExercise({
  exerciseRulesetVersionKey: "SETUP_FINISH_V1",
  firstTarget: 0,
  initialExt: null,
  parse: (config: SetupFinishConfigData) => SetupFinishV1Config.parse(config),
  rules: setupFinishRules,
  project: (seat, turns, config) => ({
    targetIndex: seat.target,
    pathLength: pathLengthOf(config),
    setupTotal: seat.dartsInVisit > 0 ? seat.remaining : 0,
    setups: turns.filter((turn) => turn.darts.length > SETUP_DARTS).length,
    cleared: seat.checkouts,
  }),
  intent: ({ dartsInVisit, targetIndex }) =>
    dartsInVisit === SETUP_DARTS
      ? doubleTargetIntent(SETUP_FINISH_PATH[targetIndex])
      : NO_INTENT,
});

/**
 * Setup Finish ("Frustration"): two free darts for 80 or more, then the
 * third at the current double; both in one visit clear it, D1 to D20 and, unless the
 * config leaves it out, the bullseye (`docs/game-rules/training/exercises/frustration.md`), on the
 * Checkout kernel and the exercise shell. One `TurnFact` is one attempt; a
 * failed setup closes it after two darts, and only a finish dart carries an
 * intent.
 */
export class SetupFinishEngine extends run.Engine {}

/** `foldSetupFinishState` derives the state from a fact log alone, as the engine does. */
export const { factory: setupFinishEngineFactory, fold: foldSetupFinishState } =
  run.register(SetupFinishEngine);
