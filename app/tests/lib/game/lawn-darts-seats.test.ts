import { describe, it, expect } from "vitest";
import {
  LAWN_DARTS_MAX_GUESTS,
  LAWN_DARTS_MIN_GUESTS,
  lawnDartsSeatResult,
  lawnDartsStandings,
} from "@lib/game/lawn-darts-seats";

describe("Lawn Darts seats", () => {
  it("seats exactly one guest", () => {
    expect([LAWN_DARTS_MIN_GUESTS, LAWN_DARTS_MAX_GUESTS]).toEqual([1, 1]);
  });

  it("stores a seat's result: whether it won, its total, ringers and busts", () => {
    expect(
      lawnDartsSeatResult({
        participantRef: "p1",
        sideKey: "A",
        won: true,
        score: 21,
        ringers: 9,
        busts: 1,
        roundRingers: 0,
        darts: 40,
      }),
    ).toEqual({
      participantRef: "p1",
      sideKey: "A",
      won: true,
      score: 21,
      ringers: 9,
      busts: 1,
    });
  });

  it("puts the higher total (the winner) first", () => {
    const standings = lawnDartsStandings(
      [
        {
          participantRef: "p1",
          sideKey: "A",
          won: false,
          score: 17,
          ringers: 6,
          busts: 0,
        },
        {
          participantRef: "p2",
          sideKey: "B",
          won: true,
          score: 21,
          ringers: 8,
          busts: 2,
        },
      ],
      ["Ann", "Ben"],
    );
    expect(
      standings.map((each) => [each.place, each.name, each.winner]),
    ).toEqual([
      ["1st", "Ben", true],
      ["2nd", "Ann", false],
    ]);
  });
});
