import { beforeEach, describe, expect, it, vi } from "vitest";
import { fetchStatisticsOverview } from "@client/api/statistics";
import type { StatisticsOverviewResponseData } from "@routes/types";
import {
  formatStatsLine,
  initials,
  profileSnapshot,
} from "@lib/profile/profile-snapshot.data";

vi.mock("@client/api/statistics", () => ({
  fetchStatisticsOverview: vi.fn(),
}));

const fetchOverview = vi.mocked(fetchStatisticsOverview);

describe("formatStatsLine", () => {
  it("groups thousands and splits minutes into hours", () => {
    expect(formatStatsLine({ games: 412, darts: 18342, minutes: 3680 })).toBe(
      "412 games · 18,342 darts · 61h 20m",
    );
  });

  it("keeps zeroes for a player who has not played yet", () => {
    expect(formatStatsLine({ games: 0, darts: 0, minutes: 0 })).toBe(
      "0 games · 0 darts · 0h 0m",
    );
  });

  it("names a single game and a single dart in the singular", () => {
    expect(formatStatsLine({ games: 1, darts: 1, minutes: 5 })).toBe(
      "1 game · 1 dart · 0h 5m",
    );
  });

  it("shows dashes without totals", () => {
    expect(formatStatsLine(null)).toBe("— games · — darts · —");
  });
});

describe("initials", () => {
  it("takes one letter from a single word", () => {
    expect(initials("levi")).toBe("L");
  });

  it("takes the first letters of the first two words", () => {
    expect(initials("Levi Broeksma")).toBe("LB");
    expect(initials("  ada   b  lovelace ")).toBe("AB");
  });

  it("is empty for blank names", () => {
    expect(initials("")).toBe("");
    expect(initials("   ")).toBe("");
  });
});

describe("profileSnapshot", () => {
  beforeEach(() => {
    fetchOverview.mockReset();
  });

  it("holds the loading state and no sample totals before the read settles", () => {
    const snap = profileSnapshot();
    expect(snap.loading).toBe(true);
    expect(snap.statsLine).toBe("— games · — darts · —");
    expect(snap.initials("Levi")).toBe("L");
  });

  it("shows the player's own totals, play time in whole minutes", async () => {
    fetchOverview.mockResolvedValue({
      totalGamesPlayed: 27,
      totalDartsThrown: 1904,
      totalPlayTimeSeconds: 7_379,
    } as StatisticsOverviewResponseData);
    const snap = profileSnapshot();
    await snap.init();
    expect(snap.statsLine).toBe("27 games · 1,904 darts · 2h 2m");
    expect(snap.loading).toBe(false);
  });

  it("ends loading with dashes when the read fails", async () => {
    fetchOverview.mockRejectedValue(new Error("offline"));
    const snap = profileSnapshot();
    await snap.init();
    expect(snap.statsLine).toBe("— games · — darts · —");
    expect(snap.loading).toBe(false);
  });
});
