import { describe, expect, it } from "vitest";
import {
  bobs27Results,
  bobs27ResultsTitle,
  bobs27TargetOf,
} from "@lib/game/bobs27-results";
import type { Bobs27ResultsSnapshot, SeatFact } from "@lib/types";
import type { Bobs27SeatState, Bobs27State, TurnFact } from "@modules/types";

const SEATS = [
  { participantRef: "p1", sideKey: "A", displayName: "Levi" },
  { participantRef: "p2", sideKey: "B", displayName: "Guest" },
] as SeatFact[];
const seat = { participantRef: "p1", sideKey: "A", score: 31, targetIndex: 1 };
const dart = (hitTargetNumber: number, hitZoneKey: string) => ({
  hitTargetNumber,
  hitZoneKey,
  intendedTargetNumber: 1,
  intendedZoneKey: "DOUBLE",
});

describe("bobs27Results", () => {
  it("counts the double hit rate over the seat's own darts", () => {
    const turns = [
      { participantRef: "p1", darts: [dart(1, "DOUBLE"), dart(1, "SINGLE")] },
      { participantRef: "p2", darts: [dart(1, "DOUBLE")] },
    ] as unknown as TurnFact[];
    const state = {
      status: "COMPLETE",
      winningSideKey: null,
      seats: [seat],
    } as unknown as Bobs27State;
    expect(bobs27Results(state, turns).seats).toEqual([
      {
        participantRef: "p1",
        sideKey: "A",
        score: 31,
        darts: 2,
        doubleHitRate: "50.00%",
        highestNumberReached: "D2",
      },
    ]);
  });

  it("reads the seat's double off the path", () => {
    expect(bobs27TargetOf(seat as Bobs27SeatState)).toEqual({
      kind: "DOUBLE",
      number: 2,
    });
  });
});

describe("bobs27ResultsTitle", () => {
  const title = (
    status: string,
    winningSideKey: string | null,
    mode?: "EASY",
  ) =>
    bobs27ResultsTitle(
      { status, winningSideKey, seats: [] } as unknown as Bobs27ResultsSnapshot,
      SEATS,
      mode,
    );

  it("names the winner, else how the run ended", () => {
    expect(title("COMPLETE", "A")).toBe("Levi wins!");
    expect(title("TIE", null)).toBe("It's a tie!");
    expect(title("LOST", null)).toBe("Game over!");
    expect(title("COMPLETE", null, "EASY")).toBe("Run complete!");
    expect(title("COMPLETE", null)).toBe("Winner!");
  });
});
