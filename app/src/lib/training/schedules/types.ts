import type {
  ScheduleData,
  ScheduleSummaryData,
  RoutineSummaryData,
  TrainingCompletionListData,
} from "@client/api/types";

/** One entry of `ScheduleData["days"]` — a weekday's mapped routine. */
export type ScheduleDayEntry = ScheduleData["days"][number];

/** One weekday's state in the training page's schedule strip. */
export type DayStatus = "done" | "missed" | "today" | "scheduled" | "rest";

/** The schedule card's summary totals for the current week. */
export type WeekCounts = { done: number; missed: number; toGo: number };

export type SchedulesIndexContext = {
  loading: boolean;
  error: string;
  schedules: ScheduleSummaryData[];
  busyId: string | null;
  selectedId: string | null;
  weeks: Record<string, ScheduleData>;
  navigate(path: string): void;
  init(this: SchedulesIndexContext): Promise<void>;
  refresh(this: SchedulesIndexContext): Promise<void>;
  destroy(): void;
  /** Picks a schedule in the list and loads its week. */
  select(
    this: SchedulesIndexContext,
    schedule: ScheduleSummaryData,
  ): Promise<void>;
  /** Loads the picked schedule's week once; on a phone on its side only, where it shows. */
  loadWeek(this: SchedulesIndexContext): Promise<void>;
  /** The schedule picked in the list, or `null` without any. */
  selected(this: SchedulesIndexContext): ScheduleSummaryData | null;
  /** The picked schedule's entry on a day, or `null` on a rest day or while it loads. */
  entryOn(this: SchedulesIndexContext, index: number): ScheduleDayEntry | null;
  weekLoaded(this: SchedulesIndexContext): boolean;
  dayLabel(index: number): string;
  editHref(schedule: ScheduleSummaryData): string;
  activate(
    this: SchedulesIndexContext,
    schedule: ScheduleSummaryData,
  ): Promise<void>;
  deactivate(
    this: SchedulesIndexContext,
    schedule: ScheduleSummaryData,
  ): Promise<void>;
};

/** One editor row: an ISO weekday (1 Monday..7 Sunday) and its routine, or `null` for rest. */
export type ScheduleEditorRow = {
  dayOfWeek: number;
  routineTemplateId: string | null;
};

/** A picker option for an editor row; `value` is `null` for Rest. */
export type ScheduleRoutineOption = {
  value: string | null;
  label: string;
};

/** What `scheduleWeekMethods` reads and offers: the week, its picked day and the catalog. */
export type ScheduleWeekContext = {
  rows: ScheduleEditorRow[];
  routines: RoutineSummaryData[];
  selectedIndex: number;
  dayLabel(index: number): string;
  selectedDayLabel(this: ScheduleWeekContext): string;
  selectDay(this: ScheduleWeekContext, index: number): void;
  hasRoutine(this: ScheduleWeekContext, index: number): boolean;
  /** The routine on a day, or `null` on a rest day or while the catalog loads. */
  routineOn(
    this: ScheduleWeekContext,
    index: number,
  ): RoutineSummaryData | null;
  /** "40 min" for a day with a routine, else an empty string. */
  dayMinutes(this: ScheduleWeekContext, index: number): string;
  isRoutineSelected(
    this: ScheduleWeekContext,
    routine: RoutineSummaryData,
  ): boolean;
  /** Puts the routine on the picked day; the day's own routine makes it a rest day. */
  toggleRoutine(this: ScheduleWeekContext, routine: RoutineSummaryData): void;
  /** Makes the picked day a rest day. */
  restDay(this: ScheduleWeekContext): void;
  /**
   * Scrolls the routine list so the picked day's routine is in its middle.
   * `day` is unused; naming it in an `x-effect` runs it when the day changes.
   */
  showPicked(this: ScheduleWeekContext, list: HTMLElement, day: number): void;
};

export type ScheduleEditorContext = ScheduleWeekContext & {
  mode: "create" | "edit";
  scheduleId: string | null;
  loading: boolean;
  saving: boolean;
  error: string;
  serverIssues: string[];
  name: string;
  maxNameLength: number;
  navigate(path: string): void;
  init(this: ScheduleEditorContext): Promise<void>;
  loadExisting(this: ScheduleEditorContext): Promise<void>;
  routineLabel(routine: RoutineSummaryData): string;
  routineOptions(this: ScheduleEditorContext): ScheduleRoutineOption[];
  nameValid(this: ScheduleEditorContext): boolean;
  canSave(this: ScheduleEditorContext): boolean;
  payload(this: ScheduleEditorContext): {
    name: string;
    days: { dayOfWeek: number; routineTemplateId: string }[];
  };
  save(this: ScheduleEditorContext): Promise<void>;
  cancel(this: ScheduleEditorContext): void;
};

export type MyScheduleFormContext = ScheduleWeekContext & {
  loading: boolean;
  saving: boolean;
  error: string;
  serverIssues: string[];
  scheduleId: string | null;
  name: string;
  init(this: MyScheduleFormContext): Promise<void>;
  applySchedule(
    this: MyScheduleFormContext,
    schedule: ScheduleData | null,
  ): void;
  resetForm(this: MyScheduleFormContext): Promise<void>;
  dayInitial(index: number): string;
  canSave(this: MyScheduleFormContext): boolean;
  payload(this: MyScheduleFormContext): {
    name: string;
    days: { dayOfWeek: number; routineTemplateId: string }[];
  };
  save(this: MyScheduleFormContext): Promise<boolean>;
};

export type TrainingWeekContext = {
  loading: boolean;
  schedule: ScheduleData | null;
  completions: TrainingCompletionListData["items"];
  today: number;
  init(this: TrainingWeekContext): Promise<void>;
  /** Adopts the schedule the edit modal just saved (its `schedule-saved` event). */
  applySaved(this: TrainingWeekContext, schedule: ScheduleData): void;
  status(this: TrainingWeekContext, index: number): DayStatus;
  /** The strip circle's size, fill, border and text classes for the day's status. */
  dayClass(this: TrainingWeekContext, index: number): string;
  counts(this: TrainingWeekContext): WeekCounts;
  hasSchedule(this: TrainingWeekContext): boolean;
  navigate(path: string): void;
  /** The schedule's entry for today, or `null` on a rest day or without a schedule. */
  todayEntry(this: TrainingWeekContext): ScheduleDayEntry | null;
  /** Whether today has a routine that is not yet done — drives the home play button. */
  canStart(this: TrainingWeekContext): boolean;
  /** Opens today's routine; a no-op on a rest day. */
  start(this: TrainingWeekContext): void;
  letter(index: number): string;
  dayLabel(this: TrainingWeekContext, index: number): string;
};
