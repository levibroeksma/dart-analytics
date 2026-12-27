import { describe, it, expect } from "vitest";
import { dolfParLabel, dolfSeatResult } from "@lib/game/dolf-seats";

const seat = (holeScores: number[], firstHole = 1, lastHole = 20) => ({
  participantRef: "p1",
  sideKey: "A",
  total: holeScores.reduce((sum, score) => sum + score, 0),
  holeScores,
  names: { EAGLE: 2, BIRDIE: 3, PAR: 40, BOGEY: 15 },
  bonusDarts: 4,
  visits: holeScores.length,
  dartsInVisit: 0,
  hole: 20,
  firstHole,
  lastHole,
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
  it("projects the total, the named darts and the holes in four lines of five", () => {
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
      holes: ["+1 +1 +1 +1 +1", "+1 +1 +1 +1 +1", "E E E E E", "E E E E -2"],
    });
  });

  it("marks every unplayed line with a dash", () => {
    expect(dolfSeatResult(seat([1])).holes).toEqual(["+1", "—", "—", "—"]);
  });

  it("lines a back nine up under its own hole numbers", () => {
    const row = dolfSeatResult(seat(Array(9).fill(1), 11, 19));
    expect(row.holes).toEqual(["—", "—", "+1 +1 +1 +1 +1", "+1 +1 +1 +1"]);
  });
});
