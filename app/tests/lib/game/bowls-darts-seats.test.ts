import { describe, it, expect } from "vitest";
import {
  BOWLS_DARTS_MAX_GUESTS,
  BOWLS_DARTS_MIN_GUESTS,
  bowlsDartsSeatResult,
  bowlsDartsStandings,
} from "@lib/game/bowls-darts-seats";

describe("Bowls Darts seats", () => {
  it("seats exactly one guest", () => {
    expect([BOWLS_DARTS_MIN_GUESTS, BOWLS_DARTS_MAX_GUESTS]).toEqual([1, 1]);
  });

  it("stores a seat's result: whether it won, its score, ends won and best end", () => {
    expect(
      bowlsDartsSeatResult({
        participantRef: "p1",
        sideKey: "A",
        won: true,
        score: 21,
        endsWon: 9,
        bestEnd: 3,
        darts: 40,
        endHits: [14, null, 15],
      }),
    ).toEqual({
      participantRef: "p1",
      sideKey: "A",
      won: true,
      score: 21,
      endsWon: 9,
      bestEnd: 3,
    });
  });

  it("puts the higher score (the winner) first", () => {
    const standings = bowlsDartsStandings(
      [
        {
          participantRef: "p1",
          sideKey: "A",
          won: false,
          score: 17,
          endsWon: 8,
          bestEnd: 3,
        },
        {
          participantRef: "p2",
          sideKey: "B",
          won: true,
          score: 22,
          endsWon: 9,
          bestEnd: 3,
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
