import { describe, it, expect } from "vitest";
import {
  BLACKJACK_DARTS_MAX_GUESTS,
  BLACKJACK_DARTS_MIN_GUESTS,
  blackjackDartsSeatResult,
  blackjackDartsStandings,
  blackjackRankLabel,
} from "@lib/game/blackjack-darts-seats";
import type { BlackjackDartsSeatResult } from "@lib/types";

const row = (
  sideKey: string,
  rank: BlackjackDartsSeatResult["rank"],
  total: number,
  roundsWon: number | null = null,
): BlackjackDartsSeatResult => ({
  participantRef: sideKey,
  sideKey,
  total,
  darts: 2,
  rank,
  roundsWon,
});

describe("Blackjack Darts seats", () => {
  it("seats one to three guests", () => {
    expect([BLACKJACK_DARTS_MIN_GUESTS, BLACKJACK_DARTS_MAX_GUESTS]).toEqual([
      1, 3,
    ]);
  });

  it("labels a hand Blackjack, 21, its total or Bust", () => {
    expect(blackjackRankLabel("BLACKJACK", 21)).toBe("Blackjack");
    expect(blackjackRankLabel("TWENTY_ONE", 21)).toBe("21");
    expect(blackjackRankLabel("TOTAL", 17)).toBe("17");
    expect(blackjackRankLabel("BUST", 28)).toBe("Bust");
  });

  it("stores a seat's total, darts and hand, an unfinished visit as its total", () => {
    const seat = {
      participantRef: "p1",
      sideKey: "A",
      total: 14,
      darts: 2,
      done: false,
      rank: null,
      roundsWon: null,
      lastHand: null,
    };
    expect(blackjackDartsSeatResult(seat)).toEqual({
      participantRef: "p1",
      sideKey: "A",
      total: 14,
      darts: 2,
      rank: "TOTAL",
      roundsWon: null,
    });
    expect(
      blackjackDartsSeatResult({ ...seat, done: true, rank: "BUST" }).rank,
    ).toBe("BUST");
  });

  it("ranks Blackjack over 21 over totals over a bust, with one winner", () => {
    const standings = blackjackDartsStandings(
      [
        row("A", "BUST", 30),
        row("B", "TOTAL", 19),
        row("C", "BLACKJACK", 21),
        row("D", "TWENTY_ONE", 21),
      ],
      ["Ann", "Ben", "Cy", "Di"],
    );
    expect(
      standings.map((each) => [each.place, each.name, each.rankLabel]),
    ).toEqual([
      ["1st", "Cy", "Blackjack"],
      ["2nd", "Di", "21"],
      ["3rd", "Ben", "19"],
      ["4th", "Ann", "Bust"],
    ]);
    expect(standings.map((each) => each.winner)).toEqual([
      true,
      false,
      false,
      false,
    ]);
  });

  it("shares a place on equal hands and names no winner on a shared best", () => {
    const standings = blackjackDartsStandings(
      [row("A", "TOTAL", 20), row("B", "TOTAL", 20), row("C", "BUST", 22)],
      ["Ann", "Ben", "Cy"],
    );
    expect(standings.map((each) => each.place)).toEqual(["1st", "1st", "3rd"]);
    expect(standings.some((each) => each.winner)).toBe(false);
  });

  it("ranks a game of several rounds by rounds won, whatever the last hand", () => {
    const standings = blackjackDartsStandings(
      [row("A", "BLACKJACK", 21, 1), row("B", "BUST", 30, 3)],
      ["Ann", "Ben"],
    );
    expect(
      standings.map((each) => [each.name, each.rankLabel, each.winner]),
    ).toEqual([
      ["Ben", "3 won", true],
      ["Ann", "1 won", false],
    ]);
  });
});
