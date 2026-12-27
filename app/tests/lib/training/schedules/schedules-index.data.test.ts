// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from "vitest";
vi.mock("@client/api/schedules", () => ({
  getSchedule: vi.fn(),
  listSchedules: vi.fn(),
  activateSchedule: vi.fn(),
  deactivateSchedule: vi.fn(),
}));
vi.mock("@lib/ui/phone-wide", () => ({
  isPhoneWide: vi.fn(() => false),
  onPhoneTurn: vi.fn(() => () => {}),
}));
import * as api from "@client/api/schedules";
import { isPhoneWide, onPhoneTurn } from "@lib/ui/phone-wide";
import { schedulesIndex } from "@lib/training/schedules/schedules-index.data";
import type { SchedulesIndexContext } from "@lib/types";
import { shapeOf, sharedStateKeys } from "../../../support/factory-shape";

const A = { scheduleId: "a", name: "A", isActive: true, dayCount: 3 };
const B = { scheduleId: "b", name: "B", isActive: false, dayCount: 2 };

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(isPhoneWide).mockReturnValue(false);
});

describe("schedulesIndex", () => {
  it("loads the list and builds edit hrefs", async () => {
    vi.mocked(api.listSchedules).mockResolvedValue({
      items: [A, B],
      nextCursor: null,
    });
    const data: SchedulesIndexContext = schedulesIndex();
    await data.init();
    expect(data.loading).toBe(false);
    expect(data.schedules).toEqual([A, B]);
    expect(data.editHref(B)).toBe("/training/schedules/edit?schedule=b");
  });

  it("activates a schedule then refreshes the list", async () => {
    vi.mocked(api.listSchedules)
      .mockResolvedValueOnce({ items: [A, B], nextCursor: null })
      .mockResolvedValueOnce({
        items: [
          { ...A, isActive: false },
          { ...B, isActive: true },
        ],
        nextCursor: null,
      });
    vi.mocked(api.activateSchedule).mockResolvedValue({
      scheduleId: "b",
      name: "B",
      isActive: true,
      days: [],
    });
    const data: SchedulesIndexContext = schedulesIndex();
    await data.init();
    await data.activate(B);
    expect(api.activateSchedule).toHaveBeenCalledWith("b");
    expect(data.schedules[1].isActive).toBe(true);
    expect(data.busyId).toBeNull();
  });

  it("deactivates a schedule then refreshes the list", async () => {
    vi.mocked(api.listSchedules).mockResolvedValue({
      items: [A],
      nextCursor: null,
    });
    vi.mocked(api.deactivateSchedule).mockResolvedValue({
      scheduleId: "a",
      name: "A",
      isActive: false,
      days: [],
    });
    const data: SchedulesIndexContext = schedulesIndex();
    await data.init();
    await data.deactivate(A);
    expect(api.deactivateSchedule).toHaveBeenCalledWith("a");
  });

  it("surfaces an activate failure as error text", async () => {
    vi.mocked(api.listSchedules).mockResolvedValue({
      items: [A],
      nextCursor: null,
    });
    vi.mocked(api.activateSchedule).mockRejectedValue(new Error("boom"));
    const data: SchedulesIndexContext = schedulesIndex();
    await data.init();
    await data.activate(A);
    expect(data.error).toContain("Could not activate");
    expect(data.busyId).toBeNull();
  });

  it("surfaces a load failure as error text", async () => {
    vi.mocked(api.listSchedules).mockRejectedValue(new Error("boom"));
    const data: SchedulesIndexContext = schedulesIndex();
    await data.init();
    expect(data.error).toContain("Could not load");
  });
});

describe("schedulesIndex week on a phone on its side", () => {
  const WEEK = (scheduleId: string) => ({
    scheduleId,
    name: scheduleId,
    isActive: false,
    days: [
      {
        dayOfWeek: 2,
        routineId: "r1",
        routineName: "Warm-Up",
        routineMinutes: 30,
      },
    ],
  });

  beforeEach(() => {
    vi.mocked(api.listSchedules).mockResolvedValue({
      items: [B, A],
      nextCursor: null,
    });
    vi.mocked(api.getSchedule).mockImplementation(async (id) => WEEK(id));
  });

  it("asks for no week in portrait", async () => {
    const data: SchedulesIndexContext = schedulesIndex();
    await data.init();
    expect(data.selected()).toEqual(A);
    expect(api.getSchedule).not.toHaveBeenCalled();
  });

  it("starts on the active schedule and shows its week", async () => {
    vi.mocked(isPhoneWide).mockReturnValue(true);
    const data: SchedulesIndexContext = schedulesIndex();
    await data.init();
    await vi.waitFor(() => expect(data.weekLoaded()).toBe(true));
    expect(data.entryOn(1)?.routineName).toBe("Warm-Up");
    expect(data.entryOn(0)).toBeNull();
    expect(data.dayLabel(0)).toBe("Monday");
  });

  it("loads each picked week once, and keeps the pick after a refresh", async () => {
    vi.mocked(isPhoneWide).mockReturnValue(true);
    const data: SchedulesIndexContext = schedulesIndex();
    await data.init();
    await data.select(B);
    await data.select(A);
    await data.select(B);
    expect(vi.mocked(api.getSchedule).mock.calls).toEqual([["a"], ["b"]]);
    await data.refresh();
    expect(data.selected()).toEqual(B);
  });

  it("loads the week when the phone turns, until the page is gone", async () => {
    const stop = vi.fn();
    vi.mocked(onPhoneTurn).mockReturnValueOnce(stop);
    const data: SchedulesIndexContext = schedulesIndex();
    await data.init();
    vi.mocked(isPhoneWide).mockReturnValue(true);
    vi.mocked(onPhoneTurn).mock.calls[0][0](true);
    await vi.waitFor(() => expect(data.weekLoaded()).toBe(true));
    data.destroy();
    expect(stop).toHaveBeenCalled();
  });

  it("says so when a week does not load", async () => {
    vi.mocked(isPhoneWide).mockReturnValue(true);
    vi.mocked(api.getSchedule).mockRejectedValue(new Error("boom"));
    const data: SchedulesIndexContext = schedulesIndex();
    await data.init();
    await vi.waitFor(() =>
      expect(data.error).toBe("Could not load this schedule."),
    );
  });

  it("has nothing picked without a schedule", async () => {
    vi.mocked(api.listSchedules).mockResolvedValue({
      items: [],
      nextCursor: null,
    });
    const data: SchedulesIndexContext = schedulesIndex();
    await data.init();
    expect(data.selected()).toBeNull();
    expect(data.entryOn(0)).toBeNull();
  });
});

describe("schedulesIndex shape", () => {
  it("keeps its keys, in order", () => {
    expect(shapeOf(schedulesIndex())).toMatchSnapshot();
  });

  it("shares no per-instance state between two instances", () => {
    expect(
      sharedStateKeys(schedulesIndex(), schedulesIndex()),
    ).toMatchInlineSnapshot(`[]`);
  });
});
