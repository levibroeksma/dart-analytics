import { describe, expect, it } from "vitest";
import {
  foldSetupFinishState,
  SETUP_FINISH_PATH,
  SetupFinishEngine,
} from "@modules/training/exercises/setup-finish.engine.module";
import { getDartExerciseEngineFactory } from "@modules/training/exercises/dart-engine.registry";
import type { DartObservation } from "@modules/types";

const CONFIG = {};

function dart(
  hitTargetNumber: number | null,
  hitZoneKey: DartObservation["hitZoneKey"],
): DartObservation {
  return { hitTargetNumber, hitZoneKey, locationX: null, locationY: null };
}

const T20 = dart(20, "TREBLE");
const S20 = dart(20, "INNER_SINGLE");
const S19 = dart(19, "INNER_SINGLE");
const D1 = dart(1, "DOUBLE");
const BULLSEYE = dart(25, "INNER_BULL");
const OUTER_BULL = dart(25, "OUTER_BULL");
const MISS = dart(null, "MISS");

/** Setup and finish on D1 to D20. */
const TO_THE_BULL: readonly DartObservation[] = Array.from(
  { length: 20 },
  (_, i) => [T20, S20, dart(i + 1, "DOUBLE")],
).flat();

function play(darts: readonly DartObservation[]): SetupFinishEngine {
  const engine = new SetupFinishEngine(CONFIG);
  darts.forEach((each) => engine.record(each));
  return engine;
}

describe("SetupFinishEngine (Frustration)", () => {
  it("walks D1 to D20, then the bullseye", () => {
    expect(SETUP_FINISH_PATH).toHaveLength(21);
    expect(SETUP_FINISH_PATH.at(-1)).toEqual({ kind: "BULL" });
  });

  it("starts on D1 with nothing thrown", () => {
    expect(play([]).state()).toEqual({
      targetIndex: 0,
      pathLength: 21,
      setupTotal: 0,
      attempts: 0,
      setups: 0,
      cleared: 0,
      finishes: 0,
      dartsInVisit: 0,
      dartsThrown: 0,
      status: "IN_PROGRESS",
    });
  });

  it("keeps the visit open for the finish dart at exactly 80", () => {
    expect(play([T20, S20]).state()).toMatchObject({
      setupTotal: 80,
      dartsInVisit: 2,
      attempts: 0,
    });
  });

  it("closes the visit after two darts at 79", () => {
    const engine = play([T20, S19]);
    expect(engine.state()).toMatchObject({
      targetIndex: 0,
      setupTotal: 0,
      attempts: 1,
      setups: 0,
      dartsInVisit: 0,
    });
    expect(engine.facts().turns[0].completedAt).not.toBeNull();
    engine.record(T20);
    expect(engine.facts().turns.map((turn) => turn.darts.length)).toEqual([
      2, 1,
    ]);
  });

  it("clears the target when setup and finish dart both succeed", () => {
    expect(play([T20, S20, D1]).state()).toMatchObject({
      targetIndex: 1,
      attempts: 1,
      setups: 1,
      cleared: 1,
    });
  });

  it.each([
    ["a miss", MISS],
    ["the target's single", dart(1, "INNER_SINGLE")],
    ["another double", dart(20, "DOUBLE")],
  ])("keeps the target when the finish dart is %s", (_why, finish) => {
    expect(play([T20, S20, finish]).state()).toMatchObject({
      targetIndex: 0,
      attempts: 1,
      setups: 1,
      cleared: 0,
    });
  });

  it("does not clear the target on a setup dart in its double", () => {
    expect(play([D1, T20]).state()).toMatchObject({
      targetIndex: 0,
      cleared: 0,
      attempts: 1,
    });
  });

  it("aims only the finish dart, at the current double", () => {
    const intents = play([...TO_THE_BULL, T20, S20, MISS])
      .facts()
      .turns.map((turn) =>
        turn.darts.map((d) => [d.intendedTargetNumber, d.intendedZoneKey]),
      );
    const none = [null, null];
    expect(intents[0]).toEqual([none, none, [1, "DOUBLE"]]);
    expect(intents[20]).toEqual([none, none, [25, "INNER_BULL"]]);
  });

  it("does not finish on the outer bull", () => {
    expect(play([...TO_THE_BULL, T20, S20, OUTER_BULL]).state()).toMatchObject({
      targetIndex: 20,
      cleared: 20,
      attempts: 21,
      status: "IN_PROGRESS",
    });
  });

  it("completes on the bullseye in a perfect 21 attempts, and undo reopens it", () => {
    const engine = play([...TO_THE_BULL, T20, S20, BULLSEYE]);
    expect(engine.state()).toMatchObject({
      cleared: 21,
      attempts: 21,
      finishes: 1,
      dartsThrown: 63,
      status: "COMPLETE",
    });
    expect(engine.isComplete()).toBe(true);
    expect(() => engine.record(MISS)).toThrow();
    engine.undo();
    expect(engine.isComplete()).toBe(false);
    expect(engine.state()).toMatchObject({ cleared: 20, setupTotal: 80 });
  });

  it("undo reopens a failed setup", () => {
    const engine = play([T20, S19]);
    engine.undo();
    expect(engine.state()).toMatchObject({ attempts: 0, setupTotal: 60 });
  });

  it("leaves a visit open at expiry unjudged, a made setup included", () => {
    const engine = play([T20, S20]);
    engine.expireTimer();
    expect(engine.state()).toMatchObject({
      attempts: 0,
      setups: 0,
      dartsThrown: 2,
      status: "COMPLETE",
    });
  });

  it("refolds the same state from its facts", () => {
    const engine = play([T20, S20, D1, S20, S20, T20]);
    expect(foldSetupFinishState(engine.facts(), CONFIG, false)).toEqual(
      engine.state(),
    );
  });

  it("is registered under SETUP_FINISH_V1", () => {
    expect(getDartExerciseEngineFactory("SETUP_FINISH_V1")).toBeDefined();
  });
});

describe("SetupFinishEngine without the bullseye", () => {
  function playNoBull(darts: readonly DartObservation[]): SetupFinishEngine {
    const engine = new SetupFinishEngine({ bullFinish: false });
    darts.forEach((each) => engine.record(each));
    return engine;
  }

  it("ends the run once D20 is cleared", () => {
    const engine = playNoBull(TO_THE_BULL);
    expect(engine.state()).toMatchObject({
      pathLength: 20,
      cleared: 20,
      finishes: 1,
      status: "COMPLETE",
    });
    expect(engine.isComplete()).toBe(true);
  });

  it("goes on to the bullseye without the setting", () => {
    expect(play(TO_THE_BULL).state()).toMatchObject({
      pathLength: 21,
      targetIndex: 20,
      status: "IN_PROGRESS",
    });
  });

  it.each([{ bullFinish: true }, { other: 1 }])("refuses %o", (config) => {
    expect(() => new SetupFinishEngine(config as never)).toThrow();
  });
});
