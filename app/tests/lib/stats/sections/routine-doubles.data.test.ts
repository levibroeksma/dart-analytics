import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@client/api/statistics", () => ({ fetchDoublesProgress: vi.fn() }));

import { fetchDoublesProgress } from "@client/api/statistics";
import { routineDoublesSection } from "@lib/stats/sections/routine-doubles.data";
import {
  NO_ROUTINE_DOUBLES,
  ROUTINE_DOUBLES,
} from "../doubles/routine-doubles-fixture";

describe("routineDoublesSection", () => {
  beforeEach(() => vi.resetAllMocks());

  it("reads once on init and fills every card", async () => {
    vi.mocked(fetchDoublesProgress).mockResolvedValue(ROUTINE_DOUBLES);
    const section = routineDoublesSection();
    expect(section.loading).toBe(true);
    section.init();
    await vi.waitFor(() => expect(section.loading).toBe(false));
    expect(fetchDoublesProgress).toHaveBeenCalledTimes(1);
    expect(section.hero.total).toBe("747 darts");
    expect(section.hero.rate).toBe("9.0%");
    expect(section.best.most.name).toBe("D8");
    expect(section.preferred.rows).toHaveLength(3);
    expect(section.drift.text).toBe("4 mm low");
    expect(section.misses).toHaveLength(3);
    expect(section.visit[1]!.best).toBe(true);
    expect(section.hasDarts).toBe(true);
  });

  it("holds placeholder text of the loaded size while loading", () => {
    const section = routineDoublesSection();
    expect(section.hero.comparison).not.toBeNull();
    expect(section.preferred.rows).toHaveLength(3);
    expect(section.hasDarts).toBe(true);
  });

  it("hides the dart cards for a player without routine darts", async () => {
    vi.mocked(fetchDoublesProgress).mockResolvedValue(NO_ROUTINE_DOUBLES);
    const section = routineDoublesSection();
    await section.load();
    expect(section.hasDarts).toBe(false);
    expect(section.hero.total).toBe("0 darts");
  });

  it("shows a failed read and recovers on a retry", async () => {
    vi.mocked(fetchDoublesProgress)
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce(ROUTINE_DOUBLES);
    const section = routineDoublesSection();
    await section.load();
    expect(section.loading).toBe(false);
    expect(section.error).toBe("offline");
    await section.load();
    expect(section.error).toBeNull();
    expect(section.hero.rate).toBe("9.0%");
  });

  it("re-sorts the open list", async () => {
    vi.mocked(fetchDoublesProgress).mockResolvedValue(ROUTINE_DOUBLES);
    const section = routineDoublesSection();
    await section.load();
    expect(section.open).toBe(false);
    expect(section.list[0]!.name).toBe("D1");
    section.sort = "hits";
    expect(section.list[0]!.name).toBe("D8");
  });
});
