import { describe, it, expect } from "vitest";
import {
  bull500BestRunLabel,
  bull500LastVisitLabel,
  bull500SeatResult,
  bull500UsefulUnlock,
  bull500UsefulUnlockRate,
} from "@lib/game/bull-500-seats";
import type { Bull500SeatState, DartFact, TurnFact } from "@modules/types";

function dart(
  hitTargetNumber: number | null,
  hitZoneKey: DartFact["hitZoneKey"],
  score: number,
): DartFact {
  return { hitTargetNumber, hitZoneKey, score } as DartFact;
}

const bull = dart(25, "OUTER_BULL", 25);
const t20 = dart(20, "TREBLE", 60);
const s20 = dart(20, "OUTER_SINGLE", 20);
const s5 = dart(5, "OUTER_SINGLE", 5);

let sequence = 0;
function visit(darts: DartFact[], participantRef = "p1"): TurnFact {
  sequence += 1;
  return { participantRef, darts, clientKey: `t${sequence}` } as TurnFact;
}

describe("bull500UsefulUnlock", () => {
  it("is a bull on dart 1 or 2, never dart 3", () => {
    expect(bull500UsefulUnlock(visit([bull, t20, t20]))).toBe(true);
    expect(bull500UsefulUnlock(visit([s5, bull, t20]))).toBe(true);
    expect(bull500UsefulUnlock(visit([t20, t20, bull]))).toBe(false);
    expect(bull500UsefulUnlock(visit([t20, t20, t20]))).toBe(false);
  });
});

describe("bull500UsefulUnlockRate", () => {
  it("counts closed visits of the seat only, as a whole percent", () => {
    const turns = [
      visit([bull, t20, t20]),
      visit([t20, t20, bull]),
      visit([s5, bull, s20]),
      visit([bull, t20, t20], "p2"),
      visit([bull]),
    ];
    expect(bull500UsefulUnlockRate(turns, "p1")).toBe("67%");
  });

  it("is 0% before any closed visit", () => {
    expect(bull500UsefulUnlockRate([visit([bull])], "p1")).toBe("0%");
  });
});

describe("bull500LastVisitLabel", () => {
  it("labels the last closed visit", () => {
    expect(bull500LastVisitLabel([], "p1", [20])).toBe("—");
    expect(bull500LastVisitLabel([visit([bull, s20, t20])], "p1", [20])).toBe(
      "+80",
    );
    expect(bull500LastVisitLabel([visit([t20, t20, bull])], "p1", [20])).toBe(
      "0",
    );
    expect(bull500LastVisitLabel([visit([t20, s5, t20])], "p1", [20])).toBe(
      "Locked",
    );
  });

  it("ignores the open visit", () => {
    const turns = [visit([bull, t20, t20]), visit([t20])];
    expect(bull500LastVisitLabel(turns, "p1", [20])).toBe("+120");
  });
});

describe("bull500LastVisitLabel with other live numbers", () => {
  it("scores the numbers it is given", () => {
    const s19 = dart(19, "OUTER_SINGLE", 19);
    const turns = [visit([bull, s19, s20])];
    expect(bull500LastVisitLabel(turns, "p1", [19])).toBe("+19");
    expect(bull500LastVisitLabel(turns, "p1", [19, 20])).toBe("+39");
  });
});

describe("bull500BestRunLabel", () => {
  it("names the fewest visits to 500, or the highest total without one", () => {
    const runs = { run: 1, completed: 0, bestVisits: null, bestTotal: 340 };
    expect(bull500BestRunLabel(runs, 500)).toBe("340 of 500");
    expect(bull500BestRunLabel({ ...runs, bestVisits: 5 }, 500)).toBe(
      "5 visits",
    );
    expect(bull500BestRunLabel({ ...runs, bestVisits: 1 }, 500)).toBe(
      "1 visit",
    );
  });
});

describe("bull500SeatResult", () => {
  it("projects the folded seat with its unlock rate", () => {
    const seat = {
      participantRef: "p1",
      sideKey: "A",
      total: 520,
      visits: 6,
      dartsThrown: 18,
      bestVisit: 120,
    } as Bull500SeatState;
    expect(bull500SeatResult(seat, [visit([bull, t20, t20])], 500)).toEqual({
      participantRef: "p1",
      sideKey: "A",
      total: 520,
      visits: 6,
      darts: 18,
      bestVisit: 120,
      usefulUnlockRate: "100%",
      runs: null,
      bestRun: null,
    });
  });

  it("carries a timed seat's runs and best run", () => {
    const seat = {
      participantRef: "p1",
      sideKey: "A",
      timed: { run: 3, completed: 2, bestVisits: 7, bestTotal: 540 },
    } as Bull500SeatState;
    expect(bull500SeatResult(seat, [], 500)).toMatchObject({
      runs: 2,
      bestRun: "7 visits",
    });
  });
});
