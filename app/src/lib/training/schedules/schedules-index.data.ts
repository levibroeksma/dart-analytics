import {
  getSchedule,
  listSchedules,
  activateSchedule,
  deactivateSchedule,
} from "@client/api/schedules";
import { isPhoneWide, onPhoneTurn } from "@lib/ui/phone-wide";
import { scheduleEditPath } from "./schedule-route";
import { scheduleWeekMethods } from "./schedule-week";
import type { ScheduleData, ScheduleSummaryData } from "@client/api/types";
import type { ScheduleDayEntry, SchedulesIndexContext } from "./types";

/** `schedulesIndex`'s methods; each reads its instance through `this`. */
const schedulesIndexMethods = {
  navigate(path: string) {
    globalThis.location.href = path;
  },

  async select(this: SchedulesIndexContext, schedule: ScheduleSummaryData) {
    this.selectedId = schedule.scheduleId;
    await this.loadWeek();
  },

  async loadWeek(this: SchedulesIndexContext) {
    const id = this.selectedId;
    if (!id || this.weeks[id] || !isPhoneWide()) return;
    try {
      this.weeks[id] = await getSchedule(id);
    } catch {
      this.error = "Could not load this schedule.";
    }
  },

  selected(this: SchedulesIndexContext): ScheduleSummaryData | null {
    return this.schedules.find((s) => s.scheduleId === this.selectedId) ?? null;
  },

  entryOn(this: SchedulesIndexContext, index: number): ScheduleDayEntry | null {
    const week = this.weeks[this.selectedId ?? ""];
    return week?.days.find((day) => day.dayOfWeek === index + 1) ?? null;
  },

  weekLoaded(this: SchedulesIndexContext): boolean {
    return Boolean(this.weeks[this.selectedId ?? ""]);
  },

  dayLabel: scheduleWeekMethods.dayLabel,

  async refresh(this: SchedulesIndexContext) {
    this.loading = true;
    this.error = "";
    try {
      this.schedules = (await listSchedules()).items;
      const picked =
        this.selected() ??
        this.schedules.find((s) => s.isActive) ??
        this.schedules[0];
      this.selectedId = picked?.scheduleId ?? null;
      void this.loadWeek();
    } catch {
      this.error =
        "Could not load your schedules. Check your connection and reload.";
    } finally {
      this.loading = false;
    }
  },

  editHref(schedule: ScheduleSummaryData): string {
    return scheduleEditPath(schedule.scheduleId);
  },

  async activate(this: SchedulesIndexContext, schedule: ScheduleSummaryData) {
    if (this.busyId) return;
    this.busyId = schedule.scheduleId;
    this.error = "";
    try {
      await activateSchedule(schedule.scheduleId);
      await this.refresh();
    } catch {
      this.error = "Could not activate this schedule.";
    } finally {
      this.busyId = null;
    }
  },

  async deactivate(this: SchedulesIndexContext, schedule: ScheduleSummaryData) {
    if (this.busyId) return;
    this.busyId = schedule.scheduleId;
    this.error = "";
    try {
      await deactivateSchedule(schedule.scheduleId);
      await this.refresh();
    } catch {
      this.error = "Could not deactivate this schedule.";
    } finally {
      this.busyId = null;
    }
  },
};

/**
 * `/training/schedules`: the player's own schedules, with activate/deactivate.
 * On a phone on its side the picked schedule's week shows beside the list.
 */
export function schedulesIndex() {
  let stop = () => {};
  return {
    loading: true,
    error: "",
    schedules: [] as ScheduleSummaryData[],
    busyId: null as string | null,
    selectedId: null as string | null,
    weeks: {} as Record<string, ScheduleData>,
    ...schedulesIndexMethods,

    async init(this: SchedulesIndexContext) {
      stop = onPhoneTurn(() => void this.loadWeek());
      await this.refresh();
    },

    destroy() {
      stop();
    },
  };
}
