import { describe, expect, it } from "vitest";
import {
  doublesTargetLabel,
  doublesTrainingSeatResult,
} from "@lib/game/doubles-training-results";
import { doublesTrainingResultsTitle } from "@lib/game/doubles-training-results-title";
import type {
  DoublesTrainingResultsSnapshot,
  DoublesTrainingSnapshot,
  SeatFact,
} from "@lib/types";
import type { DoublesTrainingSeatState } from "@modules/types";

const config = {
  mode: "EASY",
  orderMode: "LOW_TO_HIGH",
  targetOrder: [16, 25],
} as unknown as DoublesTrainingSnapshot;

const seat = {
  participantRef: "p1",
  sideKey: "A",
  targetIndex: 1,
  status: "IN_PROGRESS",
  outcomes: [
    { hit: true, hitDartNumber: 1 },
    { hit: true, hitDartNumber: 3 },
    { hit: false, hitDartNumber: null },
  ],
} as unknown as DoublesTrainingSeatState;

describe("doublesTrainingSeatResult", () => {
  it("splits the hits by dart and counts three darts for a miss", () => {
    expect(doublesTrainingSeatResult(config, seat)).toEqual({
      participantRef: "p1",
      sideKey: "A",
      hits: 2,
      on1st: 1,
      on2nd: 0,
      on3rd: 1,
      accuracy: "28.57%",
      misses: 1,
    });
  });

  it("marks a lost seat as game over", () => {
    const lost = { ...seat, status: "LOST" } as DoublesTrainingSeatState;
    expect(doublesTrainingSeatResult(config, lost).gameOver).toBe(true);
  });

  it("reads the double off the session's own order", () => {
    expect(doublesTargetLabel(seat, config)).toBe("BULL");
    expect(doublesTargetLabel({ ...seat, targetIndex: 0 }, config)).toBe("D16");
  });
});

describe("doublesTrainingResultsTitle", () => {
  const SEATS = [
    { participantRef: "p1", sideKey: "A", displayName: "Levi" },
    { participantRef: "p2", sideKey: "B", displayName: "Guest" },
  ] as SeatFact[];
  const title = (
    over: object,
    mode: DoublesTrainingSnapshot["mode"] = "EASY",
  ) =>
    doublesTrainingResultsTitle(
      {
        status: "COMPLETE",
        winningSideKey: null,
        seats: [{}],
        ...over,
      } as unknown as DoublesTrainingResultsSnapshot,
      SEATS,
      mode,
    );

  it("names the winner and why", () => {
    const winningSideKey = "A";
    expect(title({ winningSideKey })).toBe("Levi wins — most doubles hit!");
    expect(title({ winningSideKey }, "HARD")).toBe(
      "Levi wins — first to finish!",
    );
    expect(
      title({ winningSideKey, seats: [{ sideKey: "B", gameOver: true }] }),
    ).toBe("Levi wins — Guest is game over!");
  });

  it("reads a timed run, a tie and a solo end", () => {
    expect(title({ seats: [{ runs: 1, reached: "D4" }] })).toBe(
      "Time — 1 run, on D4",
    );
    expect(title({ status: "TIE" })).toBe("Tie — same doubles hit!");
    expect(title({ seats: [{ gameOver: true }] })).toBe("Game over!");
    expect(title({})).toBe("Session complete");
  });
});
