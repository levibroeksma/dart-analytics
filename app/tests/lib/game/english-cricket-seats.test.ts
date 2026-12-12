import { describe, it, expect } from "vitest";
import { englishCricketSeatResult } from "@lib/game/english-cricket-seats";

describe("englishCricketSeatResult", () => {
  it("projects a folded seat to its stored row, dropping the open visit", () => {
    expect(
      englishCricketSeatResult({
        participantRef: "p1",
        sideKey: "A",
        runs: 212,
        battingVisits: 5,
        bestVisit: 140,
        wickets: 10,
        bowlingVisits: 4,
        openTotal: 20,
        dartsInVisit: 1,
      }),
    ).toEqual({
      participantRef: "p1",
      sideKey: "A",
      runs: 212,
      battingVisits: 5,
      bestVisit: 140,
      wickets: 10,
    });
  });
});
