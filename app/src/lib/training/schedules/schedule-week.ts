import { weekdayNames } from "./today";
import type { RoutineSummaryData } from "@client/api/types";
import type { ScheduleWeekContext } from "./types";

const WEEKDAY_LABELS = weekdayNames();

/**
 * The week of a schedule being edited: picking a day and the routine for it.
 * Shared by the schedule editor and the "My schedule" modal; each method
 * reads its instance through `this`.
 */
export const scheduleWeekMethods = {
  dayLabel(index: number): string {
    return WEEKDAY_LABELS[index] ?? "";
  },

  selectedDayLabel(this: ScheduleWeekContext): string {
    return this.dayLabel(this.selectedIndex);
  },

  selectDay(this: ScheduleWeekContext, index: number) {
    this.selectedIndex = index;
  },

  hasRoutine(this: ScheduleWeekContext, index: number): boolean {
    return Boolean(this.rows[index]?.routineTemplateId);
  },

  routineOn(
    this: ScheduleWeekContext,
    index: number,
  ): RoutineSummaryData | null {
    const id = this.rows[index]?.routineTemplateId;
    return this.routines.find((routine) => routine.routineId === id) ?? null;
  },

  dayMinutes(this: ScheduleWeekContext, index: number): string {
    const routine = this.routineOn(index);
    return routine ? `${routine.totalMinutes} min` : "";
  },

  isRoutineSelected(
    this: ScheduleWeekContext,
    routine: RoutineSummaryData,
  ): boolean {
    return (
      this.rows[this.selectedIndex]?.routineTemplateId === routine.routineId
    );
  },

  toggleRoutine(this: ScheduleWeekContext, routine: RoutineSummaryData) {
    const row = this.rows[this.selectedIndex];
    if (!row) return;
    row.routineTemplateId = this.isRoutineSelected(routine)
      ? null
      : routine.routineId;
  },

  restDay(this: ScheduleWeekContext) {
    const row = this.rows[this.selectedIndex];
    if (row) row.routineTemplateId = null;
  },

  showPicked(this: ScheduleWeekContext, list: HTMLElement, _day: number) {
    requestAnimationFrame(() => {
      const row = list.querySelector<HTMLElement>('[aria-pressed="true"]');
      if (!row) return;
      const above =
        row.getBoundingClientRect().top - list.getBoundingClientRect().top;
      list.scrollTop += above - (list.clientHeight - row.clientHeight) / 2;
    });
  },
};
