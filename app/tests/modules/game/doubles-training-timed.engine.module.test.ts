import { describe, it, expect } from "vitest";
import {
  bestDoublesRun,
  doublesRuns,
  doublesTrainingV3EngineFactory,
  foldDoublesTrainingState,
} from "@modules/game/doubles-training.engine.module";
import { getEngineFactory } from "@modules/game/engine.registry";
import type { DoublesTrainingEngine } from "@modules/game/doubles-training.engine.module";
import type { DartObservation, DoublesVisitOutcome } from "@modules/types";
import type { DoublesTrainingSnapshot, Seated } from "@lib/types";

const SHORT_OF_BULL = Array.from({ length: 20 }, (_, i) => i + 1);

function configFor(
  mode: DoublesTrainingSnapshot["mode"],
): Seated<DoublesTrainingSnapshot> {
  return {
    mode,
    orderMode: "LOW_TO_HIGH",
    targetOrder: [...SHORT_OF_BULL, 25],
    durationType: "MINUTES",
    durationValue: 10,
    seats: [
      {
        participantRef: "participant-1",
        displayName: "Player",
        sideKey: "A",
        participantTypeKey: "PLAYER",
      },
    ],
  };
}

function timed(mode: DoublesTrainingSnapshot["mode"]): DoublesTrainingEngine {
  return doublesTrainingV3EngineFactory.create(
    configFor(mode),
  ) as DoublesTrainingEngine;
}

const MISS: DartObservation = {
  hitTargetNumber: null,
  hitZoneKey: "MISS",
  locationX: null,
  locationY: null,
};

function hitOn(targetIndex: number): DartObservation {
  return targetIndex === 20
    ? { ...MISS, hitTargetNumber: 25, hitZoneKey: "INNER_BULL" }
    : { ...MISS, hitTargetNumber: targetIndex + 1, hitZoneKey: "DOUBLE" };
}

const seatOf = (engine: DoublesTrainingEngine) => engine.state().seats[0];

function missVisit(engine: DoublesTrainingEngine): void {
  for (let dart = 0; dart < 3; dart++) engine.record(MISS);
}

/** Plays one full run in which every target takes one dart. */
function cleanRun(engine: DoublesTrainingEngine): void {
  for (let index = 0; index <= 20; index++) engine.record(hitOn(index));
}

describe("DOUBLES_TRAINING_V3", () => {
  it("is registered under its own key", () => {
    expect(getEngineFactory("DOUBLES_TRAINING_V3")).toBe(
      doublesTrainingV3EngineFactory,
    );
  });

  it("starts the next run on the first double once the bullseye is hit", () => {
    const engine = timed("HARD");
    cleanRun(engine);
    expect(seatOf(engine)).toMatchObject({
      targetIndex: 0,
      status: "IN_PROGRESS",
    });
    expect(engine.isComplete()).toBe(false);
    engine.record(hitOn(0));
    expect(seatOf(engine).targetIndex).toBe(1);
  });

  it("on Hard, keeps the seat on a missed target, the bullseye included", () => {
    const engine = timed("HARD");
    missVisit(engine);
    expect(seatOf(engine).targetIndex).toBe(0);
    for (let index = 0; index < 20; index++) engine.record(hitOn(index));
    missVisit(engine);
    expect(seatOf(engine).targetIndex).toBe(20);
  });

  it("on Easy, a missed bullseye ends the run too", () => {
    const engine = timed("EASY");
    for (let visit = 0; visit < 21; visit++) missVisit(engine);
    expect(seatOf(engine)).toMatchObject({
      targetIndex: 0,
      status: "IN_PROGRESS",
    });
  });

  it("completes at once when the time runs out between visits", () => {
    const engine = timed("HARD");
    engine.record(hitOn(0));
    engine.expireTimer();
    expect(engine.isComplete()).toBe(true);
    expect(() => engine.record(hitOn(1))).toThrow("session is complete");
  });

  it("plays an open visit out after the time runs out", () => {
    const engine = timed("HARD");
    engine.record(MISS);
    engine.expireTimer();
    expect(engine.isComplete()).toBe(false);
    expect(engine.wouldComplete(MISS)).toBe(false);
    expect(engine.wouldComplete(hitOn(0))).toBe(true);
    engine.record(MISS);
    expect(engine.wouldComplete(MISS)).toBe(true);
    engine.record(MISS);
    expect(engine.isComplete()).toBe(true);
  });

  it("no dart completes a session that still has time", () => {
    const engine = timed("HARD");
    for (let index = 0; index < 20; index++) engine.record(hitOn(index));
    expect(engine.wouldComplete(hitOn(20))).toBe(false);
  });

  it("undoes back across the end of a run and refolds from its facts", () => {
    const engine = timed("HARD");
    cleanRun(engine);
    engine.undo();
    expect(seatOf(engine).targetIndex).toBe(20);
    engine.record(hitOn(20));
    expect(
      foldDoublesTrainingState(engine.facts(), configFor("HARD"), false),
    ).toEqual(engine.state());
  });
});

describe("doublesRuns", () => {
  function outcomesOf(engine: DoublesTrainingEngine): DoublesVisitOutcome[] {
    return seatOf(engine).outcomes;
  }

  it("counts each completed Hard run's darts and leaves the open run out", () => {
    const engine = timed("HARD");
    missVisit(engine);
    cleanRun(engine);
    cleanRun(engine);
    engine.record(hitOn(0));
    const runs = doublesRuns(outcomesOf(engine), "HARD");
    expect(runs).toEqual([
      { darts: 24, hits: 21 },
      { darts: 21, hits: 21 },
    ]);
    expect(bestDoublesRun(runs, "HARD")).toBe(runs[1]);
  });

  it("closes an Easy run on a missed bullseye, and ranks runs by doubles hit", () => {
    const engine = timed("EASY");
    for (let visit = 0; visit < 21; visit++) missVisit(engine);
    engine.record(hitOn(0));
    for (let visit = 0; visit < 20; visit++) missVisit(engine);
    const runs = doublesRuns(outcomesOf(engine), "EASY");
    expect(runs).toEqual([
      { darts: 63, hits: 0 },
      { darts: 61, hits: 1 },
    ]);
    expect(bestDoublesRun(runs, "EASY")).toBe(runs[1]);
  });

  it("has no best run before one is completed, and keeps the first of two equal ones", () => {
    expect(bestDoublesRun([], "HARD")).toBeNull();
    const equal = [
      { darts: 30, hits: 21 },
      { darts: 30, hits: 21 },
    ];
    expect(bestDoublesRun(equal, "HARD")).toBe(equal[0]);
  });
});
