import { describe, expect, it } from "vitest";
import {
  DOUBLES_COUNTDOWN_PATH,
  DOUBLES_COUNTDOWN_START,
  DoublesCountdownEngine,
  foldDoublesCountdownState,
} from "@modules/training/exercises/doubles-countdown.engine.module";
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
const BULL = dart(25, "INNER_BULL");
const OUTER = dart(25, "OUTER_BULL");

function play(darts: DartObservation[]): DoublesCountdownEngine {
  const engine = new DoublesCountdownEngine(CONFIG);
  darts.forEach((each) => engine.record(each));
  return engine;
}

/** One hit on each of D1 to D20, then a bullseye: 420 - 420 - 50. */
const ONE_HIT_EACH = DOUBLES_COUNTDOWN_PATH.flatMap((_, index) =>
  index < 20 ? [dart(index + 1, "DOUBLE"), MISS, MISS] : [BULL, MISS, MISS],
);

describe("DoublesCountdownEngine (420)", () => {
  it("starts at 420 on D1 with nothing thrown", () => {
    const state = new DoublesCountdownEngine(CONFIG).state();
    expect(DOUBLES_COUNTDOWN_START).toBe(420);
    expect(DOUBLES_COUNTDOWN_PATH).toHaveLength(21);
    expect(state).toMatchObject({
      currentTarget: { kind: "DOUBLE", number: 1 },
      targetIndex: 0,
      remaining: 420,
      rounds: 0,
      finishes: 0,
      hits: 0,
      dartsThrown: 0,
      status: "IN_PROGRESS",
    });
  });

  it("subtracts each hit's board score and moves on after three darts, hit or not", () => {
    const state = play([
      dart(1, "DOUBLE"),
      dart(1, "DOUBLE"),
      dart(1, "SINGLE"),
      MISS,
      MISS,
      MISS,
    ]).state();
    expect(state.remaining).toBe(416);
    expect(state.hits).toBe(2);
    expect(state.rounds).toBe(2);
    expect(state.currentTarget).toEqual({ kind: "DOUBLE", number: 3 });
  });

  it("counts only the round's double, not another number's", () => {
    const state = play([dart(20, "DOUBLE"), dart(2, "DOUBLE")]).state();
    expect(state.remaining).toBe(420);
    expect(state.hits).toBe(0);
  });

  it("counts only the bullseye in round 21, and finishes after it", () => {
    const engine = play(ONE_HIT_EACH.slice(0, -3));
    [OUTER, BULL, MISS].forEach((each) => engine.record(each));
    const state = engine.state();
    expect(state.remaining).toBe(-50);
    expect(state.rounds).toBe(21);
    expect(state.finishes).toBe(1);
    expect(state.status).toBe("COMPLETE");
    expect(() => engine.record(BULL)).toThrow();
  });

  it("goes below zero with more hits; a perfect run ends at -990", () => {
    const perfect = DOUBLES_COUNTDOWN_PATH.flatMap((_, index) =>
      index < 20
        ? [0, 1, 2].map(() => dart(index + 1, "DOUBLE"))
        : [BULL, BULL, BULL],
    );
    expect(play(perfect).state().remaining).toBe(-990);
    expect(play(ONE_HIT_EACH).state().remaining).toBe(-50);
  });

  it("stores each dart's intent: the round's double, then the bullseye", () => {
    const engine = play(ONE_HIT_EACH);
    const intents = engine
      .facts()
      .turns.map((turn) => [
        turn.darts[0].intendedTargetNumber,
        turn.darts[0].intendedZoneKey,
      ]);
    expect(intents[0]).toEqual([1, "DOUBLE"]);
    expect(intents[19]).toEqual([20, "DOUBLE"]);
    expect(intents[20]).toEqual([25, "INNER_BULL"]);
  });

  it("refolds the same state from its facts", () => {
    const engine = play(ONE_HIT_EACH.slice(0, 10));
    expect(foldDoublesCountdownState(engine.facts(), CONFIG, false)).toEqual(
      engine.state(),
    );
  });

  it("is registered under DOUBLES_COUNTDOWN_V1", () => {
    expect(getDartExerciseEngineFactory("DOUBLES_COUNTDOWN_V1")).toBeDefined();
  });
});
