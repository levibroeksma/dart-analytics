import {
  createRoutine,
  getRoutine,
  listExerciseTemplates,
  updateRoutine,
} from "@client/api/routines";
import { fetchCatalogTags } from "@client/api/catalog";
import { SessionApiError } from "@client/api/sessions";
import {
  MAX_ROUTINE_MINUTES,
  MIN_USER_ROUTINE_MINUTES,
  validateRoutineDuration,
} from "@modules/training/routines/routine-duration.module";
import {
  MAX_ROUTINE_STEP_MINUTES,
  MAX_ROUTINE_STEPS,
  MAX_ROUTINE_NAME_LENGTH,
  MAX_ROUTINE_DESCRIPTION_LENGTH,
} from "@routes/routines/types";
import { tuodDurationBounds } from "@lib/game/tuod-duration";
import { toggled } from "@lib/catalog/filter";
import { groupCatalog } from "./catalog-groups";
import {
  activeExerciseFilterCount,
  copyExerciseFilter,
  emptyExerciseFilter,
  exerciseFilterChips,
  filterCatalogGroups,
  withoutExerciseChip,
} from "./exercise-filter";
import { routineDetailPath, routineIdFromLocation } from "./routine-route";
import type { ExerciseTemplateCatalogEntryData } from "@client/api/types";
import type {
  CatalogTagsResponse,
  DifficultyLevel,
  ExerciseOrder,
} from "@lib/types";
import type { BuilderStep, RoutineBuilderContext } from "./types";

/** Mirrors the server's per-routine step cap (`pages/api/routines/types.ts`). */
const MAX_BUILDER_STEPS = MAX_ROUTINE_STEPS;
const DEFAULT_STEP_MINUTES = 5;
const MIN_STEP_MINUTES = 1;
/** Mirrors the server's per-step minute ceiling (`pages/api/routines/types.ts`). */
const MAX_STEP_MINUTES = MAX_ROUTINE_STEP_MINUTES;
/** Mirrors the server's routine-name length cap (`pages/api/routines/types.ts`). */
const MAX_NAME_LENGTH = MAX_ROUTINE_NAME_LENGTH;
/** Mirrors the server's routine-description length cap (`pages/api/routines/types.ts`). */
const MAX_DESCRIPTION_LENGTH = MAX_ROUTINE_DESCRIPTION_LENGTH;

function clampMinutes(value: number): number {
  if (!Number.isFinite(value)) return MIN_STEP_MINUTES;
  return Math.min(
    MAX_STEP_MINUTES,
    Math.max(MIN_STEP_MINUTES, Math.floor(value)),
  );
}

function stepKey(): string {
  return globalThis.crypto.randomUUID();
}

/**
 * Formats a `VALIDATION_FAILED` envelope's `details` into user-facing lines.
 * The duration pre-check reports `{ issues: string[] }`; the GAME-step bound
 * (`routine.service.ts`'s `writeIssues`) reports `{ reason, step, min, max }`
 * instead — this surfaces the latter's `step`/`min`/`max` rather than
 * discarding them behind the bare `reason` string.
 */
function formatServerIssues(
  details: Record<string, unknown> | undefined,
): string[] {
  if (!details) return ["The routine was not accepted."];
  if (Array.isArray(details.issues)) return details.issues.map(String);
  const reason =
    typeof details.reason === "string"
      ? details.reason
      : "The routine was not accepted.";
  const extras: string[] = [];
  if (typeof details.step === "number") extras.push(`step ${details.step}`);
  if (typeof details.min === "number" && typeof details.max === "number") {
    extras.push(`allowed ${details.min}–${details.max} minutes`);
  }
  return [extras.length > 0 ? `${reason} (${extras.join(", ")})` : reason];
}

/** `routineBuilder`'s methods, group 1 of 2; each reads its instance through `this`. */
const routineBuilderMethods1 = {
  groups(this: RoutineBuilderContext) {
    return groupCatalog(this.catalog, this.catalogTags);
  },
};

/** `routineBuilder`'s exercise-filter methods; each reads its instance through `this`. */
const exerciseFilterMethods = {
  shownGroups(this: RoutineBuilderContext) {
    return filterCatalogGroups(this.groups(), this.filter);
  },

  noMatches(this: RoutineBuilderContext) {
    return this.filterCount() > 0 && this.shownGroups().length === 0;
  },

  countLabel(this: RoutineBuilderContext) {
    const total = this.groups().length;
    const noun = total === 1 ? "exercise" : "exercises";
    return this.filterCount() > 0
      ? `${this.shownGroups().length} of ${total} ${noun}`
      : `${total} ${noun}`;
  },

  filterCount(this: RoutineBuilderContext) {
    return activeExerciseFilterCount(this.filter);
  },

  filterChips(this: RoutineBuilderContext) {
    return exerciseFilterChips(this.filter);
  },

  removeChip(this: RoutineBuilderContext, key: string) {
    this.filter = withoutExerciseChip(this.filter, key);
  },

  clearFilter(this: RoutineBuilderContext) {
    this.filter = { ...emptyExerciseFilter(), order: this.filter.order };
  },

  openSheet(this: RoutineBuilderContext) {
    this.draft = copyExerciseFilter(this.filter);
    this.sheetOpen = true;
  },

  closeSheet(this: RoutineBuilderContext) {
    this.sheetOpen = false;
  },

  applySheet(this: RoutineBuilderContext) {
    this.filter = copyExerciseFilter(this.draft);
    this.sheetOpen = false;
  },

  resetDraft(this: RoutineBuilderContext) {
    this.draft = emptyExerciseFilter();
  },

  toggleDraftRole(this: RoutineBuilderContext, role: string) {
    this.draft.roles = toggled(this.draft.roles, role);
  },

  toggleDraftLevel(this: RoutineBuilderContext, level: DifficultyLevel) {
    this.draft.levels = toggled(this.draft.levels, level);
  },

  toggleDraftSkill(this: RoutineBuilderContext, skill: string) {
    this.draft.skills = toggled(this.draft.skills, skill);
  },

  setDraftOrder(this: RoutineBuilderContext, order: ExerciseOrder) {
    this.draft.order = order;
  },

  draftCount(this: RoutineBuilderContext) {
    return filterCatalogGroups(this.groups(), this.draft).length;
  },
};

/** `routineBuilder`'s methods, group 2 of 2; each reads its instance through `this`. */
const routineBuilderMethods2 = {
  navigate(path: string) {
    globalThis.location.href = path;
  },

  async init(this: RoutineBuilderContext) {
    this.loading = true;
    this.error = "";
    try {
      const [catalog, catalogTags] = await Promise.all([
        listExerciseTemplates(),
        fetchCatalogTags().catch(() => null),
      ]);
      this.catalog = catalog;
      this.catalogTags = catalogTags;
    } catch {
      this.error = "Could not load the exercise catalog.";
      this.loading = false;
      return;
    }
    if (this.mode === "edit") {
      try {
        await this.loadExisting();
      } catch {
        this.error = "Could not load this routine.";
      }
    }
    this.loading = false;
  },

  async loadExisting(this: RoutineBuilderContext) {
    const routineId = routineIdFromLocation();
    if (!routineId) {
      this.error = "No routine selected.";
      return;
    }
    const routine = await getRoutine(routineId);
    if (routine.isSystemTemplate) {
      this.error = "A system routine cannot be edited. Build your own instead.";
      return;
    }
    this.routineId = routine.routineId;
    this.name = routine.routineName;
    this.description = routine.description ?? "";
    this.steps = routine.steps.map((step) => ({
      key: stepKey(),
      exerciseTemplateId: step.exerciseTemplateId,
      name: step.exerciseName,
      exerciseTypeKey: step.exerciseTypeKey,
      durationValue: step.durationValue,
    }));
  },

  addStep(
    this: RoutineBuilderContext,
    entry: ExerciseTemplateCatalogEntryData,
  ) {
    if (this.steps.length >= MAX_BUILDER_STEPS) return;
    this.serverIssues = [];
    this.steps = [
      ...this.steps,
      {
        key: stepKey(),
        exerciseTemplateId: entry.exerciseTemplateId,
        name: entry.name,
        exerciseTypeKey: entry.exerciseTypeKey,
        durationValue: DEFAULT_STEP_MINUTES,
      },
    ];
  },

  removeStep(this: RoutineBuilderContext, index: number) {
    this.serverIssues = [];
    this.steps = this.steps.filter((_, i) => i !== index);
  },

  moveStep(this: RoutineBuilderContext, key: string, position: number) {
    const from = this.steps.findIndex((step) => step.key === key);
    if (from === -1) return;
    const to = Math.min(Math.max(position, 0), this.steps.length - 1);
    if (to === from) return;
    this.serverIssues = [];
    const next = [...this.steps];
    next.splice(to, 0, ...next.splice(from, 1));
    this.steps = next;
    this.moveAnnouncement = `${next[to].name}, position ${to + 1} of ${next.length}`;
  },

  nudgeStep(this: RoutineBuilderContext, key: string, delta: number) {
    const from = this.steps.findIndex((step) => step.key === key);
    if (from === -1) return;
    this.moveStep(key, from + delta);
  },

  setMinutes(this: RoutineBuilderContext, index: number, value: number) {
    const step = this.steps[index];
    if (!step) return;
    this.serverIssues = [];
    this.steps = this.steps.map((s, i) =>
      i === index ? { ...s, durationValue: clampMinutes(Number(value)) } : s,
    );
  },

  durationResult(this: RoutineBuilderContext) {
    return validateRoutineDuration(
      this.steps.map((step, index) => ({
        sequenceNumber: index + 1,
        durationTypeKey: "MINUTES" as const,
        durationValue: step.durationValue,
      })),
      { minMinutes: MIN_USER_ROUTINE_MINUTES },
    );
  },

  totalMinutes(this: RoutineBuilderContext): number {
    return this.steps.reduce((sum, step) => sum + step.durationValue, 0);
  },

  stepMinFor(this: RoutineBuilderContext, step: BuilderStep): number {
    return step.exerciseTypeKey === "GAME"
      ? tuodDurationBounds("MINUTES").min
      : this.stepMinMinutes;
  },

  stepMaxFor(this: RoutineBuilderContext, step: BuilderStep): number {
    return step.exerciseTypeKey === "GAME"
      ? tuodDurationBounds("MINUTES").max
      : this.stepMaxMinutes;
  },

  gameStepIssues(this: RoutineBuilderContext): string[] {
    const { min, max } = tuodDurationBounds("MINUTES");
    return this.steps.flatMap((step, index) =>
      step.exerciseTypeKey === "GAME" &&
      (step.durationValue < min || step.durationValue > max)
        ? [
            `step ${index + 1} (${step.name}) must be between ${min} and ${max} minutes`,
          ]
        : [],
    );
  },

  durationIssues(this: RoutineBuilderContext): string[] {
    const result = this.durationResult();
    return [...this.gameStepIssues(), ...(result.ok ? [] : result.issues)];
  },

  nameValid(this: RoutineBuilderContext): boolean {
    const trimmed = this.name.trim();
    return trimmed.length > 0 && trimmed.length <= MAX_NAME_LENGTH;
  },

  canSave(this: RoutineBuilderContext): boolean {
    if (this.saving || this.loading) return false;
    if (this.mode === "edit" && !this.routineId) return false;
    return (
      this.nameValid() &&
      this.durationResult().ok &&
      this.gameStepIssues().length === 0
    );
  },

  saveDisabled(this: RoutineBuilderContext): boolean {
    if (this.saving || this.loading) return true;
    if (this.mode === "edit" && !this.routineId) return true;
    return !this.nameValid();
  },

  payload(this: RoutineBuilderContext) {
    return {
      name: this.name.trim(),
      description: this.description.trim() || null,
      steps: this.steps.map((step) => ({
        exerciseTemplateId: step.exerciseTemplateId,
        durationTypeKey: "MINUTES" as const,
        durationValue: step.durationValue,
      })),
    };
  },

  async save(this: RoutineBuilderContext) {
    this.attemptedSave = true;
    if (!this.canSave()) return;
    this.saving = true;
    this.error = "";
    this.serverIssues = [];
    try {
      const saved =
        this.mode === "edit" && this.routineId
          ? await updateRoutine(this.routineId, this.payload())
          : await createRoutine(this.payload());
      this.navigate(routineDetailPath(saved.routineId));
    } catch (err) {
      if (err instanceof SessionApiError && err.code === "VALIDATION_FAILED") {
        this.serverIssues = formatServerIssues(err.details);
      } else {
        this.error =
          "Could not save the routine. Check your connection and retry.";
      }
    } finally {
      this.saving = false;
    }
  },

  async resetForm(this: RoutineBuilderContext) {
    this.error = "";
    this.serverIssues = [];
    this.attemptedSave = false;
    this.filter = emptyExerciseFilter();
    this.sheetOpen = false;
    if (this.mode === "edit" && this.routineId) {
      try {
        await this.loadExisting();
      } catch {
        this.error = "Could not load this routine.";
      }
      return;
    }
    this.name = "";
    this.description = "";
    this.steps = [];
  },

  cancel(this: RoutineBuilderContext) {
    this.navigate(
      this.routineId ? routineDetailPath(this.routineId) : "/training",
    );
  },
};

/**
 * Builder state for the create modal on `/training` and the `/edit` page.
 * Pre-validates with
 * the same module the service runs; the `0038` trigger is the guarantee behind
 * both. Lives in the page's `x-data`, not a store (`app/src/stores/CLAUDE.md`).
 */
export function routineBuilder(mode: "create" | "edit") {
  return {
    mode,
    routineId: null as string | null,
    loading: true,
    saving: false,
    attemptedSave: false,
    moveAnnouncement: "",
    error: "",
    serverIssues: [] as string[],
    name: "",
    description: "",
    catalog: [] as ExerciseTemplateCatalogEntryData[],
    catalogTags: null as CatalogTagsResponse | null,
    steps: [] as BuilderStep[],
    minMinutes: MIN_USER_ROUTINE_MINUTES,
    maxMinutes: MAX_ROUTINE_MINUTES,
    maxSteps: MAX_BUILDER_STEPS,
    stepMinMinutes: MIN_STEP_MINUTES,
    stepMaxMinutes: MAX_STEP_MINUTES,
    maxNameLength: MAX_NAME_LENGTH,
    maxDescriptionLength: MAX_DESCRIPTION_LENGTH,
    filter: emptyExerciseFilter(),
    draft: emptyExerciseFilter(),
    sheetOpen: false,
    ...routineBuilderMethods1,
    ...exerciseFilterMethods,

    clearServerIssues() {
      this.serverIssues = [];
    },
    ...routineBuilderMethods2,
  };
}
