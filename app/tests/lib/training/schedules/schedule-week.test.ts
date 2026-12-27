// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { scheduleWeekMethods } from "@lib/training/schedules/schedule-week";
import type { ScheduleWeekContext } from "@lib/types";

const ROUTINE = (routineId: string, totalMinutes: number) => ({
  routineId,
  routineName: routineId,
  description: null,
  isSystemTemplate: true,
  stepCount: 1,
  stepLabels: [],
  totalMinutes,
});

function week(): ScheduleWeekContext {
  return {
    rows: [
      { dayOfWeek: 1, routineTemplateId: "a" },
      { dayOfWeek: 2, routineTemplateId: null },
    ],
    routines: [ROUTINE("a", 30), ROUTINE("b", 45)],
    selectedIndex: 0,
    ...scheduleWeekMethods,
  };
}

const boxAt = (top: number) => () => ({ top }) as DOMRect;

afterEach(() => vi.unstubAllGlobals());

describe("scheduleWeekMethods", () => {
  it("scrolls the list until the day's routine is in its middle", () => {
    vi.stubGlobal("requestAnimationFrame", (run: () => void) => run());
    const list = document.createElement("ul");
    week().showPicked(list, 0);
    expect(list.scrollTop).toBe(0);
    list.innerHTML = '<button aria-pressed="true"></button>';
    const row = list.querySelector("button")!;
    Object.defineProperty(list, "clientHeight", { value: 200 });
    Object.defineProperty(row, "clientHeight", { value: 40 });
    list.getBoundingClientRect = boxAt(50);
    row.getBoundingClientRect = boxAt(330);
    week().showPicked(list, 0);
    expect(list.scrollTop).toBe(200);
  });

  it("names a day's routine and its minutes", () => {
    const data = week();
    expect(data.routineOn(0)?.routineName).toBe("a");
    expect(data.dayMinutes(0)).toBe("30 min");
    expect(data.routineOn(1)).toBeNull();
    expect(data.dayMinutes(1)).toBe("");
  });

  it("puts a routine on the picked day only", () => {
    const data = week();
    data.selectDay(1);
    expect(data.selectedDayLabel()).toBe("Tuesday");
    data.toggleRoutine(data.routines[1]);
    expect(data.rows.map((row) => row.routineTemplateId)).toEqual(["a", "b"]);
    expect(data.isRoutineSelected(data.routines[1])).toBe(true);
  });

  it("makes the picked day a rest day", () => {
    const data = week();
    data.restDay();
    expect(data.hasRoutine(0)).toBe(false);
    data.selectDay(9);
    data.restDay();
    data.toggleRoutine(data.routines[0]);
    expect(data.rows.map((row) => row.routineTemplateId)).toEqual([null, null]);
  });
});
