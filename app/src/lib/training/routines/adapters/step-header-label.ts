import {
  resolveStepAdapter,
  stepAdapterKey,
} from "@lib/training/routines/adapters/step-adapter.registry";
import type { StoredStepKeys } from "@lib/types";

/** The header label of the adapter a stored step or session plays through; `undefined` when no adapter matches. */
export function stepHeaderLabel(step: StoredStepKeys): string | undefined {
  const key = stepAdapterKey({
    exerciseTypeKey: step.exerciseTypeKey,
    exerciseRulesetVersionKey: step.exerciseRulesetVersionKey,
    gameRulesetVersionKey: step.rulesetVersionKey,
  });
  return resolveStepAdapter(key)?.headerLabel;
}

/** `stepHeaderLabel` capitalized as a page title; the raw exercise type when no adapter matches. */
export function stepTitle(step: StoredStepKeys): string {
  const label = stepHeaderLabel(step);
  if (label === undefined) return step.exerciseTypeKey;
  return label.charAt(0).toUpperCase() + label.slice(1);
}
