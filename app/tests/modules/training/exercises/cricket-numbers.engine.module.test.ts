import { describe, expect, it } from "vitest";
import {
  CricketNumbersEngine,
  foldCricketNumbersState,
} from "@modules/training/exercises/cricket-numbers.engine.module";
import { getDartExerciseEngineFactory } from "@modules/training/exercises/dart-engine.registry";
import type { DartObservation } from "@modules/types";

function dart(
  hitTargetNumber: number | null,
  hitZoneKey: DartObservation["hitZoneKey"],
): DartObservation {
  return { hitTargetNumber, hitZoneKey, locationX: null, locationY: null };
}

const S = (number: number) => dart(number, "OUTER_SINGLE");
const D = (number: number) => dart(number, "DOUBLE");
const T = (number: number) => dart(number, "TREBLE");
const MISS = dart(null, "MISS");
const OUTER = dart(25, "OUTER_BULL");
const BULL = dart(25, "INNER_BULL");
const TO_THE_BULL = [20, 19, 18, 17, 16, 15].map(T);

function play(darts: readonly DartObservation[]): CricketNumbersEngine {
  const engine = new CricketNumbersEngine({});
  darts.forEach((each) => engine.record(each));
  return engine;
}

const intents = (engine: CricketNumbersEngine) =>
  engine
    .facts()
    .turns.flatMap(({ darts }) => darts.map((d) => d.intendedTargetNumber));

describe("CricketNumbersEngine", () => {
  it("starts at the 20 with nothing scored", () => {
    expect(play([]).state()).toEqual({
      targetIndex: 0,
      targetMarks: 0,
      marks: 0,
      closed: 0,
      laps: 0,
      hits: 0,
      dartsThrown: 0,
      status: "IN_PROGRESS",
    });
  });

  it.each([
    ["one mark for either single", [S(20), dart(20, "INNER_SINGLE")], 2],
    ["two marks for a double", [D(20)], 2],
    ["nothing for another number or a miss", [T(19), MISS], 0],
  ])("scores %s", (_case, darts, targetMarks) => {
    expect(play(darts).state()).toMatchObject({ targetIndex: 0, targetMarks });
  });

  it("moves on inside the visit and drops marks past the third", () => {
    const engine = play([D(20), T(20), S(19)]);
    expect(engine.state()).toMatchObject({
      targetIndex: 1,
      targetMarks: 1,
      marks: 4,
      closed: 1,
      hits: 3,
    });
    expect(intents(engine)).toEqual([20, 20, 19]);
    expect(engine.facts().turns).toHaveLength(1);
  });

  it("counts the outer bull once and the bullseye twice", () => {
    expect(play([...TO_THE_BULL, OUTER]).state().targetMarks).toBe(1);
    expect(play([...TO_THE_BULL, BULL]).state().targetMarks).toBe(2);
  });

  it("starts a new lap at the 20 once the bull closes", () => {
    const engine = play([...TO_THE_BULL, BULL, BULL, S(20)]);
    expect(engine.state()).toMatchObject({
      laps: 1,
      targetIndex: 0,
      targetMarks: 1,
      closed: 7,
      marks: 22,
      status: "IN_PROGRESS",
    });
    expect(intents(engine).slice(-3)).toEqual([25, 25, 20]);
  });

  it("names the number but no zone as each dart's intent", () => {
    const [turn] = play([S(20), MISS, T(20)]).facts().turns;
    expect(turn.darts.every((d) => d.intendedZoneKey === null)).toBe(true);
  });

  it("completes when the time runs out, and keeps what was thrown", () => {
    const engine = play([T(20), S(19)]);
    engine.expireTimer();
    expect(engine.state()).toMatchObject({ status: "COMPLETE", closed: 1 });
  });

  it("undoes a closing dart back onto its number", () => {
    const engine = play([D(20), S(20)]);
    engine.undo();
    expect(engine.state()).toMatchObject({ targetIndex: 0, targetMarks: 2 });
  });

  it("refolds and resumes to the same state from its facts", () => {
    const engine = play([...TO_THE_BULL, BULL, OUTER, D(20)]);
    expect(foldCricketNumbersState(engine.facts(), {}, false)).toEqual(
      engine.state(),
    );
    const resumed = getDartExerciseEngineFactory("CRICKET_NUMBERS_V1")!.create(
      {},
      engine.facts(),
    );
    expect(resumed).toBeInstanceOf(CricketNumbersEngine);
    expect(resumed.record(S(20))).toMatchObject({ targetIndex: 1, laps: 1 });
  });
});
