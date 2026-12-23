import { describe, it, expect } from "vitest";
import {
  NEIGHBOURS_MAX_GUESTS,
  NEIGHBOURS_MIN_GUESTS,
  neighboursSeatResult,
  neighboursStandings,
} from "@lib/game/neighbours-seats";

const row = (participantRef: string, targets: number, won: boolean) => ({
  participantRef,
  sideKey: participantRef,
  won,
  targets,
  darts: 30,
});

describe("Neighbours seats", () => {
  it("seats the owner alone or with up to three guests", () => {
    expect([NEIGHBOURS_MIN_GUESTS, NEIGHBOURS_MAX_GUESTS]).toEqual([0, 3]);
  });

  it("stores a seat's result: won, targets marked and darts", () => {
    expect(
      neighboursSeatResult({
        participantRef: "p1",
        sideKey: "A",
        won: false,
        numbers: [1, 2, 3],
        specials: ["RED_BULL"],
        darts: 12,
      }),
    ).toEqual({
      participantRef: "p1",
      sideKey: "A",
      won: false,
      targets: 4,
      darts: 12,
    });
  });

  it("puts the seat with more targets marked first", () => {
    const standings = neighboursStandings(
      [row("p1", 17, false), row("p2", 23, true)],
      ["You", "Sam"],
    );
    expect(standings.map((each) => [each.name, each.place])).toEqual([
      ["Sam", "1st"],
      ["You", "2nd"],
    ]);
  });
});
