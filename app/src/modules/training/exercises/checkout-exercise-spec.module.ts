import { EmptyV1Config } from "@lib/training/exercises/rulesets/types";
import type { EmptyConfigData } from "@lib/types";
import type { DartExerciseSpec } from "@modules/interfaces";
import {
  foldCheckoutVisits,
  initialCheckoutSeat,
} from "@modules/game/checkout-kernel.module";
import {
  dartExerciseEngineClass,
  registerDartExercise,
} from "./dart-exercise-shell.module";
import type {
  CheckoutRunDefinition,
  DartExerciseEngineClass,
} from "./interfaces";
import type { CheckoutRunState } from "./types";

/**
 * Binds a run of attempts, one visit each unless the rules say more, to the
 * Checkout kernel and the exercise shell. Returns the class the exercise extends and `register`, which books
 * the extending class under the ruleset key. The run ends on its own when the
 * rules have no next target, a visit stays open while the kernel shows it
 * open, and `project` adds the exercise's own fields to the shared counters.
 */
export function checkoutRunExercise<
  TExt,
  TOwn,
  TConfig extends object = EmptyConfigData,
>(definition: CheckoutRunDefinition<TExt, TOwn, TConfig>) {
  type State = CheckoutRunState & TOwn;
  const { rules } = definition;
  const rulesFor = (config: TConfig) =>
    typeof rules === "function" ? rules(config) : rules;
  const spec: DartExerciseSpec<TConfig, State> = {
    exerciseRulesetVersionKey: definition.exerciseRulesetVersionKey,
    parse: (config) =>
      definition.parse?.(config) ?? (EmptyV1Config.parse(config) as TConfig),
    intent: definition.intent,
    isVisitOpen: (_turn, { dartsInVisit }) => dartsInVisit > 0,
    ends: ({ finishes }) => finishes === 1,
    fold({ turns }, config, expired) {
      const seat = foldCheckoutVisits(
        turns,
        initialCheckoutSeat(definition.firstTarget, definition.initialExt),
        { visitsPerAttempt: 1, ...rulesFor(config) },
      );
      const finished = seat.status === "DONE";
      return {
        ...definition.project(seat, turns, config),
        attempts: seat.attempts,
        finishes: finished ? 1 : 0,
        dartsInVisit: seat.dartsInVisit,
        dartsThrown: turns.reduce((sum, turn) => sum + turn.darts.length, 0),
        status: expired || finished ? "COMPLETE" : "IN_PROGRESS",
      };
    },
  };
  return {
    Engine: dartExerciseEngineClass(spec),
    register: (Named: DartExerciseEngineClass<TConfig, State>) =>
      registerDartExercise(spec, Named),
  };
}
