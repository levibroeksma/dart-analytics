import { describe, expect, it } from "vitest";
import {
  scoreTrainingEngineFactory,
  scoreTrainingV2EngineFactory,
} from "@modules/game/score-training.engine.module";
import {
  scoreTrainingPointTurns,
  scoreTrainingSeatPoints,
} from "@modules/game/score-training-rules.module";
import { getEngineFactory } from "@modules/game/engine.registry";
import type { DartObservation, DartZoneKey } from "@modules/types";
import type {
  ScoreTrainingV2Snapshot,
  ScoreTrainingVariant,
  Seated,
} from "@lib/types";
import { located } from "./support/checkout-observations";

const seat = (participantRef: string, sideKey: string) => ({
  participantRef,
  displayName: participantRef,
  sideKey,
  participantTypeKey: "PLAYER" as const,
});

const SOLO = [seat("p1", "A")];
const DUEL = [seat("p1", "A"), seat("p2", "B")];

function config(
  variant: ScoreTrainingVariant,
  overrides: Partial<Seated<ScoreTrainingV2Snapshot>> = {},
): Seated<ScoreTrainingV2Snapshot> {
  return {
    durationType: "ROUNDS",
    durationValue: 10,
    maxDartsPerTurn: 3,
    maxVisitScore: 180,
    variant,
    targetScore: null,
    seats: SOLO,
    ...overrides,
  };
}

function dart(number: number | null, zone: DartZoneKey): DartObservation {
  return located({
    hitTargetNumber: number,
    hitZoneKey: zone,
    locationX: null,
    locationY: null,
  });
}

const MISS = dart(null, "MISS");
const S1 = dart(1, "OUTER_SINGLE");
const S20 = dart(20, "OUTER_SINGLE");
const INNER_20 = dart(20, "INNER_SINGLE");
const D20 = dart(20, "DOUBLE");
const T20 = dart(20, "TREBLE");
const BULL_25 = dart(25, "OUTER_BULL");
const BULL_50 = dart(25, "INNER_BULL");

function play(
  engineConfig: Seated<ScoreTrainingV2Snapshot>,
  inputs: readonly (DartObservation | number)[],
) {
  const engine = scoreTrainingV2EngineFactory.create(engineConfig);
  for (const input of inputs) {
    engine.record(input);
  }
  return engine;
}

const total = (engine: ReturnType<typeof play>, index = 0) =>
  engine.state().seats[index].totalScore;

describe("scoreTrainingV2EngineFactory", () => {
  it("registers itself under SCORE_TRAINING_V2", () => {
    expect(getEngineFactory("SCORE_TRAINING_V2")).toBe(
      scoreTrainingV2EngineFactory,
    );
    expect(
      scoreTrainingV2EngineFactory.create(config("STANDARD")).rulesetVersionKey,
    ).toBe("SCORE_TRAINING_V2");
  });

  it("plays the defaults exactly as V1 on the same inputs", () => {
    const inputs = [T20, S20, MISS, 45, BULL_25, INNER_20];
    const v2 = play(config("STANDARD"), inputs);
    const v1 = scoreTrainingEngineFactory.create(config("STANDARD"));
    inputs.forEach((input) => v1.record(input));
    expect(v2.state()).toEqual(v1.state());
    expect(total(v2)).toBe(170);
  });
});

describe("Big Bull", () => {
  it.each([
    ["inner single", INNER_20, 50],
    ["outer bull", BULL_25, 50],
    ["inner bull", BULL_50, 70],
    ["treble 20", T20, 60],
    ["double 20", D20, 40],
    ["outer single 20", S20, 20],
    ["miss", MISS, 0],
  ])("scores an %s", (_label, thrown, points) => {
    expect(total(play(config("BIG_BULL"), [thrown]))).toBe(points);
  });

  it("scores three inner bulls 210 while the turn stores the board's 150", () => {
    const engine = play(config("BIG_BULL"), [BULL_50, BULL_50, BULL_50]);
    expect(total(engine)).toBe(210);
    expect(engine.facts().turns[0].totalScore).toBe(150);
    expect(engine.facts().turns[0].darts.map((d) => d.score)).toEqual([
      50, 50, 50,
    ]);
  });
});

describe("Multiple Count-Up", () => {
  it("scores three treble 20s 360", () => {
    expect(total(play(config("MULTIPLE_COUNT_UP"), [T20, T20, T20]))).toBe(360);
  });

  it("keeps a first-dart miss in its place", () => {
    expect(total(play(config("MULTIPLE_COUNT_UP"), [MISS, T20, T20]))).toBe(
      300,
    );
  });

  it("restarts the multiplier each visit and counts an open visit", () => {
    const engine = play(config("MULTIPLE_COUNT_UP"), [S20, S20, S20, S20, S20]);
    expect(total(engine)).toBe(120 + 60);
  });
});

describe("Eagle's Eye", () => {
  it("scores the two bulls only", () => {
    const engine = play(config("EAGLES_EYE"), [BULL_25, BULL_50, T20]);
    expect(total(engine)).toBe(75);
    expect(engine.facts().turns[0].totalScore).toBe(135);
  });
});

describe("Streak", () => {
  const streak = config("STREAK", { durationValue: 20 });
  const visits = (high: (index: number) => boolean) =>
    Array.from({ length: 20 }, (_, index) => (high(index) ? 100 : 40));

  it("takes the best five visits at the start", () => {
    expect(
      total(
        play(
          streak,
          visits((i) => i < 5),
        ),
      ),
    ).toBe(500);
  });

  it("takes the best five visits at the end", () => {
    expect(
      total(
        play(
          streak,
          visits((i) => i >= 15),
        ),
      ),
    ).toBe(500);
  });

  it("does not add visits that are not consecutive", () => {
    expect(
      total(
        play(
          streak,
          visits((i) => i % 2 === 0),
        ),
      ),
    ).toBe(380);
  });

  it("counts the visits thrown while there are fewer than five", () => {
    expect(total(play(streak, [60, 45, 26]))).toBe(131);
  });

  it("lets an open visit join the window but never shrink the result", () => {
    const engine = play(streak, [100, 100, 100, 100, 100]);
    engine.record(S1);
    expect(total(engine)).toBe(500);
    const rising = play(streak, [10, 20, 20, 20, 20]);
    rising.record(T20);
    expect(total(rising)).toBe(140);
  });
});

describe("Up Down Count-Up", () => {
  const upDown = config("UP_DOWN", { seats: DUEL, durationValue: 2 });

  it("adds a seat's odd visits and subtracts its even visits", () => {
    const engine = play(upDown, [60, 100, 20]);
    expect(total(engine, 0)).toBe(40);
    expect(total(engine, 1)).toBe(100);
  });

  it("lowers the live total during an open Minus visit", () => {
    const engine = play(upDown, [60, 100]);
    engine.record(S20);
    expect(total(engine)).toBe(40);
  });

  it("decides a match on totals below zero", () => {
    const engine = play(upDown, [10, 0, 20, 20]);
    expect(engine.state().seats.map((s) => s.totalScore)).toEqual([-10, -20]);
    expect(engine.state().winningSideKey).toBe("A");
    expect(engine.isComplete()).toBe(true);
  });

  it("stores the board total of a Minus visit", () => {
    const engine = play(upDown, [0, 0, 60]);
    expect(engine.facts().turns[2].totalScore).toBe(60);
    expect(total(engine)).toBe(-60);
  });

  it("ties on equal nets", () => {
    const engine = play(upDown, [60, 40, 40, 20]);
    expect(engine.state().status).toBe("TIE");
  });
});

describe("board-only variants", () => {
  it.each(["BIG_BULL", "MULTIPLE_COUNT_UP", "EAGLES_EYE"] as const)(
    "%s refuses a keypad total",
    (variant) => {
      const engine = scoreTrainingV2EngineFactory.create(
        config(variant, { durationValue: 1 }),
      );
      expect(() => engine.record(60)).toThrow(
        "Throw each dart on the board in this variant.",
      );
      expect(engine.facts().turns).toEqual([]);
      expect(engine.wouldComplete(60)).toBe(false);
    },
  );
});

describe("undo and replay", () => {
  it.each([
    ["BIG_BULL", [BULL_50, INNER_20, S20, BULL_25]],
    ["MULTIPLE_COUNT_UP", [S20, MISS, T20, T20]],
    ["EAGLES_EYE", [BULL_25, T20, BULL_50, BULL_25]],
  ] as const)("%s restores the state", (variant, inputs) => {
    const engine = play(config(variant), inputs);
    const replayed = scoreTrainingV2EngineFactory.create(
      config(variant),
      engine.facts(),
    );
    expect(replayed.state()).toEqual(engine.state());
    const before = play(config(variant), inputs.slice(0, -1)).state();
    engine.undo();
    expect(engine.state()).toEqual(before);
  });
});

describe("scoreTrainingSeatPoints", () => {
  it("reports the last closed visit in game points", () => {
    const { turns } = play(config("BIG_BULL"), [
      BULL_50,
      BULL_50,
      BULL_50,
      S20,
    ]).facts();
    expect(scoreTrainingSeatPoints(turns, "BIG_BULL")).toEqual({
      visits: 1,
      result: 230,
      lastVisitPoints: 210,
    });
  });

  it("signs the last visit of an Up Down seat", () => {
    const { turns } = play(config("UP_DOWN"), [60, 20]).facts();
    expect(scoreTrainingSeatPoints(turns, "UP_DOWN").lastVisitPoints).toBe(-20);
  });

  it("has no last visit before one closes", () => {
    expect(scoreTrainingSeatPoints([], "STREAK")).toEqual({
      visits: 0,
      result: 0,
      lastVisitPoints: null,
    });
  });
});

describe("scoreTrainingPointTurns", () => {
  it("replaces each visit's total by its game points and leaves the facts alone", () => {
    const { turns } = play(config("BIG_BULL"), [
      BULL_50,
      BULL_50,
      BULL_50,
      S20,
    ]).facts();
    const totals = turns.map((turn) => turn.totalScore);
    expect(
      scoreTrainingPointTurns(turns, "BIG_BULL").map((turn) => turn.totalScore),
    ).toEqual([210, 20]);
    expect(turns.map((turn) => turn.totalScore)).toEqual(totals);
  });

  it("signs every second visit of an Up Down seat", () => {
    const { turns } = play(config("UP_DOWN"), [60, 20, 45]).facts();
    expect(
      scoreTrainingPointTurns(turns, "UP_DOWN").map((turn) => turn.totalScore),
    ).toEqual([60, -20, 45]);
  });
});
