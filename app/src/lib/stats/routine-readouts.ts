import {
  abandonPoints,
  bucketsOf,
  routineCompletionTotals,
  routineVolumeTotals,
  stepVolumeTotals,
} from "@lib/stats/routine-totals";
import {
  stepHeadline,
  stepRates,
  stepResultTotals,
} from "@lib/stats/step-result-totals";
import { stepExerciseKind, stepKindOf } from "@lib/stats/step-scope";
import type { RoutineHeaderSchemaData } from "@client/api/types";
import type {
  RoutineReadouts,
  RoutineSeriesView,
  RoutineStatsState,
  RoutineStepDescriptor,
  SeriesBucket,
  StepHeadline,
  StepRate,
} from "@lib/types";
import type {
  DartExerciseKind,
  RoutineCompletionMetrics,
  StepResultMetric,
} from "@modules/types";

/** The routine's current steps, or its earlier versions, in header order. */
function stepsWhere(
  header: RoutineHeaderSchemaData | null,
  current: boolean,
): RoutineStepDescriptor[] {
  if (header === null) return [];
  return header.steps.filter((step) => step.current === current);
}

/** A loaded section's buckets through `fold`; `null` while it is not loaded. */
function totalsOf<M, T>(
  view: RoutineSeriesView | undefined,
  fold: (buckets: SeriesBucket<M>[]) => T,
): T | null {
  return view ? fold(bucketsOf<M>(view)) : null;
}

/** What the Routines tab shows, read off the loaded routine and step. */
export const routineReadouts: RoutineReadouts &
  ThisType<RoutineStatsState & RoutineReadouts> = {
  /** Steps the latest run's snapshot holds (the descriptor's server-computed `current`), in header order. */
  get currentSteps(): RoutineStepDescriptor[] {
    return stepsWhere(this.header, true);
  },

  /** Every earlier version of a step, in header order. */
  get earlierSteps(): RoutineStepDescriptor[] {
    return stepsWhere(this.header, false);
  },

  /** `earlierSteps` once the collapsed "Earlier versions" group is open, otherwise none. */
  get shownEarlierSteps(): RoutineStepDescriptor[] {
    return this.showEarlierSteps ? this.earlierSteps : [];
  },

  get selectedStep(): RoutineStepDescriptor | null {
    return (
      this.header?.steps.find((step) => step.stepKey === this.stepKey) ?? null
    );
  },

  /** Which cards the selected step shows: its game's own sections, a dart exercise's step result and volume, or volume alone. */
  get stepKind(): "game" | "exercise" | "dartless" | null {
    return this.selectedStep && stepKindOf(this.selectedStep);
  },

  get routineVolumeTotals() {
    return totalsOf(
      this.routineSections["routine-volume"],
      routineVolumeTotals,
    );
  },

  get routineCompletionTotals() {
    return totalsOf(
      this.routineSections["routine-completion"],
      routineCompletionTotals,
    );
  },

  get abandonPoints(): { steps: number; runs: number }[] {
    return abandonPoints(
      bucketsOf<RoutineCompletionMetrics>(
        this.routineSections["routine-completion"],
      ),
    );
  },

  get stepVolumeTotals() {
    return totalsOf(this.stepSections["step-volume"], stepVolumeTotals);
  },

  /** The selected step's dart exercise kind, `null` for a GAME or dartless step. */
  get selectedExerciseKind(): DartExerciseKind | null {
    const step = this.selectedStep;
    return step === null ? null : stepExerciseKind(step);
  },

  get stepResultTotals(): StepResultMetric | null {
    const kind = this.selectedExerciseKind;
    const view = this.stepSections["step-result"];
    if (kind === null || !view) return null;
    return stepResultTotals(kind, bucketsOf<StepResultMetric>(view));
  },

  get stepRates(): StepRate[] {
    const totals = this.stepResultTotals;
    const kind = this.selectedExerciseKind;
    return totals && kind ? stepRates(kind, totals) : [];
  },

  get stepHeadline(): StepHeadline | null {
    const totals = this.stepResultTotals;
    const kind = this.selectedExerciseKind;
    return totals && kind ? stepHeadline(kind, totals) : null;
  },
};
