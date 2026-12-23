import { describe, expect, it } from "vitest";
import {
  MARKS_TO_CLOSE_TARGETS,
  MarksToCloseEngine,
  foldMarksToCloseState,
} from "@modules/training/exercises/marks-to-close.engine.module";
import { getDartExerciseEngineFactory } from "@modules/training/exercises/dart-engine.registry";
import type { DartObservation } from "@modules/types";

const CONFIG = {};

function dart(
  hitTargetNumber: number | null,
  hitZoneKey: DartObservation["hitZoneKey"],
): DartObservation {
  return { hitTargetNumber, hitZoneKey, locationX: null, locationY: null };
}

const MISS = dart(null, "MISS");
const ORDER = [20, 19, 18, 17, 16, 15, 14, 13, 25];

/** A visit at `target` with `hits` darts on it and misses after. */
function visit(target: number, hits: number): DartObservation[] {
  const hit =
    target === 25 ? dart(25, "OUTER_BULL") : dart(target, "OUTER_SINGLE");
  return [0, 1, 2].map((i) => (i < hits ? hit : MISS));
}

function play(darts: DartObservation[]): MarksToCloseEngine {
  const engine = new MarksToCloseEngine(CONFIG);
  darts.forEach((each) => engine.record(each));
  return engine;
}

/** One round of three-hit visits at every target. */
const FULL_ROUND = ORDER.flatMap((target) => visit(target, 3));

describe("MarksToCloseEngine (A1 Routine)", () => {
  it("rotates 20 down to 13, then the bull", () => {
    expect(MARKS_TO_CLOSE_TARGETS).toHaveLength(9);
    expect(MARKS_TO_CLOSE_TARGETS[0]).toEqual({ kind: "NUMBER", number: 20 });
    expect(MARKS_TO_CLOSE_TARGETS[8]).toEqual({ kind: "BULL" });
  });

  it("marks each hit only when two or more darts hit", () => {
    const one = play(visit(20, 1)).state();
    expect(one.marksPerTarget[0]).toBe(0);
    expect(one.hits).toBe(1);
    const two = play(visit(20, 2)).state();
    expect(two.marksPerTarget[0]).toBe(2);
    expect(two.targetIndex).toBe(1);
    expect(play(visit(20, 3)).state().marksPerTarget[0]).toBe(3);
  });

  it("counts any bed of the number, and either bull", () => {
    const state = play([
      dart(20, "TREBLE"),
      dart(20, "DOUBLE"),
      dart(20, "INNER_SINGLE"),
    ]).state();
    expect(state.marksPerTarget[0]).toBe(3);
    const bull = play([
      ...ORDER.slice(0, 8).flatMap(() => [MISS, MISS, MISS]),
      dart(25, "INNER_BULL"),
      dart(25, "OUTER_BULL"),
      MISS,
    ]).state();
    expect(bull.marksPerTarget[8]).toBe(2);
    expect(bull.round).toBe(2);
  });

  it("caps a target at five marks, closes it and skips it next round", () => {
    const engine = play([...FULL_ROUND, ...visit(20, 3)]);
    const state = engine.state();
    expect(state.marksPerTarget[0]).toBe(5);
    expect(state.closed).toBe(1);
    expect(state.targetIndex).toBe(1);
    expect(state.round).toBe(2);
  });

  it("finishes once all nine targets are closed", () => {
    const engine = play([...FULL_ROUND, ...FULL_ROUND]);
    const state = engine.state();
    expect(state.marks).toBe(45);
    expect(state.closed).toBe(9);
    expect(state.finishes).toBe(1);
    expect(state.round).toBe(2);
    expect(state.status).toBe("COMPLETE");
    expect(() => engine.record(MISS)).toThrow();
  });

  it("stores the target's number as intent, with no zone: any bed counts", () => {
    const facts = play(visit(20, 2)).facts();
    expect(facts.turns[0].darts[0].intendedTargetNumber).toBe(20);
    expect(facts.turns[0].darts[0].intendedZoneKey).toBeNull();
  });

  it("aims at 25 once the bull is the target", () => {
    const facts = play(ORDER.flatMap((target) => visit(target, 0))).facts();
    expect(facts.turns[8].darts[0].intendedTargetNumber).toBe(25);
  });

  it("refolds the same state from its facts", () => {
    const engine = play(FULL_ROUND.slice(0, 14));
    expect(foldMarksToCloseState(engine.facts(), CONFIG, false)).toEqual(
      engine.state(),
    );
  });

  it("is registered under MARKS_TO_CLOSE_V1", () => {
    expect(getDartExerciseEngineFactory("MARKS_TO_CLOSE_V1")).toBeDefined();
  });
});
