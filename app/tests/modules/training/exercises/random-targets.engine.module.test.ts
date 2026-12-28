import { describe, expect, it } from "vitest";
import {
  RANDOM_TARGETS_POOL,
  RandomTargetsEngine,
  drawVisitTargets,
  foldRandomTargetsState,
} from "@modules/training/exercises/random-targets.engine.module";
import { getDartExerciseEngineFactory } from "@modules/training/exercises/dart-engine.registry";
import { boardTargetLabel } from "@modules/game/board-progression.module";
import type { DartObservation, RandomTarget } from "@modules/types";

const CONFIG = { drawSeed: 1 };
const HIT_ZONE = {
  SINGLE: "INNER_SINGLE",
  DOUBLE: "DOUBLE",
  TREBLE: "TREBLE",
  OUTER_BULL: "OUTER_BULL",
  BULL: "INNER_BULL",
} as const;

function dart(
  hitTargetNumber: number | null,
  hitZoneKey: DartObservation["hitZoneKey"],
): DartObservation {
  return { hitTargetNumber, hitZoneKey, locationX: null, locationY: null };
}

const MISS = dart(null, "MISS");
const numberOf = (target: RandomTarget) =>
  "number" in target ? target.number : 25;
const at = (target: RandomTarget) =>
  dart(numberOf(target), HIT_ZONE[target.kind]);
const visitHits = (visit: number) => drawVisitTargets(CONFIG, visit).map(at);

/** The first seed whose opening target is `kind`. */
function seedOpeningWith(kind: RandomTarget["kind"]): number {
  let drawSeed = 0;
  while (drawVisitTargets({ drawSeed }, 0)[0].kind !== kind) drawSeed += 1;
  return drawSeed;
}

function play(
  darts: readonly DartObservation[],
  config = CONFIG,
): RandomTargetsEngine {
  const engine = new RandomTargetsEngine(config);
  darts.forEach((each) => engine.record(each));
  return engine;
}

describe("drawVisitTargets", () => {
  it("holds all 62 beds once each", () => {
    const labels = RANDOM_TARGETS_POOL.map(boardTargetLabel);
    expect(labels).toHaveLength(62);
    expect(new Set(labels).size).toBe(62);
  });

  it("replays a stored seed to the same targets", () => {
    const visits = [0, 1, 2].map((visit) =>
      drawVisitTargets(CONFIG, visit).map(boardTargetLabel).join(" "),
    );
    expect(visits).toMatchInlineSnapshot(`
      [
        "T17 S18 D11",
        "T19 S3 T6",
        "T5 D2 D1",
      ]
    `);
  });

  it("never repeats a number in a visit, and brings up every bed", () => {
    const visits = Array.from({ length: 2000 }, (_, visit) =>
      drawVisitTargets(CONFIG, visit),
    );
    expect(
      visits.every((targets) => new Set(targets.map(numberOf)).size === 3),
    ).toBe(true);
    expect(new Set(visits.flat().map(boardTargetLabel)).size).toBe(62);
  });
});

describe("drawVisitTargets with a lowest treble", () => {
  const FROM_T7 = { drawSeed: 1, lowestTreble: 7 };
  const visits = Array.from({ length: 2000 }, (_, visit) =>
    drawVisitTargets(FROM_T7, visit),
  );

  it("brings up every bed but T1 to T6", () => {
    const labels = new Set(visits.flat().map(boardTargetLabel));
    const leftOut = RANDOM_TARGETS_POOL.map(boardTargetLabel).filter(
      (label) => !labels.has(label),
    );
    expect(leftOut).toEqual(["T1", "T2", "T3", "T4", "T5", "T6"]);
  });

  it("never repeats a number in a visit", () => {
    expect(
      visits.every((targets) => new Set(targets.map(numberOf)).size === 3),
    ).toBe(true);
  });

  it("is what the engine aims at and stores", () => {
    const engine = new RandomTargetsEngine(FROM_T7);
    expect(engine.state().targets).toEqual(visits[0]);
    engine.record(at(visits[0][0]));
    expect(engine.state().hits).toBe(1);
  });
});

describe("RandomTargetsEngine", () => {
  it("starts at the first of three drawn targets with nothing counted", () => {
    expect(play([]).state()).toEqual({
      targets: drawVisitTargets(CONFIG, 0),
      targetIndex: 0,
      hits: 0,
      rightNumbers: 0,
      perfectVisits: 0,
      singleHits: 0,
      singleDarts: 0,
      doubleHits: 0,
      doubleDarts: 0,
      trebleHits: 0,
      trebleDarts: 0,
      bullHits: 0,
      bullDarts: 0,
      dartsThrown: 0,
      status: "IN_PROGRESS",
    });
  });

  it("moves to the next target after every dart, hit or miss", () => {
    const [first] = visitHits(0);
    expect(play([MISS]).state()).toMatchObject({ targetIndex: 1, hits: 0 });
    expect(play([first]).state()).toMatchObject({ targetIndex: 1, hits: 1 });
  });

  it("counts a perfect visit and draws the next three targets", () => {
    const engine = play(visitHits(0));
    expect(engine.state()).toMatchObject({
      targets: drawVisitTargets(CONFIG, 1),
      targetIndex: 0,
      hits: 3,
      rightNumbers: 3,
      perfectVisits: 1,
    });
    expect(engine.facts().turns).toHaveLength(1);
  });

  it("does not count three hits over two visits as perfect", () => {
    const [, second, third] = visitHits(0);
    const engine = play([MISS, second, third, visitHits(1)[0]]);
    expect(engine.state()).toMatchObject({ hits: 3, perfectVisits: 0 });
  });

  it.each([
    ["SINGLE", "OUTER_SINGLE", 1],
    ["SINGLE", "INNER_SINGLE", 1],
    ["SINGLE", "TREBLE", 0],
    ["DOUBLE", "DOUBLE", 1],
    ["DOUBLE", "OUTER_SINGLE", 0],
    ["TREBLE", "TREBLE", 1],
    ["TREBLE", "INNER_SINGLE", 0],
    ["OUTER_BULL", "OUTER_BULL", 1],
    ["OUTER_BULL", "INNER_BULL", 0],
    ["BULL", "INNER_BULL", 1],
    ["BULL", "OUTER_BULL", 0],
  ] as const)(
    "at a %s, its number's %s is %i hit and the right number",
    (kind, zone, hits) => {
      const config = { drawSeed: seedOpeningWith(kind) };
      const [target] = drawVisitTargets(config, 0);
      const state = play([dart(numberOf(target), zone)], config).state();
      expect(state).toMatchObject({ hits, rightNumbers: 1 });
      const bed = kind === "OUTER_BULL" ? "bull" : kind.toLowerCase();
      expect(state).toMatchObject({ [`${bed}Hits`]: hits, [`${bed}Darts`]: 1 });
    },
  );

  it.each([
    ["SINGLE", "SINGLE"],
    ["DOUBLE", "DOUBLE"],
    ["TREBLE", "TREBLE"],
    ["OUTER_BULL", "OUTER_BULL"],
    ["BULL", "INNER_BULL"],
  ] as const)("stores a %s target as intent %s", (kind, intendedZoneKey) => {
    const config = { drawSeed: seedOpeningWith(kind) };
    const [turn] = play([MISS], config).facts().turns;
    expect(turn.darts[0]).toMatchObject({
      intendedTargetNumber: numberOf(drawVisitTargets(config, 0)[0]),
      intendedZoneKey,
    });
  });

  it("completes when the time runs out, and keeps an open visit's darts", () => {
    const engine = play([...visitHits(0), MISS]);
    engine.expireTimer();
    expect(engine.state()).toMatchObject({
      status: "COMPLETE",
      hits: 3,
      dartsThrown: 4,
      perfectVisits: 1,
    });
  });

  it("undoes the closing dart back into the same visit", () => {
    const engine = play(visitHits(0));
    engine.undo();
    expect(engine.state()).toMatchObject({
      targets: drawVisitTargets(CONFIG, 0),
      targetIndex: 2,
      hits: 2,
      perfectVisits: 0,
    });
  });

  it("refolds and resumes to the same state from its facts", () => {
    const engine = play([...visitHits(0), MISS]);
    expect(foldRandomTargetsState(engine.facts(), CONFIG, false)).toEqual(
      engine.state(),
    );
    const resumed = getDartExerciseEngineFactory("RANDOM_TARGETS_V1")!.create(
      CONFIG,
      engine.facts(),
    );
    expect(resumed).toBeInstanceOf(RandomTargetsEngine);
    expect(resumed.record(visitHits(1)[1])).toMatchObject({ hits: 4 });
  });
});
