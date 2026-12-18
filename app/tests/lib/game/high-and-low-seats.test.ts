import { describe, it, expect } from "vitest";
import {
  HIGH_AND_LOW_MAX_GUESTS,
  HIGH_AND_LOW_MIN_GUESTS,
  highAndLowResultLabel,
  highAndLowSeatResult,
} from "@lib/game/high-and-low-seats";
import type { HighAndLowSeatState } from "@modules/types";

const seat = (
  over: Partial<HighAndLowSeatState> = {},
): HighAndLowSeatState => ({
  participantRef: "p1",
  sideKey: "A",
  total: 163,
  visits: 3,
  openTotal: 0,
  dartsInVisit: 0,
  lastVisitTotal: 41,
  lives: 2,
  highest: 82,
  last: "MISS",
  out: false,
  outPlace: null,
  ...over,
});

describe("high and low guest bounds", () => {
  it("seats one to three guests beside the owner", () => {
    expect([HIGH_AND_LOW_MIN_GUESTS, HIGH_AND_LOW_MAX_GUESTS]).toEqual([1, 3]);
  });
});

describe("highAndLowResultLabel", () => {
  it("names how a visit went", () => {
    expect(highAndLowResultLabel(null)).toBe("—");
    expect(highAndLowResultLabel("SET")).toBe("Set");
    expect(highAndLowResultLabel("BEAT")).toBe("Beat");
    expect(highAndLowResultLabel("MISS")).toBe("Miss");
  });
});

describe("highAndLowSeatResult", () => {
  it("projects place, lives, visits, average and highest", () => {
    expect(
      highAndLowSeatResult(seat({ lives: 0, out: true, outPlace: 2 })),
    ).toEqual({
      participantRef: "p1",
      sideKey: "A",
      place: "2nd",
      lives: 0,
      visits: 3,
      average: "54.3",
      highest: 82,
    });
  });
});
