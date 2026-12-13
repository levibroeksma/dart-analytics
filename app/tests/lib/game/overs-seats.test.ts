import { describe, it, expect } from "vitest";
import {
  oversAverage,
  oversResultLabel,
  oversSeatResult,
} from "@lib/game/overs-seats";
import type { OversSeatState } from "@modules/types";

const seat = (over: Partial<OversSeatState> = {}): OversSeatState => ({
  participantRef: "p1",
  sideKey: "A",
  total: 163,
  visits: 3,
  openTotal: 0,
  dartsInVisit: 0,
  lives: 1,
  target: 41,
  highest: 82,
  last: "FAIL",
  revivals: 0,
  out: false,
  outRound: null,
  ...over,
});

describe("oversResultLabel", () => {
  it("names how a visit went", () => {
    expect(oversResultLabel(null)).toBe("—");
    expect(oversResultLabel("OPEN")).toBe("Set");
    expect(oversResultLabel("BEAT")).toBe("Beat");
    expect(oversResultLabel("FAIL")).toBe("Fail");
  });
});

describe("oversSeatResult", () => {
  it("projects lives, the round it went out, visits, average and highest", () => {
    expect(oversSeatResult(seat({ lives: 0, out: true, outRound: 5 }))).toEqual(
      {
        participantRef: "p1",
        sideKey: "A",
        lives: 0,
        out: "Round 5",
        visits: 3,
        average: "54.3",
        highest: 82,
      },
    );
    expect(oversSeatResult(seat()).out).toBe("—");
  });

  it("dashes the average before a visit", () => {
    expect(oversAverage(seat({ visits: 0, total: 0 }))).toBe("—");
  });
});
