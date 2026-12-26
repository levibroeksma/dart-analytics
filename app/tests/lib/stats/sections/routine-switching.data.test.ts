import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@client/api/statistics", () => ({ fetchSwitchingProgress: vi.fn() }));

import { fetchSwitchingProgress } from "@client/api/statistics";
import { routineSwitchingSection } from "@lib/stats/sections/routine-switching.data";
import { SWITCHING } from "../skills/switching-fixture";

async function loaded() {
  vi.mocked(fetchSwitchingProgress).mockResolvedValue(SWITCHING);
  const section = routineSwitchingSection();
  await section.load();
  return section;
}

describe("routineSwitchingSection", () => {
  beforeEach(() => vi.resetAllMocks());

  it("opens on the segment", async () => {
    const section = await loaded();
    expect(section.hero.total).toBe("959 darts");
    expect(section.rule).toBe("The right number counts, in any ring");
    expect(section.trebles!.count).toBe("19");
    expect(section.visit[0]!.best).toBe(true);
    expect(section.visitNote).toContain("dart 2 at the 19");
    expect(section.driftTitle).toBe("Drift per number");
    expect(section.drift.first).toHaveLength(3);
    expect(section.drift.rest).toEqual([]);
    expect(section.fullVisits!.rate).toBe("14.6%");
    expect(section.randomTargets).toEqual([]);
  });

  it("switches every card to the picked aim", async () => {
    const section = await loaded();
    section.aim = "double";
    expect(section.hero.total).toBe("236 darts");
    expect(section.rule).toBe("Only the exact double counts");
    expect(section.trebles).toBeNull();
    expect(section.driftTitle).toBe("Drift per double");
    expect(section.drift.rest.map(({ name }) => name)).toEqual(["D9"]);
    section.aim = "treble";
    expect(section.hasDarts).toBe(false);
    expect(section.fullVisits).toBeNull();
  });

  it("holds placeholder text of the loaded size while loading", () => {
    const section = routineSwitchingSection();
    expect(section.loading).toBe(true);
    expect(section.hero.comparison).not.toBeNull();
    expect(section.visitNote).not.toBeNull();
    expect(section.drift.first).toHaveLength(3);
    expect(section.fullVisits).not.toBeNull();
  });
});
