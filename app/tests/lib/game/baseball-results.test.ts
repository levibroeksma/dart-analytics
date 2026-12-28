import { describe, expect, it } from "vitest";
import {
  baseballResultsTitle,
  inningIndexOf,
} from "@lib/game/baseball-results";
import type { BaseballResultsSnapshot, SeatFact } from "@lib/types";

const SEATS = [
  { participantRef: "p1", sideKey: "A", displayName: "Levi" },
  { participantRef: "p2", sideKey: "B", displayName: "Guest" },
] as SeatFact[];

const results = (over: object = {}) =>
  ({
    status: "COMPLETE",
    winningSideKey: "B",
    seats: [{}, {}],
    ...over,
  }) as BaseballResultsSnapshot;

describe("inningIndexOf", () => {
  it("starts over after nine innings", () => {
    expect([0, 8, 9, 10].map(inningIndexOf)).toEqual([0, 8, 0, 1]);
  });
});

describe("baseballResultsTitle", () => {
  it.each([
    ["Time's up", results(), true],
    ["Nine innings played", null, false],
    ["Nine innings played", results({ seats: [{}] }), false],
    ["Tie — same runs!", results({ status: "TIE" }), false],
    ["Guest wins!", results(), false],
    ["Session complete", results({ winningSideKey: null }), false],
  ])("reads %s", (title, snapshot, timed) => {
    expect(baseballResultsTitle(snapshot, SEATS, timed)).toBe(title);
  });
});
