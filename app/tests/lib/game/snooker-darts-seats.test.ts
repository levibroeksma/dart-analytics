import { describe, it, expect } from "vitest";
import {
  SNOOKER_DARTS_MAX_GUESTS,
  SNOOKER_DARTS_MIN_GUESTS,
  snookerDartsSeatResult,
  snookerDartsStandings,
} from "@lib/game/snooker-darts-seats";

const row = (participantRef: string, score: number, won: boolean) => ({
  participantRef,
  sideKey: participantRef,
  won,
  score,
  reds: 7,
  colours: 5,
  fouls: 2,
  bestBreak: 18,
});

describe("Snooker Darts seats", () => {
  it("seats exactly one guest", () => {
    expect([SNOOKER_DARTS_MIN_GUESTS, SNOOKER_DARTS_MAX_GUESTS]).toEqual([
      1, 1,
    ]);
  });

  it("stores a seat's result: won, total, pots, fouls and best break", () => {
    expect(
      snookerDartsSeatResult({
        ...row("p1", 64, true),
        breakPoints: 9,
        darts: 30,
      }),
    ).toEqual(row("p1", 64, true));
  });

  it("puts the higher total first, and a tie has no winner", () => {
    const names = ["Ann", "Ben"];
    expect(
      snookerDartsStandings(
        [row("A", 40, false), row("B", 64, true)],
        names,
      ).map((each) => [each.place, each.name, each.winner]),
    ).toEqual([
      ["1st", "Ben", true],
      ["2nd", "Ann", false],
    ]);
    expect(
      snookerDartsStandings(
        [row("A", 50, false), row("B", 50, false)],
        names,
      ).map((each) => each.winner),
    ).toEqual([false, false]);
  });
});
