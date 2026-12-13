import { describe, it, expect } from "vitest";
import { dolfParLabel, dolfSeatResult } from "@lib/game/dolf-seats";

const seat = (holeScores: number[]) => ({
  participantRef: "p1",
  sideKey: "A",
  total: holeScores.reduce((sum, score) => sum + score, 0),
  holeScores,
  names: { EAGLE: 2, BIRDIE: 3, PAR: 40, BOGEY: 15 },
  bonusDarts: 4,
  visits: holeScores.length,
  dartsInVisit: 0,
  hole: 20,
  holeSoFar: 0,
  dartsLeft: 3,
});

describe("dolfParLabel", () => {
  it("reads a score against par", () => {
    expect(dolfParLabel(3)).toBe("+3");
    expect(dolfParLabel(0)).toBe("E");
    expect(dolfParLabel(-2)).toBe("-2");
  });
});

describe("dolfSeatResult", () => {
  it("projects the total, the named darts and the holes in two lines of ten", () => {
    const scores = [...Array(10).fill(1), ...Array(9).fill(0), -2];
    expect(dolfSeatResult(seat(scores))).toEqual({
      participantRef: "p1",
      sideKey: "A",
      total: "+8",
      eagles: 2,
      birdies: 3,
      pars: 40,
      bogeys: 15,
      bonusDarts: 4,
      front: Array(10).fill("+1").join(" "),
      back: [...Array(9).fill("E"), "-2"].join(" "),
    });
  });

  it("marks an unplayed half with a dash", () => {
    expect(dolfSeatResult(seat([1])).back).toBe("—");
  });
});
