import { describe, it, expect } from "vitest";
import { scramSeatResult, scramStandings } from "@lib/game/scram-seats";
import type { ScramSeatResult } from "@lib/types";

const row = (sideKey: string, total: number): ScramSeatResult => ({
  participantRef: `p-${sideKey}`,
  sideKey,
  total,
  best: 40,
  stopDarts: 30,
});

describe("Scram seats", () => {
  it("stores the Scorer total, best visit and Stopper darts", () => {
    expect(
      scramSeatResult({
        participantRef: "p1",
        sideKey: "A",
        total: 212,
        best: 81,
        stopDarts: 27,
        role: "DONE",
      }),
    ).toEqual({
      participantRef: "p1",
      sideKey: "A",
      total: 212,
      best: 81,
      stopDarts: 27,
    });
  });

  it("puts the higher Scorer total first as the winner", () => {
    const standings = scramStandings(
      [row("A", 90), row("B", 140)],
      ["Levi", "Sam"],
    );
    expect(standings.map((s) => [s.place, s.name, s.winner])).toEqual([
      ["1st", "Sam", true],
      ["2nd", "Levi", false],
    ]);
  });

  it("shares first place on equal totals with no winner", () => {
    const standings = scramStandings(
      [row("A", 90), row("B", 90)],
      ["Levi", "Sam"],
    );
    expect(standings.map((s) => [s.place, s.winner])).toEqual([
      ["1st", false],
      ["1st", false],
    ]);
  });

  it("keeps each row's best visit and Stopper darts beside its place", () => {
    const [first] = scramStandings([row("A", 90)], ["Levi"]);
    expect(first).toMatchObject({ name: "Levi", place: "1st", winner: true });
    expect(first).toHaveProperty("stopDarts");
    expect(scramStandings([], [])).toEqual([]);
  });
});
