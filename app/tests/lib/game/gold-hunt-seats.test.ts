import { describe, it, expect } from "vitest";
import { goldHuntSeatResult } from "@lib/game/gold-hunt-seats";

describe("goldHuntSeatResult", () => {
  it("projects a folded seat to its stored row", () => {
    expect(
      goldHuntSeatResult({
        participantRef: "p1",
        sideKey: "A",
        gold: 6,
        visitGold: [3, 3],
        running: 44,
        wraps: 2,
        hits: 2,
        visits: 10,
        dartsInVisit: 0,
      }),
    ).toEqual({
      participantRef: "p1",
      sideKey: "A",
      gold: 6,
      hits: 2,
      running: 44,
      wraps: 2,
    });
  });
});
