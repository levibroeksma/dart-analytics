import { describe, it, expect } from "vitest";
import {
  SHOVE_HAPENNY_MAX_GUESTS,
  SHOVE_HAPENNY_MIN_GUESTS,
  bedMarks,
  shoveHapennySeatResult,
  shoveHapennyStandings,
} from "@lib/game/shove-hapenny-seats";
import type { ShoveHapennySeatResult } from "@lib/types";

const row = (
  sideKey: string,
  closed: number,
  marks: number,
): ShoveHapennySeatResult => ({
  participantRef: sideKey,
  sideKey,
  closed,
  marks,
  gifted: 1,
  lost: 0,
  darts: 12,
  beds: 9,
});

describe("Shove Ha'penny seats", () => {
  it("seats exactly one guest", () => {
    expect([SHOVE_HAPENNY_MIN_GUESTS, SHOVE_HAPENNY_MAX_GUESTS]).toEqual([
      1, 1,
    ]);
  });

  it("stores beds closed, marks, gifts and darts", () => {
    const seat = {
      participantRef: "p1",
      sideKey: "A",
      marks: [3, 2, 0, 3, 1, 0, 0, 0, 3],
      gifted: 4,
      lost: 1,
      darts: 9,
      dartsInVisit: 0,
    };
    expect(bedMarks(seat)).toBe(12);
    expect(shoveHapennySeatResult(seat)).toEqual({
      participantRef: "p1",
      sideKey: "A",
      closed: 3,
      marks: 12,
      gifted: 4,
      lost: 1,
      darts: 9,
      beds: 9,
    });
  });

  it("ranks by beds closed, then marks; equal progress is a draw", () => {
    const ranked = shoveHapennyStandings(
      [row("A", 6, 20), row("B", 6, 22)],
      ["You", "Sam"],
    );
    expect(ranked.map((each) => [each.name, each.place, each.winner])).toEqual([
      ["Sam", "1st", true],
      ["You", "2nd", false],
    ]);
    expect(ranked[0]).toMatchObject({
      closedLabel: "6/9",
      marksLabel: "22/27",
    });
    const drawn = shoveHapennyStandings(
      [row("A", 4, 15), row("B", 4, 15)],
      ["You", "Sam"],
    );
    expect(drawn.map((each) => each.winner)).toEqual([false, false]);
  });
});
