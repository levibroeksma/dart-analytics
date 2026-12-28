import { isGameTypeKey } from "@lib/game/rulesets/capabilities";
import { dartExerciseKindOf } from "@lib/stats/section-registry";
import {
  routineScopeKey,
  stepScopeKey,
} from "@modules/stats/routine-scope.module";
import type { CacheScope } from "@client/types";
import type { GameTypeKey, RoutineStepDescriptor } from "@lib/types";
import type { DartExerciseKind } from "@modules/types";

/** A descriptor's `gameTypeKey`, narrowed to a known `GameTypeKey`; `null` for a non-game step or a game type this client does not know. */
function stepGameType(step: RoutineStepDescriptor): GameTypeKey | null {
  return step.gameTypeKey !== null && isGameTypeKey(step.gameTypeKey)
    ? step.gameTypeKey
    : null;
}

/** A step's dart exercise kind, or `null` for a GAME step or a dartless one (Warm-Up). Resolved from the step's type *and* ruleset version, since a kind is composite wherever one type ships several rulesets. */
export function stepExerciseKind(
  step: RoutineStepDescriptor,
): DartExerciseKind | null {
  return dartExerciseKindOf(step);
}

/**
 * A step's cache scope (`CacheScope`): keyed by the step, versioned by its
 * routine, resolving compute-site against the step's own game type, and
 * carrying its dart exercise kind for `step-result`'s chunk merge.
 */
export function stepScope(
  routineKey: string,
  step: RoutineStepDescriptor,
): CacheScope {
  const scope: CacheScope = {
    key: stepScopeKey(routineKey, step.stepKey),
    gameTypeKey: stepGameType(step),
    versionKey: routineScopeKey(routineKey),
  };
  const kind = stepExerciseKind(step);
  if (kind !== null) scope.exerciseKind = kind;
  return scope;
}

/** The step a routine opens on: `stepKey` when the routine has it, else its first current step, else its first. */
export function openingStep(
  steps: readonly RoutineStepDescriptor[],
  stepKey?: string | null,
): RoutineStepDescriptor | undefined {
  return (
    steps.find((step) => step.stepKey === stepKey) ??
    steps.find((step) => step.current) ??
    steps[0]
  );
}

/** Which cards a step shows: its game's own sections, a dart exercise's step result and volume, or volume alone. */
export function stepKindOf(
  step: RoutineStepDescriptor,
): "game" | "exercise" | "dartless" {
  if (stepGameType(step) !== null) return "game";
  return stepExerciseKind(step) === null ? "dartless" : "exercise";
}
