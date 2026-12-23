import { describe, expect, it } from "vitest";
import {
  BullRunEngine,
  foldBullRunState,
} from "@modules/training/exercises/bull-run.engine.module";
import { getDartExerciseEngineFactory } from "@modules/training/exercises/dart-engine.registry";
import type { DartObservation } from "@modules/types";

const CONFIG = {};

function dart(
  hitTargetNumber: number | null,
  hitZoneKey: DartObservation["hitZoneKey"],
): DartObservation {
  return { hitTargetNumber, hitZoneKey, locationX: null, locationY: null };
}

const BULLSEYE = dart(25, "INNER_BULL");
const OUTER = dart(25, "OUTER_BULL");
const MISS = dart(null, "MISS");

function play(darts: DartObservation[]): BullRunEngine {
  const engine = new BullRunEngine(CONFIG);
  darts.forEach((each) => engine.record(each));
  return engine;
}

const bullseyes = (count: number) =>
  Array.from({ length: count }, () => BULLSEYE);

describe("BullRunEngine (Bullseye 500)", () => {
  it("adds 25 for the outer bull and 50 for the bullseye, across visits", () => {
    const state = play([OUTER, BULLSEYE, OUTER, BULLSEYE]).state();
    expect(state).toEqual({
      total: 150,
      bestTotal: 150,
      resets: 0,
      finishes: 0,
      hits: 4,
      bullseyes: 2,
      dartsThrown: 4,
      status: "IN_PROGRESS",
    });
  });

  it.each([
    ["off the board", MISS],
    ["on a number", dart(20, "TREBLE")],
  ])("resets the total on a dart %s and keeps the best", (_where, off) => {
    const state = play([BULLSEYE, OUTER, off, OUTER]).state();
    expect(state.total).toBe(25);
    expect(state.bestTotal).toBe(75);
    expect(state.resets).toBe(1);
  });

  it("counts no reset for a miss at 0", () => {
    expect(play([MISS, MISS, OUTER, MISS, MISS]).state().resets).toBe(1);
  });

  it("finishes on exactly 500, closing the visit mid-way", () => {
    const engine = play(bullseyes(10));
    expect(engine.state()).toMatchObject({
      total: 500,
      finishes: 1,
      status: "COMPLETE",
    });
    expect(engine.isComplete()).toBe(true);
    expect(engine.facts().turns.at(-1)?.darts).toHaveLength(1);
    expect(engine.facts().turns.at(-1)?.completedAt).not.toBeNull();
    expect(() => engine.record(MISS)).toThrow();
  });

  it("finishes on a total that passes 500", () => {
    const state = play([OUTER, ...bullseyes(10)]).state();
    expect(state.total).toBe(525);
    expect(state.finishes).toBe(1);
  });

  it("undo takes back the finishing dart and reopens the visit", () => {
    const engine = play(bullseyes(10));
    engine.undo();
    expect(engine.state()).toMatchObject({ total: 450, finishes: 0 });
    expect(engine.isComplete()).toBe(false);
  });

  it("completes unfinished when the timer expires", () => {
    const engine = play([OUTER]);
    engine.expireTimer();
    expect(engine.state()).toMatchObject({ finishes: 0, status: "COMPLETE" });
  });

  it("aims every dart at the bullseye", () => {
    const [turn] = play([OUTER, MISS]).facts().turns;
    turn.darts.forEach((thrown) =>
      expect(thrown).toMatchObject({
        intendedTargetNumber: 25,
        intendedZoneKey: "INNER_BULL",
      }),
    );
  });

  it("refolds the same state from its facts", () => {
    const engine = play([BULLSEYE, MISS, OUTER, OUTER]);
    expect(foldBullRunState(engine.facts(), CONFIG, false)).toEqual(
      engine.state(),
    );
  });

  it("is registered under BULL_RUN_V1", () => {
    expect(getDartExerciseEngineFactory("BULL_RUN_V1")).toBeDefined();
  });
});
