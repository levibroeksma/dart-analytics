import {
  fetchRoutineHeader,
  fetchTrainedRoutines,
} from "@client/api/statistics";
import { noteDataVersion } from "@client/stats-cache/cache";
import { routinesLocationFromLocation } from "@lib/stats/replay-route";
import { routineReadouts } from "@lib/stats/routine-readouts";
import {
  CACHE_PLAYER_ID,
  readRoutineSections,
  readStepSections,
  readStepSessionPage,
} from "@lib/stats/routine-reads";
import { metricLabel, stepDetail, stepLabel } from "@lib/stats/step-labels";
import { openingStep } from "@lib/stats/step-scope";
import { routineScopeKey } from "@modules/stats/routine-scope.module";
import type {
  RoutineHeaderSchemaData,
  TrainedRoutineListResponseData,
} from "@client/api/types";
import type {
  RoutineReadouts,
  RoutineSectionId,
  RoutineSeriesView,
  RoutinesLocation,
  RoutineStatsRange,
  RoutineStepSession,
} from "@lib/types";

/** A statistics page's opening range: the last twelve months to a minute from now, bucketed by month in the browser's own time zone. */
export function defaultRange() {
  const now = new Date();
  const from = new Date(now);
  from.setUTCMonth(from.getUTCMonth() - 12);
  const to = new Date(now.getTime() + 60_000);
  return {
    from: from.toISOString(),
    to: to.toISOString(),
    bucket: "month" as const,
    tz: Intl.DateTimeFormat().resolvedOptions().timeZone,
  };
}

type TrainedRoutine = TrainedRoutineListResponseData["items"][number];

/** The one error line every routine-store failure shows: a raw `StatisticsApiError` message is written for developers, not players. */
const LOAD_ERROR =
  "Could not load your routine statistics. Check your connection and try again.";

/**
 * The `/statistics` Routines tab's state (`10-Statistics/00-Overview.md`
 * §8): the trained-routine picker, the routine's run cards, its step list
 * and the selected step's cards and session list, all read through the
 * IndexedDB cache under the routine's and step's own scope keys (D372
 * decision 12). Registered through `Alpine.store("routineStats",
 * routineStatsStore())` on every page, so nothing loads at registration:
 * the Routines tab starts loading through `activate()` the first time it
 * is shown (`x-init` is forbidden repo-wide).
 */
export function routineStatsStore() {
  const state = {
    routines: [] as TrainedRoutine[],
    routineKey: null as string | null,
    header: null as RoutineHeaderSchemaData | null,
    stepKey: null as string | null,
    showEarlierSteps: false,
    range: defaultRange() as RoutineStatsRange,
    routineSections: {} as Partial<Record<RoutineSectionId, RoutineSeriesView>>,
    stepSections: {} as Record<string, RoutineSeriesView>,
    stepSessions: [] as RoutineStepSession[],
    nextCursor: null as string | null,
    loading: false,
    error: null as string | null,
    activated: false,
    initialTab: "games" as "games" | "routines",
    restore: null as RoutinesLocation | null,

    /** Alpine calls this at registration, on every page — so it fetches nothing; it only reads a `?tab=routines&routine=&step=` location into `initialTab`/`restore`, which `activate()` applies. */
    init(): void {
      this.restore = routinesLocationFromLocation();
      this.initialTab = this.restore === null ? "games" : "routines";
    },

    /**
     * Loads the trained-routine list and selects the first routine, once:
     * the Routines tab calls this each time it is shown (`index.astro`'s
     * `x-effect` on the tab), and every call after the first is a no-op.
     */
    async activate() {
      if (this.activated) return;
      this.activated = true;
      this.loading = true;
      this.error = null;
      try {
        this.routines = (await fetchTrainedRoutines()).items;
      } catch {
        this.error = LOAD_ERROR;
        return;
      } finally {
        this.loading = false;
      }
      const restored = this.routines.find(
        (r) => r.routineKey === this.restore?.routineKey,
      );
      const chosen = restored ?? this.routines[0];
      if (chosen === undefined) return;
      await this.selectRoutine(
        chosen.routineKey,
        restored === undefined ? undefined : this.restore?.stepKey,
      );
    },

    /** Whether a load begun for `routineKey` (and `stepKey`, for a step load) still matches the selection. A `stepKey` is only unique within its own routine, so a step load checks both. */
    isSelected(routineKey: string, stepKey?: string): boolean {
      return (
        this.routineKey === routineKey &&
        (stepKey === undefined || this.stepKey === stepKey)
      );
    },

    /**
     * Loads `routineKey`'s header, records its fresh `dataVersion` before
     * any section read (`noteDataVersion`, so a step cached under the same
     * routine goes stale with it), reads both run-level sections, then
     * selects `stepKey` when the routine has it, else the first current step.
     */
    async selectRoutine(routineKey: string, stepKey?: string | null) {
      this.routineKey = routineKey;
      this.header = null;
      this.routineSections = {};
      this.resetStep();
      this.loading = true;
      this.error = null;
      try {
        const header = await fetchRoutineHeader(routineKey);
        await noteDataVersion(
          CACHE_PLAYER_ID,
          routineScopeKey(routineKey),
          header.dataVersion,
        );
        const sections = await readRoutineSections(routineKey, this.range);
        if (!this.isSelected(routineKey)) return;
        this.header = header;
        this.routineSections = sections;
        const first = openingStep(header.steps, stepKey);
        if (first !== undefined) await this.selectStep(first.stepKey);
      } catch {
        if (this.isSelected(routineKey)) this.error = LOAD_ERROR;
      } finally {
        if (this.isSelected(routineKey)) this.loading = false;
      }
    },

    resetStep() {
      this.stepKey = null;
      this.stepSections = {};
      this.stepSessions = [];
      this.nextCursor = null;
    },

    /** Loads `stepKey`'s cards (`sectionsForStep`) and its first session page. */
    async selectStep(stepKey: string) {
      const routineKey = this.routineKey;
      const step = this.header?.steps.find((s) => s.stepKey === stepKey);
      if (routineKey === null || step === undefined) return;
      this.resetStep();
      this.stepKey = stepKey;
      this.loading = true;
      this.error = null;
      try {
        const [sections, page] = await Promise.all([
          readStepSections(routineKey, step, this.range),
          readStepSessionPage(routineKey, stepKey, this.range),
        ]);
        if (!this.isSelected(routineKey, stepKey)) return;
        this.stepSections = sections;
        this.stepSessions = page.items;
        this.nextCursor = page.nextCursor;
      } catch {
        if (this.isSelected(routineKey, stepKey)) this.error = LOAD_ERROR;
      } finally {
        if (this.isSelected(routineKey, stepKey)) this.loading = false;
      }
    },

    async loadMoreStepSessions() {
      const { routineKey, stepKey, nextCursor } = this;
      if (routineKey === null || stepKey === null || nextCursor === null) {
        return;
      }
      try {
        const page = await readStepSessionPage(
          routineKey,
          stepKey,
          this.range,
          nextCursor,
        );
        if (!this.isSelected(routineKey, stepKey)) return;
        this.stepSessions = [...this.stepSessions, ...page.items];
        this.nextCursor = page.nextCursor;
      } catch {
        if (this.isSelected(routineKey, stepKey)) this.error = LOAD_ERROR;
      }
    },

    stepLabel,
    stepDetail,
    metricLabel,
  };
  return Object.defineProperties(
    state,
    Object.getOwnPropertyDescriptors(routineReadouts),
  ) as typeof state & RoutineReadouts;
}
