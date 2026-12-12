import { describe, it, expect } from "vitest";
import { footballDartsSeatResult } from "@lib/game/football-darts-seats";

describe("footballDartsSeatResult", () => {
  it("projects a folded seat to its stored row, dropping the open visit's possession", () => {
    expect(
      footballDartsSeatResult({
        participantRef: "p1",
        sideKey: "A",
        goals: 10,
        possession: true,
        possessions: 6,
        visits: 11,
      }),
    ).toEqual({
      participantRef: "p1",
      sideKey: "A",
      goals: 10,
      possessions: 6,
      visits: 11,
    });
  });
});
