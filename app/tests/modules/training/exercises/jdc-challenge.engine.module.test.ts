import { describe, expect, it } from "vitest";
import {
  JDC_CHALLENGE_TARGETS,
  JDC_CHALLENGE_VISITS,
  JdcChallengeEngine,
  foldJdcChallengeState,
} from "@modules/training/exercises/jdc-challenge.engine.module";
import { getDartExerciseEngineFactory } from "@modules/training/exercises/dart-engine.registry";
import { boardTargetLabel } from "@modules/game/board-progression.module";
import type { DartObservation } from "@modules/types";

const CONFIG = {};

function dart(
  hitTargetNumber: number | null,
  hitZoneKey: DartObservation["hitZoneKey"],
): DartObservation {
  return { hitTargetNumber, hitZoneKey, locationX: null, locationY: null };
}

const S = (number: number) => dart(number, "OUTER_SINGLE");
const D = (number: number) => dart(number, "DOUBLE");
const T = (number: number) => dart(number, "TREBLE");
const BULLSEYE = dart(25, "INNER_BULL");
const OUTER_BULL = dart(25, "OUTER_BULL");
const MISS = dart(null, "MISS");

const misses = (count: number) => Array.from({ length: count }, () => MISS);

/** Darts before the doubles part, and before the second Shanghai part. */
const TO_DOUBLES = 18;
const TO_HIGH_NUMBERS = 39;
const RUN_DARTS = 57;

function play(darts: readonly DartObservation[]): JdcChallengeEngine {
  const engine = new JdcChallengeEngine(CONFIG);
  darts.forEach((each) => engine.record(each));
  return engine;
}

/** A perfect run: a Shanghai on every number, every double and the bullseye. */
const PERFECT = JDC_CHALLENGE_VISITS.flatMap((visit) =>
  visit.map((target, slot) => {
    if (target.kind === "BULL") return BULLSEYE;
    if (target.kind === "DOUBLE") return D(target.number);
    return [S, D, T][slot]("number" in target ? target.number : 0);
  }),
);

const LABELS = [
  ...["10", "11", "12", "13", "14", "15"],
  ...Array.from({ length: 20 }, (_, index) => `D${index + 1}`),
  ...["BULL", "15", "16", "17", "18", "19", "20"],
];

const START = {
  targetIndex: 0,
  currentTarget: { kind: "NUMBER", number: 10 },
  total: 0,
  lowNumbers: 0,
  doubles: 0,
  highNumbers: 0,
  shanghais: 0,
  doublesHit: 0,
  doublesThrown: 0,
  finishes: 0,
  dartsThrown: 0,
  status: "IN_PROGRESS",
};

describe("JdcChallengeEngine", () => {
  it("walks 33 targets in 19 visits of three darts", () => {
    expect(JDC_CHALLENGE_TARGETS.map(boardTargetLabel)).toEqual(LABELS);
    expect(JDC_CHALLENGE_VISITS).toHaveLength(19);
    expect(JDC_CHALLENGE_VISITS.every((visit) => visit.length === 3)).toBe(
      true,
    );
  });

  it("starts on 10 with nothing scored", () => {
    expect(play([]).state()).toEqual(START);
  });

  it.each([
    ["board value in any ring", [S(10), T(10), MISS], 40, 0],
    ["nothing off the number", [T(20), S(11), BULLSEYE], 0, 0],
    ["100 extra for a Shanghai in any order", [T(10), S(10), D(10)], 160, 1],
    ["no bonus for two rings", [D(10), D(10), T(10)], 70, 0],
  ])("a Shanghai visit pays %s", (_name, darts, total, shanghais) => {
    expect(play(darts).state()).toMatchObject({
      total,
      lowNumbers: total,
      shanghais,
      currentTarget: { kind: "NUMBER", number: 11 },
    });
  });

  it("does not carry a Shanghai across two visits", () => {
    expect(play([MISS, S(10), D(10), T(11)]).state().shanghais).toBe(0);
  });

  it("gives each double one dart worth 50, hit or miss", () => {
    const run = play([...misses(TO_DOUBLES), D(1), S(2), D(3), D(3)]);
    expect(run.state()).toMatchObject({
      doubles: 100,
      total: 100,
      doublesHit: 2,
      doublesThrown: 4,
      currentTarget: { kind: "DOUBLE", number: 5 },
    });
  });

  it.each([
    ["100 for the bullseye", BULLSEYE, 100],
    ["nothing for the outer bull", OUTER_BULL, 0],
  ])("pays %s, then moves to the second 15", (_name, bull, doubles) => {
    const run = play([...misses(TO_HIGH_NUMBERS - 1), bull, S(15)]);
    expect(run.state()).toMatchObject({
      doubles,
      lowNumbers: 0,
      highNumbers: 15,
      targetIndex: 27,
    });
  });

  it("scores 3380 for a perfect run and completes on the last dart", () => {
    const engine = play(PERFECT);
    expect(engine.state()).toMatchObject({
      total: 3380,
      lowNumbers: 1050,
      doubles: 1100,
      highNumbers: 1230,
      shanghais: 12,
      doublesHit: 21,
      dartsThrown: RUN_DARTS,
      finishes: 1,
      status: "COMPLETE",
    });
    expect(() => engine.record(MISS)).toThrow();
    engine.undo();
    expect(engine.isComplete()).toBe(false);
    expect(engine.state()).toMatchObject({ total: 3220, shanghais: 11 });
  });

  it("logs visits of three and stores each dart's own target", () => {
    const turns = play(PERFECT).facts().turns;
    expect(turns.map((turn) => turn.darts.length)).toEqual(
      Array.from({ length: 19 }, () => 3),
    );
    const intents = [0, 6, 12].map((visit) =>
      turns[visit].darts.map((d) => [
        d.intendedTargetNumber,
        d.intendedZoneKey,
      ]),
    );
    expect(intents).toEqual([
      [10, 10, 10].map((n) => [n, null]),
      [1, 2, 3].map((n) => [n, "DOUBLE"]),
      [
        [19, "DOUBLE"],
        [20, "DOUBLE"],
        [25, "INNER_BULL"],
      ],
    ]);
  });

  it("keeps the darts of a visit open at expiry, without finishing", () => {
    const engine = play([S(10), D(10)]);
    engine.expireTimer();
    expect(engine.state()).toMatchObject({
      total: 30,
      finishes: 0,
      status: "COMPLETE",
    });
  });

  it("refolds the same state from its facts, under its registered key", () => {
    const engine = play(PERFECT.slice(0, 41));
    expect(foldJdcChallengeState(engine.facts(), CONFIG, false)).toEqual(
      engine.state(),
    );
    expect(getDartExerciseEngineFactory("JDC_CHALLENGE_V1")).toBeDefined();
  });
});
