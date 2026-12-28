import type { RoutineSeriesView, SeriesBucket } from "@lib/types";
import type {
  RoutineCompletionMetrics,
  RoutineVolumeMetrics,
  StepVolumeMetrics,
} from "@modules/types";

export function bucketsOf<M>(
  view: RoutineSeriesView | undefined,
): SeriesBucket<M>[] {
  return (view?.buckets ?? []) as SeriesBucket<M>[];
}

export function minutes(seconds: number): number {
  return Math.round(seconds / 60);
}

/** `routine-volume` buckets summed; seconds arrive whole on the wire and convert to minutes only here. */
export function routineVolumeTotals(
  buckets: SeriesBucket<RoutineVolumeMetrics>[],
) {
  let runs = 0;
  let seconds = 0;
  let darts = 0;
  let shortest: number | null = null;
  let longest: number | null = null;
  for (const { metrics } of buckets) {
    runs += metrics.runs;
    seconds += metrics.durationSeconds;
    darts += metrics.darts;
    shortest = Math.min(shortest ?? Infinity, metrics.minDurationSeconds);
    longest = Math.max(longest ?? -Infinity, metrics.maxDurationSeconds);
  }
  return {
    runs,
    minutes: minutes(seconds),
    shortestMinutes: shortest === null ? null : minutes(shortest),
    longestMinutes: longest === null ? null : minutes(longest),
    darts,
  };
}

/** `routine-completion`'s three run counts, summed across every loaded bucket. */
export function routineCompletionTotals(
  buckets: SeriesBucket<RoutineCompletionMetrics>[],
) {
  return buckets.reduce(
    (totals, { metrics }) => ({
      completed: totals.completed + metrics.completed,
      abandoned: totals.abandoned + metrics.abandoned,
      neverStarted: totals.neverStarted + metrics.neverStarted,
    }),
    { completed: 0, abandoned: 0, neverStarted: 0 },
  );
}

/** The abandon-point distribution: abandoned runs per steps-completed count, summed across buckets, fewest steps first. */
export function abandonPoints(
  buckets: SeriesBucket<RoutineCompletionMetrics>[],
): { steps: number; runs: number }[] {
  const totals = new Map<number, number>();
  for (const { metrics } of buckets) {
    for (const [key, runs] of Object.entries(metrics.stepsCompletedAtAbandon)) {
      const steps = Number(key);
      totals.set(steps, (totals.get(steps) ?? 0) + runs);
    }
  }
  return Array.from(totals.entries())
    .sort(([a], [b]) => a - b)
    .map(([steps, runs]) => ({ steps, runs }));
}

/** `step-volume` buckets summed, seconds converted to minutes for display. */
export function stepVolumeTotals(buckets: SeriesBucket<StepVolumeMetrics>[]) {
  let sessions = 0;
  let seconds = 0;
  let darts = 0;
  for (const { metrics } of buckets) {
    sessions += metrics.sessions;
    seconds += metrics.durationSeconds;
    darts += metrics.darts;
  }
  return { sessions, minutes: minutes(seconds), darts };
}
