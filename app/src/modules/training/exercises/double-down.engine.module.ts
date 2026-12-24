import type { DoubleDownConfigData } from "@lib/types";
import { DoubleDownV1Config } from "@lib/training/exercises/rulesets/types";
import type { CheckoutSeat } from "@modules/types";
import {
  seededPoolDraw,
  unreachableFails,
} from "@modules/game/checkout-policies";
import { NO_INTENT } from "@modules/game/turn-log.module";
import { configuredCheckoutRun } from "./checkout-exercise-spec.module";
import type { CheckoutRunRules } from "./interfaces";
import type { DoubleDownExt } from "./types";

const FIRST_OUTSHOT = 41;
const LAST_OUTSHOT = 80;

/**
 * The outshots a run draws from, 41 to 80. Frozen for `DOUBLE_DOWN_V1`: a
 * stored draw seed must replay to the same outshots, so a change here is a
 * new ruleset version.
 */
export const DOUBLE_DOWN_POOL: readonly number[] = Array.from(
  { length: LAST_OUTSHOT - FIRST_OUTSHOT + 1 },
  (_, offset) => FIRST_OUTSHOT + offset,
);

/** The outshot after `cleared` checkouts, never the one just checked out. */
function nextOutshot(
  drawSeed: number,
  current: number,
  cleared: number,
): number {
  return seededPoolDraw(
    drawSeed,
    DOUBLE_DOWN_POOL.filter((outshot) => outshot !== current),
    cleared,
  );
}

function noteTry(
  seat: CheckoutSeat<DoubleDownExt>,
  passed: boolean,
): CheckoutSeat<DoubleDownExt> {
  return {
    ...seat,
    ext: {
      lastAttempt: passed ? "CHECKOUT" : "FAILED",
      failedTries: passed ? 0 : seat.ext.failedTries + 1,
    },
  };
}

function rules({
  drawSeed,
}: DoubleDownConfigData): CheckoutRunRules<DoubleDownExt> {
  return {
    judge: unreachableFails,
    onAttemptClose: noteTry,
    nextTarget: ({ target, checkouts }, passed) =>
      passed ? nextOutshot(drawSeed, target, checkouts) : target,
  };
}

const run = configuredCheckoutRun({
  exerciseRulesetVersionKey: "DOUBLE_DOWN_V1",
  parse: (config) => DoubleDownV1Config.parse(config),
  firstTarget: ({ drawSeed }) => seededPoolDraw(drawSeed, DOUBLE_DOWN_POOL, 0),
  initialExt: { lastAttempt: null, failedTries: 0 } as DoubleDownExt,
  rules,
  project: ({ target, remaining, checkouts, ext }) => ({
    outshot: target,
    remaining,
    checkouts,
    currentTry: ext.failedTries + 1,
    lastAttempt: ext.lastAttempt,
  }),
  intent: () => NO_INTENT,
});

/**
 * Double Down: a drawn outshot from 41 to 80, one visit per try, X01
 * double-out; a failed try keeps the outshot and a checkout draws the next,
 * until the time runs out
 * (`docs/game-rules/training/exercises/double-down.md`), on the Checkout
 * kernel and the exercise shell. One `TurnFact` is one try; free aim.
 */
export class DoubleDownEngine extends run.Engine {}

/** `foldDoubleDownState` derives the state from a fact log alone, as the engine does. */
export const { factory: doubleDownEngineFactory, fold: foldDoubleDownState } =
  run.register(DoubleDownEngine);
