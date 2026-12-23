import type { SetupFinishConfigData } from "@lib/types";
import { SetupFinishV1Config } from "@lib/training/exercises/rulesets/types";
import type { CheckoutRules, DartExerciseSpec } from "@modules/interfaces";
import type {
  BoardTarget,
  CheckoutSeat,
  TurnFact,
  VisitVerdict,
} from "@modules/types";
import { doublesPath, isHitOn } from "@modules/game/board-progression.module";
import {
  foldCheckoutVisits,
  initialCheckoutSeat,
} from "@modules/game/checkout-kernel.module";
import {
  doubleTargetIntent,
  NO_INTENT,
  sumDartScores,
} from "@modules/game/turn-log.module";
import {
  dartExerciseEngineClass,
  registerDartExercise,
} from "./dart-exercise-shell.module";
import type { SetupFinishState } from "./types";

/** What the first two darts must total before the finish dart is thrown. */
const SETUP_THRESHOLD = 80;
const SETUP_DARTS = 2;

/** The doubles a run clears in order: D1 to D20, then the bullseye. */
export const SETUP_FINISH_PATH: readonly BoardTarget[] = doublesPath();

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
const SETUP_FINISH_RULES: CheckoutRules<null> = {
  visitsPerAttempt: 1,
  judge: judgeSetupFinish,
  onAttemptClose: (seat) => seat,
  nextTarget: ({ checkouts }) =>
    checkouts < SETUP_FINISH_PATH.length ? checkouts : null,
};

const setupFinishSpec: DartExerciseSpec<
  SetupFinishConfigData,
  SetupFinishState
> = {
  exerciseRulesetVersionKey: "SETUP_FINISH_V1",
  parse: (config) => SetupFinishV1Config.parse(config),
  intent: ({ dartsInVisit, targetIndex }) =>
    dartsInVisit === SETUP_DARTS
      ? doubleTargetIntent(SETUP_FINISH_PATH[targetIndex])
      : NO_INTENT,
  isVisitOpen: (_turn, { dartsInVisit }) => dartsInVisit > 0,
  ends: ({ finishes }) => finishes === 1,
  fold({ turns }, _config, expired) {
    const seat = foldCheckoutVisits(
      turns,
      initialCheckoutSeat(0, null),
      SETUP_FINISH_RULES,
    );
    const finished = seat.status === "DONE";
    return {
      targetIndex: seat.target,
      setupTotal: seat.dartsInVisit > 0 ? seat.remaining : 0,
      attempts: seat.attempts,
      setups: turns.filter((turn) => turn.darts.length > SETUP_DARTS).length,
      cleared: seat.checkouts,
      finishes: finished ? 1 : 0,
      dartsInVisit: seat.dartsInVisit,
      dartsThrown: turns.reduce((sum, turn) => sum + turn.darts.length, 0),
      status: expired || finished ? "COMPLETE" : "IN_PROGRESS",
    };
  },
};

/** Frustration's state from a fact log alone, through the same fold the engine uses. */
export const foldSetupFinishState = setupFinishSpec.fold;

/**
 * Setup Finish ("Frustration"): two free darts for 80 or more, then the
 * third at the current double; both in one visit clear it, D1 to D20 and the
 * bullseye (`docs/game-rules/training/exercises/frustration.md`), on the
 * Checkout kernel and the exercise shell. One `TurnFact` is one attempt; a
 * failed setup closes it after two darts, and only a finish dart carries an
 * intent.
 */
export class SetupFinishEngine extends dartExerciseEngineClass(
  setupFinishSpec,
) {}

export const setupFinishEngineFactory = registerDartExercise(
  setupFinishSpec,
  SetupFinishEngine,
).factory;
