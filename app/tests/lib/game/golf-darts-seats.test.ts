import { describe, it, expect } from "vitest";
import { golfDartsSeatResult } from "@lib/game/golf-darts-seats";

const seat = (holeStrokes: number[]) => ({
  participantRef: "p1",
  sideKey: "A",
  strokes: 27,
  holeStrokes,
  visits: holeStrokes.length,
  dartsInVisit: 0,
  hole: 1,
  counting: null,
});

describe("golfDartsSeatResult", () => {
  it("projects the nine holes and marks no playoff with a dash", () => {
    expect(golfDartsSeatResult(seat(Array(9).fill(3)))).toEqual({
      participantRef: "p1",
      sideKey: "A",
      strokes: 27,
      holeStrokes: Array(9).fill(3),
      playoff: "—",
    });
  });

  it("lists playoff counts apart from the nine holes", () => {
    const row = golfDartsSeatResult(seat([...Array(9).fill(3), 2, 1]));
    expect(row.holeStrokes).toHaveLength(9);
    expect(row.playoff).toBe("2 · 1");
  });
});
