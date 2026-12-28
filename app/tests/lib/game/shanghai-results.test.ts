import { describe, expect, it } from "vitest";
import {
  shanghaiBestRunLabel,
  shanghaiResultsTitle,
  shanghaiSeatResult,
} from "@lib/game/shanghai-results";
import type { SeatFact, ShanghaiResultsSnapshot } from "@lib/types";
import type { ShanghaiSeatState, TurnFact } from "@modules/types";

const SEATS = [
  { participantRef: "p1", sideKey: "A", displayName: "Levi" },
  { participantRef: "p2", sideKey: "B", displayName: "Guest" },
] as SeatFact[];

const seat = (over: object = {}) =>
  ({
    participantRef: "p1",
    sideKey: "A",
    targetIndex: 1,
    totalScore: 7,
    rangeStart: 1,
    rangeEnd: 20,
    status: "IN_PROGRESS",
    ...over,
  }) as unknown as ShanghaiSeatState;

const dart = (hitTargetNumber: number | null, hitZoneKey: string) => ({
  hitTargetNumber,
  hitZoneKey,
});

describe("shanghaiSeatResult", () => {
  it("judges each dart against its own round and tallies the rings", () => {
    const turns = [
      {
        participantRef: "p1",
        darts: [dart(1, "TREBLE"), dart(2, "DOUBLE"), dart(null, "MISS")],
      },
      { participantRef: "p2", darts: [dart(1, "SINGLE")] },
      { participantRef: "p1", darts: [dart(2, "OUTER_SINGLE")] },
    ] as unknown as TurnFact[];
    expect(shanghaiSeatResult(seat(), turns)).toMatchObject({
      score: 7,
      accuracy: "50.00%",
      trebles: 1,
      doubles: 1,
      singles: 1,
    });
  });
});

describe("shanghaiBestRunLabel", () => {
  it("is blank untimed, a dash before the first run, then the best", () => {
    expect(shanghaiBestRunLabel(seat())).toBe("");
    expect(
      shanghaiBestRunLabel(seat({ runs: { completed: 0, best: 0 } })),
    ).toBe("–");
    expect(
      shanghaiBestRunLabel(seat({ runs: { completed: 2, best: 90 } })),
    ).toBe("90");
  });
});

describe("shanghaiResultsTitle", () => {
  const title = (over: object, seats = SEATS) =>
    shanghaiResultsTitle(
      {
        status: "COMPLETE",
        winningSideKey: null,
        seats: [{}],
        ...over,
      } as unknown as ShanghaiResultsSnapshot,
      seats,
    );

  it("reads the runs, the tie, the winner or the Shanghai", () => {
    expect(title({ seats: [{ runs: 2, targetAtEnd: "7" }] })).toBe(
      "Time — 2 runs, on 7",
    );
    expect(title({ status: "TIE" })).toBe("Tie — same score!");
    expect(title({ winningSideKey: "B" })).toBe("Guest wins!");
    expect(title({ winningSideKey: "B", status: "SHANGHAI" })).toBe(
      "Guest hits a Shanghai!",
    );
    expect(title({ status: "SHANGHAI" })).toBe("Shanghai!");
    expect(title({})).toBe("Session complete");
  });
});
