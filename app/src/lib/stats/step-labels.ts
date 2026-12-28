import { minutes } from "@lib/stats/routine-totals";
import { stepHeaderLabel } from "@lib/training/routines/adapters/step-header-label";
import type { RoutineStepDescriptor } from "@lib/types";

/**
 * Metric keys whose display name is not their own words in sentence case;
 * every other `STEP_METRIC_SPECS` key reads as itself (`bestChain` →
 * "Best chain").
 */
const STEP_METRIC_LABELS: Readonly<Record<string, string>> = {
  finishRounds: "Rounds to finish",
  finishDarts: "Darts to finish",
  twoOfThree: "2 of 3",
};

/** A camelCase metric key as sentence-case words. */
function sentenceCaseKey(key: string): string {
  const words = key.replace(/([A-Z])/g, " $1").toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** A metric key as the step cards name it. */
export function metricLabel(key: string): string {
  return STEP_METRIC_LABELS[key] ?? sentenceCaseKey(key);
}

/** `Step n · <adapter headerLabel>` naming a step in the stats selector; the raw exercise type when no adapter matches. */
export function stepLabel(step: RoutineStepDescriptor): string {
  return `Step ${step.sequenceNumber} · ${stepHeaderLabel(step) ?? step.exerciseTypeKey}`;
}

/** A step row's detail: its session count, configured minutes when the snapshot sets a duration, and last run date — what tells two versions sharing one `stepLabel` apart. */
export function stepDetail(step: RoutineStepDescriptor): string {
  const parts = [
    `${step.sessionCount} ${step.sessionCount === 1 ? "session" : "sessions"}`,
  ];
  if (step.durationSeconds !== null) {
    parts.push(`${minutes(step.durationSeconds)} min`);
  }
  parts.push(`last run ${new Date(step.lastSeenAt).toLocaleDateString()}`);
  return parts.join(" · ");
}
