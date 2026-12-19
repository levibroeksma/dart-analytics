import { describe, it, expect } from "vitest";
import {
  POKER_DARTS_MAX_GUESTS,
  POKER_DARTS_MIN_GUESTS,
  pokerDartsSeatResult,
  pokerDartsStandings,
  pokerHandLabel,
} from "@lib/game/poker-darts-seats";
import type { PokerDartsSeatResult } from "@lib/types";

const row = (sideKey: string, points: number): PokerDartsSeatResult => ({
  participantRef: sideKey,
  sideKey,
  points,
  bestWin: "—",
  darts: 6,
});

describe("Poker Darts seats", () => {
  it("seats one to three guests", () => {
    expect([POKER_DARTS_MIN_GUESTS, POKER_DARTS_MAX_GUESTS]).toEqual([1, 3]);
  });

  it("labels a hand by its short category, naming the main group where it counts", () => {
    expect(
      pokerHandLabel({ category: "FOUR", groups: [{ number: 19, count: 4 }] }),
    ).toBe("Four 19");
    expect(pokerHandLabel(null)).toBe("—");
    expect(
      pokerHandLabel({
        category: "FULL_HOUSE",
        groups: [
          { number: 3, count: 3 },
          { number: 11, count: 2 },
        ],
      }),
    ).toBe("Full house");
    expect(pokerHandLabel({ category: "NONE", groups: [] })).toBe("No hand");
  });

  it("stores a seat's points, best winning hand and darts", () => {
    const seat = {
      participantRef: "p1",
      sideKey: "A",
      points: 2,
      bestWin: {
        category: "PAIR" as const,
        groups: [{ number: 20, count: 2 }],
      },
      hand: null,
      visitDarts: [],
      darts: 9,
    };
    expect(pokerDartsSeatResult(seat)).toEqual({
      participantRef: "p1",
      sideKey: "A",
      points: 2,
      bestWin: "Pair 20",
      darts: 9,
    });
  });

  it("ranks by points, equal points sharing a place", () => {
    const standings = pokerDartsStandings(
      [row("A", 1), row("B", 3), row("C", 1)],
      ["Ann", "Ben", "Cy"],
    );
    expect(standings.map((each) => [each.place, each.name])).toEqual([
      ["1st", "Ben"],
      ["2nd", "Ann"],
      ["2nd", "Cy"],
    ]);
    expect(standings.map((each) => each.winner)).toEqual([true, false, false]);
  });
});
