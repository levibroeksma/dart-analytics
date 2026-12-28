import {
  mergeStepResult,
  STEP_METRIC_SPECS,
} from "@modules/stats/step-metrics.module";
import type { SeriesBucket, StepHeadline, StepRate } from "@lib/types";
import type { DartExerciseKind, StepResultMetric } from "@modules/types";

/** `step-result` buckets merged under the kind's own spec, exactly as the cache merges its chunks; every metric zero and both extremes `null` without a bucket. */
export function stepResultTotals(
  kind: DartExerciseKind,
  buckets: SeriesBucket<StepResultMetric>[],
): StepResultMetric {
  const spec = STEP_METRIC_SPECS[kind];
  const empty: StepResultMetric = {
    metrics: Object.fromEntries(
      Object.entries(spec.metrics)
        .filter(([, kind]) => kind !== "min")
        .map(([key]) => [key, 0]),
    ),
    headlineMin: null,
    headlineMax: null,
    sessions: 0,
    skippedSessions: 0,
  };
  const results = buckets.map((bucket) => bucket.metrics);
  if (results.length === 0) return empty;
  return results.reduce((a, b) => mergeStepResult(spec, a, b));
}

/** Each of the kind's `STEP_METRIC_SPECS.rates` pairs divided out; `rate` is `null` over a zero denominator. */
export function stepRates(
  kind: DartExerciseKind,
  { metrics }: StepResultMetric,
): StepRate[] {
  return STEP_METRIC_SPECS[kind].rates.map(([numerator, denominator]) => {
    const over = metrics[denominator] ?? 0;
    return {
      numerator,
      denominator,
      rate: over === 0 ? null : (metrics[numerator] ?? 0) / over,
    };
  });
}

/** The kind's headline metric: its merged total and the best single session, read off the extreme `direction` names. */
export function stepHeadline(
  kind: DartExerciseKind,
  totals: StepResultMetric,
): StepHeadline {
  const spec = STEP_METRIC_SPECS[kind];
  return {
    key: spec.headline,
    total: totals.metrics[spec.headline] ?? null,
    personalBest:
      spec.direction === "higher" ? totals.headlineMax : totals.headlineMin,
  };
}
