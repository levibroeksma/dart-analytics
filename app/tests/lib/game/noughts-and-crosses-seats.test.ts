import { describe, it, expect } from "vitest";
import {
  NOUGHTS_AND_CROSSES_MAX_GUESTS,
  NOUGHTS_AND_CROSSES_MIN_GUESTS,
  noughtsAndCrossesSeatResult,
  noughtsAndCrossesStandings,
} from "@lib/game/noughts-and-crosses-seats";

describe("Noughts and Crosses seats", () => {
  it("seats exactly one guest", () => {
    expect([
      NOUGHTS_AND_CROSSES_MIN_GUESTS,
      NOUGHTS_AND_CROSSES_MAX_GUESTS,
    ]).toEqual([1, 1]);
  });

  it("stores a seat's mark, whether it won, squares and darts", () => {
    expect(
      noughtsAndCrossesSeatResult({
        participantRef: "p1",
        sideKey: "A",
        mark: "X",
        won: true,
        claimed: 3,
        darts: 7,
        dartsInVisit: 1,
      }),
    ).toEqual({
      participantRef: "p1",
      sideKey: "A",
      mark: "X",
      won: true,
      claimed: 3,
      darts: 7,
    });
  });

  it("puts the winner first, whatever the squares claimed", () => {
    const standings = noughtsAndCrossesStandings(
      [
        {
          participantRef: "p1",
          sideKey: "A",
          mark: "X",
          won: false,
          claimed: 4,
          darts: 9,
        },
        {
          participantRef: "p2",
          sideKey: "B",
          mark: "O",
          won: true,
          claimed: 3,
          darts: 8,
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
