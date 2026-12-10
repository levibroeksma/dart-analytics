import { describe, expect, it, vi } from "vitest";
import { ringDash } from "@lib/stats/x01/aim-pictures";
import { loadedAimCard, oneBucket } from "../../../support/aim-card-scope";

vi.mock("@lib/stats/load-game-section", () => ({
  loadGameSection: vi.fn().mockResolvedValue(
    oneBucket({
      "ROUTE|TREBLE|SOLE": { attempts: 30, hits: 15 },
      VISITS: { visits: 20, goodLeaves: 15 },
    }),
  ),
}));

const { setupCardSection } =
  await import("@lib/stats/sections/setup-card.data");

describe("setupCardSection", () => {
  it("exposes headline, caption and overlay lines", async () => {
    const s = await loadedAimCard(setupCardSection);
    expect(s.headline).toBe("50.0%");
    expect(s.caption).toBe("Good leave 75.0%, 20 visits");
    expect(s.table[0]).toEqual({
      label: "ROUTE · TREBLE",
      count: 30,
      cells: ["50.0%", "15/30"],
    });
  });

  it("draws the setup rate as a ring dash", async () => {
    const s = await loadedAimCard(setupCardSection);
    expect(s.picture).toBe(ringDash(s.card.headline));
  });

  it("opens to hit-rate rows in sentence case", async () => {
    const s = await loadedAimCard(setupCardSection);
    expect(s.openRows[0]).toMatchObject({
      label: "Route · treble",
      value: "50.0%",
      bar: 50,
      cells: [{ label: "Hits/attempts", value: "15/30" }],
    });
  });
});
