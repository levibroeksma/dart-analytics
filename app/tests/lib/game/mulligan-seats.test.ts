import { describe, it, expect } from "vitest";
import {
  MULLIGAN_DEFAULT_NUMBERS,
  MULLIGAN_MAX_GUESTS,
  MULLIGAN_MIN_GUESTS,
  isMulliganNumberList,
  mulliganMarkRate,
  mulliganReachedLabel,
  mulliganSeatResult,
  mulliganStandings,
} from "@lib/game/mulligan-seats";
import type { MulliganSeatResult } from "@lib/types";

const row = (
  sideKey: string,
  closed: number,
  marks: number,
  status: MulliganSeatResult["status"] = "IN_PROGRESS",
): MulliganSeatResult => ({
  participantRef: `p-${sideKey}`,
  sideKey,
  reached: "17",
  closed,
  marks,
  marksToClose: 3,
  status,
  darts: 40,
  hits: 10,
});

describe("Mulligan seats", () => {
  it("seats one to three guests and presets 20 down to 15", () => {
    expect([MULLIGAN_MIN_GUESTS, MULLIGAN_MAX_GUESTS]).toEqual([1, 3]);
    expect(isMulliganNumberList(MULLIGAN_DEFAULT_NUMBERS)).toBe(true);
  });

  it("accepts only six different numbers from 1 to 20", () => {
    expect(isMulliganNumberList([1, 2, 3, 4, 5])).toBe(false);
    expect(isMulliganNumberList([1, 2, 3, 4, 5, 5])).toBe(false);
    expect(isMulliganNumberList([1, 2, 3, 4, 5, 21])).toBe(false);
    expect(isMulliganNumberList([17, 14, 20, 9, 11, 3])).toBe(true);
  });

  it("labels the current target", () => {
    expect(mulliganReachedLabel({ status: "IN_PROGRESS", target: null })).toBe(
      "Any",
    );
    expect(mulliganReachedLabel({ status: "IN_PROGRESS", target: 9 })).toBe(
      "9",
    );
    expect(mulliganReachedLabel({ status: "IN_PROGRESS", target: 25 })).toBe(
      "Bull",
    );
    expect(mulliganReachedLabel({ status: "FINISHED", target: 25 })).toBe(
      "Won",
    );
  });

  it("stores the target, numbers closed, marks, darts and hits", () => {
    expect(
      mulliganSeatResult({
        participantRef: "p1",
        sideKey: "A",
        position: 3,
        target: 9,
        closed: 3,
        marks: 2,
        marksToClose: 3,
        numberMarks: [3, 3, 3, 2, 0, 0],
        darts: 30,
        hits: 11,
        dartsInVisit: 0,
        status: "IN_PROGRESS",
      }),
    ).toEqual({
      participantRef: "p1",
      sideKey: "A",
      reached: "9",
      closed: 3,
      marks: 2,
      marksToClose: 3,
      status: "IN_PROGRESS",
      darts: 30,
      hits: 11,
    });
  });

  it("reads the mark rate as a whole percent", () => {
    expect(mulliganMarkRate(0, 0)).toBe("–");
    expect(mulliganMarkRate(1, 3)).toBe("33%");
  });

  it("ranks the winner first and lets equal seats share a place", () => {
    const standings = mulliganStandings(
      [row("A", 3, 1), row("B", 6, 0, "FINISHED"), row("C", 3, 1)],
      ["Levi", "Jo", "Sam"],
    );
    expect(standings.map((s) => [s.name, s.place, s.winner])).toEqual([
      ["Jo", "1st", true],
      ["Levi", "2nd", false],
      ["Sam", "2nd", false],
    ]);
    expect(standings[0]).toMatchObject({
      closedLabel: "6/6",
      marksLabel: "Bull",
      rate: "25%",
    });
    expect(standings[1].marksLabel).toBe("1/3");
  });

  it("names no winner while no seat has finished", () => {
    const standings = mulliganStandings(
      [row("A", 4, 2), row("B", 3, 1)],
      ["Levi", "Jo"],
    );
    expect(standings.map((s) => [s.name, s.place, s.winner])).toEqual([
      ["Levi", "1st", false],
      ["Jo", "2nd", false],
    ]);
  });
});
