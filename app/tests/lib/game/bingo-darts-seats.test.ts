import { describe, it, expect } from "vitest";
import {
  BINGO_DARTS_MAX_GUESTS,
  BINGO_DARTS_MIN_GUESTS,
  bingoCardLimit,
  bingoDartsSeatResult,
  bingoDartsStandings,
  dealBingoCards,
} from "@lib/game/bingo-darts-seats";
import type { BingoDartsSeatResult } from "@lib/types";

const row = (
  sideKey: string,
  closed: number,
  marks: number,
  status: BingoDartsSeatResult["status"] = "IN_PROGRESS",
): BingoDartsSeatResult => ({
  participantRef: sideKey,
  sideKey,
  closed,
  marks,
  darts: 12,
  status,
  size: 5,
});

describe("Bingo Darts seats", () => {
  it("seats one to three guests", () => {
    expect([BINGO_DARTS_MIN_GUESTS, BINGO_DARTS_MAX_GUESTS]).toEqual([1, 3]);
  });

  it("deals five numbers a seat from 1–20, none on two different cards", () => {
    let seed = 7;
    const random = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
    const cards = dealBingoCards(4, { size: 5, deal: "DIFFERENT" }, random);
    expect(cards).toHaveLength(4);
    for (const card of cards) expect(card).toHaveLength(5);
    expect([...cards.flat()].sort((a, b) => a - b)).toEqual(
      Array.from({ length: 20 }, (_, index) => index + 1),
    );
  });

  it("deals every seat the same card of different numbers", () => {
    const [first, second, third] = dealBingoCards(3, { size: 9, deal: "SAME" });
    expect(new Set(first).size).toBe(9);
    expect(second).toEqual(first);
    expect(third).toEqual(first);
  });

  it("limits a card to what 1–20 can give every seat", () => {
    const limits = [2, 3, 4].map((seats) => bingoCardLimit(seats, "DIFFERENT"));
    expect(limits).toEqual([9, 6, 5]);
    expect(bingoCardLimit(4, "SAME")).toBe(9);
  });

  it("stores numbers closed, marks that counted, darts and status", () => {
    expect(
      bingoDartsSeatResult({
        participantRef: "p1",
        sideKey: "A",
        card: [3, 9, 11, 14, 17],
        marks: [3, 2, 0, 3, 1],
        closedAtDart: [2, null, null, 5, null],
        objectiveHits: [1, 1, 0, 1, 1],
        trebleHits: 2,
        dartsThrown: 9,
        dartsThisVisit: 0,
        dartsInVisit: 0,
        status: "IN_PROGRESS",
      }),
    ).toEqual({
      participantRef: "p1",
      sideKey: "A",
      closed: 2,
      marks: 9,
      darts: 9,
      status: "IN_PROGRESS",
      size: 5,
    });
  });

  it("puts the card winner first, then numbers closed, then marks; equal seats share a place", () => {
    const standings = bingoDartsStandings(
      [
        row("A", 3, 11),
        row("B", 5, 15, "COMPLETE"),
        row("C", 3, 11),
        row("D", 4, 12),
      ],
      ["Levi", "Sam", "Jo", "Kim"],
    );
    expect(
      standings.map((s) => [
        s.place,
        s.name,
        s.closedLabel,
        s.marksLabel,
        s.winner,
      ]),
    ).toEqual([
      ["1st", "Sam", "5/5", "15/15", true],
      ["2nd", "Kim", "4/5", "12/15", false],
      ["3rd", "Levi", "3/5", "11/15", false],
      ["3rd", "Jo", "3/5", "11/15", false],
    ]);
    expect(bingoDartsStandings([], [])).toEqual([]);
  });

  it("names only the seat that cleared its card the winner, even when it leads alone", () => {
    const standings = bingoDartsStandings(
      [row("A", 4, 13), row("B", 2, 9)],
      ["Ann", "Ben"],
    );
    expect(standings.map((each) => [each.place, each.winner])).toEqual([
      ["1st", false],
      ["2nd", false],
    ]);
  });
});
