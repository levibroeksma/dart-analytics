import { describe, it, expect } from "vitest";
import {
  SHOOT_OUT_MAX_GUESTS,
  SHOOT_OUT_MIN_GUESTS,
  shootOutSeatResult,
  shootOutStandings,
} from "@lib/game/shoot-out-seats";

describe("Shoot Out seats", () => {
  it("seats one to three guests", () => {
    expect([SHOOT_OUT_MIN_GUESTS, SHOOT_OUT_MAX_GUESTS]).toEqual([1, 3]);
  });

  it("stores total, numbers closed, visits and best visit", () => {
    expect(
      shootOutSeatResult({
        participantRef: "p1",
        sideKey: "A",
        total: 76,
        visits: 3,
        visitScores: [40, 0, 36],
        best: 40,
        closed: [20, 19, 1, 2],
        openPoints: 0,
        dartsInVisit: 0,
      }),
    ).toEqual({
      participantRef: "p1",
      sideKey: "A",
      total: 76,
      closed: 4,
      visits: 3,
      best: 40,
    });
  });

  it("ranks by total and names the single highest the winner", () => {
    const row = (participantRef: string, total: number) => ({
      participantRef,
      sideKey: participantRef,
      total,
      closed: 0,
      visits: 0,
      best: 0,
    });
    const standings = shootOutStandings(
      [row("a", 40), row("b", 90), row("c", 40)],
      ["You", "Sam", "Jo"],
    );
    expect(standings.map((s) => [s.place, s.name, s.winner])).toEqual([
      ["1st", "Sam", true],
      ["2nd", "You", false],
      ["2nd", "Jo", false],
    ]);
    expect(shootOutStandings([], [])).toEqual([]);
  });

  it("keeps each row's closed, visits and best beside its place", () => {
    const [first] = shootOutStandings(
      [
        {
          participantRef: "a",
          sideKey: "a",
          total: 9,
          closed: 2,
          visits: 3,
          best: 6,
        },
      ],
      ["You"],
    );
    expect(first).toEqual({
      participantRef: "a",
      sideKey: "a",
      total: 9,
      closed: 2,
      visits: 3,
      best: 6,
      name: "You",
      place: "1st",
      winner: true,
    });
  });
});
