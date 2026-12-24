import { describe, expect, it } from "vitest";
import {
  DOUBLE_DOWN_POOL,
  DoubleDownEngine,
  foldDoubleDownState,
} from "@modules/training/exercises/double-down.engine.module";
import { getDartExerciseEngineFactory } from "@modules/training/exercises/dart-engine.registry";
import type { DartObservation } from "@modules/types";

function dart(
  hitTargetNumber: number | null,
  hitZoneKey: DartObservation["hitZoneKey"],
): DartObservation {
  return { hitTargetNumber, hitZoneKey, locationX: null, locationY: null };
}

const CONFIG = { drawSeed: 1 };
const MISS = dart(null, "MISS");
const S1 = dart(1, "OUTER_SINGLE");
/** Two misses at the first outshot, 77: one dart cannot finish it, so the try ends. */
const FAILED_TRY = [MISS, MISS];

/** Darts that check out `outshot` (41 to 80): a single to leave D20 or D10, then the double. */
function checkout(outshot: number): DartObservation[] {
  if (outshot <= 60) {
    return [dart(outshot - 40, "OUTER_SINGLE"), dart(20, "DOUBLE")];
  }
  return [
    dart(20, "OUTER_SINGLE"),
    ...(outshot === 80
      ? [dart(20, "OUTER_SINGLE")]
      : [dart(outshot - 60, "OUTER_SINGLE")]),
    dart(20, "DOUBLE"),
  ];
}

function play(darts: readonly DartObservation[]): DoubleDownEngine {
  const engine = new DoubleDownEngine(CONFIG);
  darts.forEach((each) => engine.record(each));
  return engine;
}

/** The first `count` outshots of a run that checks every one out. */
function outshots(drawSeed: number, count: number): number[] {
  const engine = new DoubleDownEngine({ drawSeed });
  return Array.from({ length: count }, () => {
    const { outshot } = engine.state();
    checkout(outshot).forEach((each) => engine.record(each));
    return outshot;
  });
}

describe("DoubleDownEngine", () => {
  it("draws from the forty outshots 41 to 80", () => {
    expect(DOUBLE_DOWN_POOL).toHaveLength(40);
    expect(DOUBLE_DOWN_POOL[0]).toBe(41);
    expect(DOUBLE_DOWN_POOL.at(-1)).toBe(80);
  });

  it("starts on the first try at a drawn outshot", () => {
    const state = play([]).state();
    expect(DOUBLE_DOWN_POOL).toContain(state.outshot);
    expect(state).toEqual({
      outshot: state.outshot,
      remaining: state.outshot,
      currentTry: 1,
      lastAttempt: null,
      checkouts: 0,
      attempts: 0,
      finishes: 0,
      dartsInVisit: 0,
      dartsThrown: 0,
      status: "IN_PROGRESS",
    });
  });

  it("keeps the outshot after a failed try", () => {
    const { outshot } = play([]).state();
    expect(play(FAILED_TRY).state()).toMatchObject({
      outshot,
      remaining: outshot,
      currentTry: 2,
      attempts: 1,
      checkouts: 0,
      lastAttempt: "FAILED",
    });
  });

  it("draws a new outshot after a checkout, back on the first try", () => {
    const { outshot } = play([]).state();
    const state = play([...FAILED_TRY, ...checkout(outshot)]).state();
    expect(state).toMatchObject({
      currentTry: 1,
      attempts: 2,
      checkouts: 1,
      lastAttempt: "CHECKOUT",
      dartsInVisit: 0,
    });
    expect(state.outshot).not.toBe(outshot);
  });

  it("never draws the outshot just checked out", () => {
    for (let drawSeed = 0; drawSeed < 40; drawSeed++) {
      const drawn = outshots(drawSeed, 25);
      drawn.forEach((outshot, index) => {
        expect(DOUBLE_DOWN_POOL).toContain(outshot);
        expect(outshot).not.toBe(drawn[index + 1]);
      });
    }
  });

  it("is frozen for DOUBLE_DOWN_V1: seed 42 draws the same outshots", () => {
    expect(outshots(42, 5)).toMatchInlineSnapshot(`
      [
        78,
        73,
        79,
        48,
        73,
      ]
    `);
  });

  it("fails a try at once when the remainder is out of reach", () => {
    const { outshot } = play([]).state();
    const engine = play([dart(20, "TREBLE"), dart(20, "TREBLE")]);
    expect(engine.state()).toMatchObject({
      outshot,
      currentTry: 2,
      attempts: 1,
      dartsInVisit: 0,
    });
  });

  it("stores no intent on any dart", () => {
    const [turn] = play([S1, MISS, MISS]).facts().turns;
    expect(turn.darts.every((d) => d.intendedTargetNumber === null)).toBe(true);
  });

  it("does not judge a try still open when the time runs out", () => {
    const engine = play([S1]);
    engine.expireTimer();
    expect(engine.state()).toMatchObject({ status: "COMPLETE", attempts: 0 });
  });

  it("refolds and resumes to the same state from its facts", () => {
    const { outshot } = play([]).state();
    const engine = play([...FAILED_TRY, ...checkout(outshot), MISS]);
    expect(foldDoubleDownState(engine.facts(), CONFIG, false)).toEqual(
      engine.state(),
    );
    const resumed = getDartExerciseEngineFactory("DOUBLE_DOWN_V1")!.create(
      CONFIG,
      engine.facts(),
    );
    expect(resumed).toBeInstanceOf(DoubleDownEngine);
    expect(resumed.state()).toEqual(engine.state());
  });
});
