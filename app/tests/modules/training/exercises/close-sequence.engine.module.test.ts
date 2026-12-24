import { describe, expect, it } from "vitest";
import {
  CLOSE_SEQUENCE_PATH,
  CloseSequenceEngine,
  foldCloseSequenceState,
} from "@modules/training/exercises/close-sequence.engine.module";
import { getDartExerciseEngineFactory } from "@modules/training/exercises/dart-engine.registry";
import { boardTargetLabel } from "@modules/game/board-progression.module";
import type { BoardTarget, DartObservation } from "@modules/types";

const CONFIG = {};

function dart(
  hitTargetNumber: number | null,
  hitZoneKey: DartObservation["hitZoneKey"],
): DartObservation {
  return { hitTargetNumber, hitZoneKey, locationX: null, locationY: null };
}

const T20 = dart(20, "TREBLE");
const S20 = dart(20, "OUTER_SINGLE");
const D20 = dart(20, "DOUBLE");
const MISS = dart(null, "MISS");
const OUTER_BULL = dart(25, "OUTER_BULL");

function hitOn(target: BoardTarget): DartObservation {
  if (target.kind === "BULL") return dart(25, "INNER_BULL");
  return dart(target.number, target.kind === "TREBLE" ? "TREBLE" : "DOUBLE");
}

/** Three hits on every target. */
const PERFECT = CLOSE_SEQUENCE_PATH.flatMap((target) =>
  Array.from({ length: 3 }, () => hitOn(target)),
);

const LABELS =
  "T20 D20 T20 D18 T20 T19 T20 D16 T20 T18 T20 D12 T20 D10 T20 T17 T20 D8 T20 BULL";

const START = {
  currentTarget: { kind: "TREBLE", number: 20 },
  targetIndex: 0,
  targetHits: 0,
  closed: 0,
  hits: 0,
  finishes: 0,
  dartsThrown: 0,
  status: "IN_PROGRESS",
};

function play(darts: readonly DartObservation[]): CloseSequenceEngine {
  const engine = new CloseSequenceEngine(CONFIG);
  darts.forEach((each) => engine.record(each));
  return engine;
}

describe("CloseSequenceEngine", () => {
  it("walks twenty targets, T20 on every odd step", () => {
    expect(CLOSE_SEQUENCE_PATH.map(boardTargetLabel).join(" ")).toBe(LABELS);
  });

  it("starts on T20 with nothing closed", () => {
    expect(play([]).state()).toEqual(START);
  });

  it.each([
    ["two hits close", [T20, S20, T20], 1, 0],
    ["three hits close one target only", [T20, T20, T20], 1, 0],
    ["one early hit stays and is not carried", [T20, S20, MISS], 0, 0],
    ["a lone last-dart hit is carried", [S20, MISS, T20], 0, 1],
    ["no hit stays", [S20, D20, MISS], 0, 0],
  ])("%s", (_name, darts, closed, targetHits) => {
    expect(play(darts).state()).toMatchObject({
      closed,
      targetIndex: closed,
      targetHits,
    });
  });

  it("does not move to the next target before the visit is over", () => {
    expect(play([T20, T20]).state()).toMatchObject({
      closed: 0,
      targetHits: 2,
      currentTarget: { kind: "TREBLE", number: 20 },
    });
  });
});

describe("CloseSequenceEngine burn dart", () => {
  const CARRIED = [MISS, MISS, T20];

  it("closes when the next visit's first dart also hits", () => {
    const run = play([...CARRIED, T20]);
    expect(run.state()).toMatchObject({ closed: 0, targetHits: 2 });
    [MISS, MISS].forEach((each) => run.record(each));
    expect(run.state()).toMatchObject({ closed: 1, targetHits: 0 });
  });

  it("drops the carried hit when that dart misses", () => {
    const run = play([...CARRIED, MISS]);
    expect(run.state().targetHits).toBe(0);
    [T20, MISS].forEach((each) => run.record(each));
    expect(run.state()).toMatchObject({ closed: 0, targetHits: 0 });
  });

  it("still closes on two hits after a first miss, and carries again", () => {
    expect(play([...CARRIED, MISS, T20, T20]).state().closed).toBe(1);
    expect(play([...CARRIED, MISS, MISS, T20]).state().targetHits).toBe(1);
  });

  it("never carries a hit past a closed target", () => {
    expect(play([T20, MISS, T20, D20, MISS, MISS]).state()).toMatchObject({
      closed: 1,
      targetHits: 0,
    });
  });
});

describe("CloseSequenceEngine run", () => {
  it("finishes a perfect run in 60 darts, and undo reopens it", () => {
    const engine = play(PERFECT);
    expect(engine.state()).toMatchObject({
      closed: 20,
      finishes: 1,
      hits: 60,
      dartsThrown: 60,
      status: "COMPLETE",
    });
    expect(() => engine.record(MISS)).toThrow();
    engine.undo();
    expect(engine.isComplete()).toBe(false);
    expect(engine.state()).toMatchObject({ closed: 19, targetHits: 2 });
  });

  it("closes the bullseye on the inner bull only", () => {
    const run = play([...PERFECT.slice(0, 57), OUTER_BULL, OUTER_BULL]);
    expect(run.state()).toMatchObject({ targetHits: 0, finishes: 0 });
  });

  it("stores each dart's bed as its intent, three darts to a turn", () => {
    const turns = play(PERFECT).facts().turns;
    expect(turns.every((turn) => turn.darts.length === 3)).toBe(true);
    const intents = [0, 1, 5, 19].map((visit) => [
      turns[visit].darts[2].intendedTargetNumber,
      turns[visit].darts[2].intendedZoneKey,
    ]);
    expect(intents).toEqual([
      [20, "TREBLE"],
      [20, "DOUBLE"],
      [19, "TREBLE"],
      [25, "INNER_BULL"],
    ]);
  });

  it("keeps darts and closed targets at expiry, without finishing", () => {
    const engine = play(PERFECT.slice(0, 7));
    engine.expireTimer();
    expect(engine.state()).toMatchObject({
      closed: 2,
      dartsThrown: 7,
      finishes: 0,
      status: "COMPLETE",
    });
  });

  it("refolds the same state from its facts, under its registered key", () => {
    const engine = play([MISS, MISS, T20, T20, S20]);
    expect(foldCloseSequenceState(engine.facts(), CONFIG, false)).toEqual(
      engine.state(),
    );
    expect(getDartExerciseEngineFactory("CLOSE_SEQUENCE_V1")).toBeDefined();
  });
});
