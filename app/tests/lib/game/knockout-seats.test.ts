import { describe, it, expect } from "vitest";
import {
  KNOCKOUT_MAX_GUESTS,
  KNOCKOUT_MIN_GUESTS,
  knockoutPlace,
  knockoutResultLabel,
  knockoutSeatResult,
} from "@lib/game/knockout-seats";
import type { KnockoutSeatState } from "@modules/types";

const seat = (over: Partial<KnockoutSeatState> = {}): KnockoutSeatState => ({
  participantRef: "p1",
  sideKey: "A",
  total: 163,
  visits: 3,
  openTotal: 0,
  dartsInVisit: 0,
  lastVisitTotal: 41,
  strikes: 1,
  highest: 82,
  last: "STRIKE",
  out: false,
  outPlace: null,
  ...over,
});

describe("knockout guest bounds", () => {
  it("seats two or three guests beside the owner", () => {
    expect([KNOCKOUT_MIN_GUESTS, KNOCKOUT_MAX_GUESTS]).toEqual([2, 3]);
  });
});

describe("knockoutResultLabel", () => {
  it("names how a visit went", () => {
    expect(knockoutResultLabel(null)).toBe("—");
    expect(knockoutResultLabel("OPEN")).toBe("Set");
    expect(knockoutResultLabel("SURVIVE")).toBe("Survived");
    expect(knockoutResultLabel("STRIKE")).toBe("Strike");
  });
});

describe("knockoutPlace", () => {
  it("is 1st while in, else the place it went out at", () => {
    expect(knockoutPlace(seat())).toBe("1st");
    expect(knockoutPlace(seat({ out: true, outPlace: 2 }))).toBe("2nd");
    expect(knockoutPlace(seat({ out: true, outPlace: 3 }))).toBe("3rd");
    expect(knockoutPlace(seat({ out: true, outPlace: 4 }))).toBe("4th");
  });
});

describe("knockoutSeatResult", () => {
  it("projects place, strikes, visits, average and highest", () => {
    expect(
      knockoutSeatResult(seat({ strikes: 3, out: true, outPlace: 4 })),
    ).toEqual({
      participantRef: "p1",
      sideKey: "A",
      place: "4th",
      strikes: 3,
      visits: 3,
      average: "54.3",
      highest: 82,
    });
  });

  it("dashes the average before a visit", () => {
    expect(knockoutSeatResult(seat({ visits: 0, total: 0 })).average).toBe("—");
  });
});
