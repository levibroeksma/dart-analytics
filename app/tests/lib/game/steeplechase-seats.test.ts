import { describe, it, expect } from "vitest";
import {
  STEEPLECHASE_MAX_GUESTS,
  STEEPLECHASE_MIN_GUESTS,
  steeplechaseReachedLabel,
  steeplechaseSeatResult,
  steeplechaseStandings,
} from "@lib/game/steeplechase-seats";
import type { SteeplechaseSeatResult } from "@lib/types";

describe("Steeplechase seats", () => {
  it("seats one to three guests", () => {
    expect([STEEPLECHASE_MIN_GUESTS, STEEPLECHASE_MAX_GUESTS]).toEqual([1, 3]);
  });

  it("labels the segment reached", () => {
    expect(
      steeplechaseReachedLabel({ status: "IN_PROGRESS", target: 13 }),
    ).toBe("13");
    expect(steeplechaseReachedLabel({ status: "OUT", target: 25 })).toBe(
      "Bull",
    );
    expect(steeplechaseReachedLabel({ status: "FINISHED", target: 25 })).toBe(
      "Finished",
    );
  });

  it("stores the segment reached, cleared count, status and visits", () => {
    expect(
      steeplechaseSeatResult({
        participantRef: "p1",
        sideKey: "A",
        position: 4,
        target: 13,
        cleared: 4,
        stalls: 3,
        visits: 9,
        dartsInVisit: 0,
        status: "OUT",
        outOrder: 17,
      }),
    ).toEqual({
      participantRef: "p1",
      sideKey: "A",
      reached: "13",
      cleared: 4,
      status: "OUT",
      outOrder: 17,
      visits: 9,
    });
  });

  it("ranks furthest first; only seats still in at the same segment share a place", () => {
    const row = (
      sideKey: string,
      cleared: number,
      status: SteeplechaseSeatResult["status"],
      outOrder: number | null = null,
    ): SteeplechaseSeatResult => ({
      participantRef: sideKey,
      sideKey,
      reached: "",
      cleared,
      status,
      outOrder,
      visits: 0,
    });
    const standings = steeplechaseStandings(
      [
        row("a", 5, "IN_PROGRESS"),
        row("b", 21, "FINISHED"),
        row("c", 5, "IN_PROGRESS"),
        row("d", 5, "OUT", 3),
      ],
      ["You", "Sam", "Jo", "Ann"],
    );
    expect(standings.map((s) => [s.place, s.name, s.state, s.winner])).toEqual([
      ["1st", "Sam", "Won", true],
      ["2nd", "You", "In", false],
      ["2nd", "Jo", "In", false],
      ["4th", "Ann", "Out", false],
    ]);
    expect(steeplechaseStandings([], [])).toEqual([]);
    expect(steeplechaseStandings([], ["Levi"])).toHaveLength(0);
  });
});
