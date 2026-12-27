import { describe, it, expect } from "vitest";
import {
  BATTLESHIP_DARTS_MAX_GUESTS,
  BATTLESHIP_DARTS_MIN_GUESTS,
  battleshipDartsSeatResult,
  battleshipDartsStandings,
  hitRateLabel,
} from "@lib/game/battleship-darts-seats";

const row = (participantRef: string, sunk: number, won: boolean) => ({
  participantRef,
  sideKey: participantRef,
  won,
  sunk,
  hits: 12,
  darts: 30,
});

describe("Battleship Darts seats", () => {
  it("seats exactly one guest", () => {
    expect([BATTLESHIP_DARTS_MIN_GUESTS, BATTLESHIP_DARTS_MAX_GUESTS]).toEqual([
      1, 1,
    ]);
  });

  it("stores a seat's result: won, ships sunk, hits and darts", () => {
    expect(
      battleshipDartsSeatResult({
        ...row("p1", 8, true),
        sunkByShip: {
          AIRCRAFT_CARRIER: 1,
          FRIGATE: 1,
          CRUISER: 1,
          DESTROYER: 2,
          SUBMARINE: 3,
        },
      }),
    ).toEqual(row("p1", 8, true));
  });

  it("puts the seat that sank more ships first", () => {
    expect(
      battleshipDartsStandings(
        [row("A", 5, false), row("B", 8, true)],
        ["Ann", "Ben"],
      ).map((each) => [each.place, each.name, each.winner]),
    ).toEqual([
      ["1st", "Ben", true],
      ["2nd", "Ann", false],
    ]);
  });

  it("ranks a small fleet's winner first on six ships", () => {
    const [first] = battleshipDartsStandings(
      [row("A", 5, false), row("B", 6, true)],
      ["Ann", "Ben"],
    );
    expect([first.name, first.winner]).toEqual(["Ben", true]);
  });

  it("reads the hit rate as a whole percentage, a dash before any dart", () => {
    expect(hitRateLabel({ hits: 12, darts: 30 })).toBe("40%");
    expect(hitRateLabel({ hits: 0, darts: 0 })).toBe("–");
  });
});
