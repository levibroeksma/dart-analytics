import { describe, expect, it } from "vitest";
import {
  FiveOhOneEngine,
  fiveOhOneV2EngineFactory,
  fiveOhOneV3EngineFactory,
} from "@modules/game/five-oh-one.engine.module";
import { getEngineFactory } from "@modules/game/engine.registry";
import type { DartObservation, DartZoneKey } from "@modules/types";
import type { FiveOhOneV3Snapshot, Seated } from "@lib/types";

const seat = (n: number) => ({
  participantRef: `p${n}`,
  displayName: `P${n}`,
  sideKey: `S${n}`,
  participantTypeKey: "PLAYER" as const,
});

const config = (
  patch: Partial<FiveOhOneV3Snapshot> = {},
  seats = 1,
): Seated<FiveOhOneV3Snapshot> => ({
  startingScore: 501,
  checkIn: "STRAIGHT_IN",
  checkOut: "DOUBLE_OUT",
  maxDartsPerTurn: 3,
  maxVisitScore: 180,
  durationType: "MATCH",
  durationValue: null,
  legs: { mode: "FIRST_TO", count: 2 },
  sets: null,
  winByTwo: null,
  seats: Array.from({ length: seats }, (_, index) => seat(index + 1)),
  ...patch,
});

const RING: Record<string, { zone: DartZoneKey; radius: number }> = {
  D: { zone: "DOUBLE", radius: 166 },
  T: { zone: "TREBLE", radius: 102 },
  S: { zone: "OUTER_SINGLE", radius: 130 },
};
const CLOCKWISE = [
  20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5,
];

/** `"D20"`, `"T20"`, `"S5"`, `"25"`, `"BULL"` or `"MISS"` as a board dart at the middle of its zone. */
function dart(label: string): DartObservation {
  const at = (
    hitTargetNumber: number | null,
    hitZoneKey: DartZoneKey,
    locationX: number,
    locationY: number,
  ) => ({ hitTargetNumber, hitZoneKey, locationX, locationY });
  if (label === "MISS") return at(null, "MISS", 0, -200);
  if (label === "25") return at(25, "OUTER_BULL", 0, -10);
  if (label === "BULL") return at(25, "INNER_BULL", 0, 0);
  const target = Number(label.slice(1));
  const { zone, radius } = RING[label[0]!]!;
  const angle = (CLOCKWISE.indexOf(target) * Math.PI) / 10;
  return at(
    target,
    zone,
    Math.round(radius * Math.sin(angle)),
    Math.round(-radius * Math.cos(angle)),
  );
}

function throwDarts(engine: FiveOhOneEngine, labels: string) {
  for (const label of labels.split(" ")) engine.record(dart(label));
}

const make = (patch: Partial<FiveOhOneV3Snapshot> = {}, seats = 1) =>
  new FiveOhOneEngine(config(patch, seats), undefined, "501_V3");

const lastTurn = (engine: FiveOhOneEngine) => engine.facts().turns.at(-1)!;

describe("501_V3 factory", () => {
  it("registers itself", () => {
    expect(getEngineFactory("501_V3")).toBe(fiveOhOneV3EngineFactory);
    expect(fiveOhOneV3EngineFactory.create(config()).rulesetVersionKey).toBe(
      "501_V3",
    );
  });
});

describe("501_V3 defaults equal 501_V2", () => {
  const shape = (engine: { facts(): unknown }) =>
    JSON.parse(
      JSON.stringify(engine.facts(), (key, value) =>
        key === "completedAt" || key === "clientKey" ? undefined : value,
      ),
    );
  const v2 = () => {
    const { durationType: _t, durationValue: _v, ...rest } = config({}, 2);
    return fiveOhOneV2EngineFactory.create({
      ...rest,
      checkIn: "STRAIGHT_IN",
      checkOut: "DOUBLE_OUT",
      legs: { mode: "FIRST_TO", count: 2 },
    });
  };

  it("in quick score", () => {
    const engines = [v2(), fiveOhOneV3EngineFactory.create(config({}, 2))];
    for (const engine of engines) {
      for (const scoreAttempted of [180, 60, 180, 0, 140, 26, 101, 45])
        engine.record({ scoreAttempted });
    }
    expect(shape(engines[1]!)).toEqual(shape(engines[0]!));
    expect(engines[1]!.state()).toEqual(engines[0]!.state());
  });

  it("on the board", () => {
    const engines = [v2(), fiveOhOneV3EngineFactory.create(config({}, 2))];
    for (const engine of engines)
      for (const label of "T20 T20 T20 S1 25 MISS T20 T20 T20 D5".split(" "))
        engine.record(dart(label));
    expect(shape(engines[1]!)).toEqual(shape(engines[0]!));
    expect(engines[1]!.state()).toEqual(engines[0]!.state());
  });
});

describe("501_V3 double in", () => {
  it("counts from the opening dart on and keeps the board score per dart", () => {
    const engine = make({ checkIn: "DOUBLE_IN" });
    expect(engine.state().seats[0]!.isClosed).toBe(true);
    throwDarts(engine, "S20 D20 S5");
    expect(lastTurn(engine).totalScore).toBe(45);
    expect(lastTurn(engine).darts.map((d) => d.score)).toEqual([20, 40, 5]);
    expect(engine.state().seats[0]!.remainingScore).toBe(456);
    expect(engine.state().seats[0]!.isClosed).toBeUndefined();
  });

  it("keeps an unopened visit at 0 without a bust", () => {
    const engine = make({ checkIn: "DOUBLE_IN" });
    throwDarts(engine, "S20 T20 25");
    expect(lastTurn(engine)).toMatchObject({ totalScore: 0 });
    expect(lastTurn(engine).completedAt).not.toBeNull();
    expect(engine.state().seats[0]).toMatchObject({
      remainingScore: 501,
      isClosed: true,
    });
  });

  it("counts every dart once the seat is open", () => {
    const engine = make({ checkIn: "DOUBLE_IN" });
    throwDarts(engine, "D20 MISS MISS S20 S20 S20");
    expect(engine.state().seats[0]!.remainingScore).toBe(401);
  });

  it("closes the seat again when the opening visit busts", () => {
    const engine = make({ checkIn: "DOUBLE_IN", startingScore: 41 });
    throwDarts(engine, "D20");
    expect(lastTurn(engine)).toMatchObject({ totalScore: 0 });
    expect(lastTurn(engine).completedAt).not.toBeNull();
    expect(engine.state().seats[0]).toMatchObject({
      remainingScore: 41,
      isClosed: true,
    });
  });

  it("opens and finishes with one dart", () => {
    const engine = make({
      checkIn: "DOUBLE_IN",
      startingScore: 40,
      legs: { mode: "FIRST_TO", count: 1 },
    });
    throwDarts(engine, "S20");
    expect(engine.wouldComplete(dart("S20"))).toBe(false);
    expect(engine.wouldComplete(dart("D20"))).toBe(true);
    throwDarts(engine, "D20");
    expect(engine.isComplete()).toBe(true);
    expect(lastTurn(engine).totalScore).toBe(40);
  });

  it("recomputes the counted total on undo", () => {
    const engine = make({ checkIn: "DOUBLE_IN" });
    throwDarts(engine, "S20 D20 S5");
    engine.undo();
    expect(lastTurn(engine)).toMatchObject({
      totalScore: 40,
      completedAt: null,
    });
    engine.undo();
    expect(lastTurn(engine).totalScore).toBe(0);
    expect(engine.state().seats[0]).toMatchObject({
      remainingScore: 501,
      isClosed: true,
    });
  });

  it("opens per seat and per leg", () => {
    const engine = make({ checkIn: "DOUBLE_IN", startingScore: 60 }, 2);
    throwDarts(engine, "D10 MISS MISS S20 S20 S20");
    expect(engine.state().seats.map((s) => s.isClosed)).toEqual([
      undefined,
      true,
    ]);
    throwDarts(engine, "D20");
    expect(engine.state().sides[0]!.legsWon).toBe(1);
    expect(engine.state().seats.map((s) => s.isClosed)).toEqual([true, true]);
  });

  it("accepts only a quick score that starts with a double", () => {
    const engine = make({ checkIn: "DOUBLE_IN" });
    expect(() => engine.record({ scoreAttempted: 171 })).toThrow(/double/);
    expect(engine.wouldComplete({ scoreAttempted: 171 })).toBe(false);
    expect(engine.facts().turns).toHaveLength(0);
    engine.record({ scoreAttempted: 0 });
    expect(engine.state().seats[0]!.isClosed).toBe(true);
    engine.record({ scoreAttempted: 170 });
    engine.record({ scoreAttempted: 180 });
    expect(engine.state().seats[0]!.remainingScore).toBe(151);
  });
});

describe("501_V3 master in", () => {
  it("opens on a treble, never on the outer bull", () => {
    const engine = make({ checkIn: "MASTER_IN" });
    throwDarts(engine, "25 T20 S1");
    expect(lastTurn(engine).totalScore).toBe(61);
  });
});

describe("501_V3 out rules", () => {
  const legs = { mode: "FIRST_TO", count: 1 } as const;

  it("master out finishes on a treble and refuses a single", () => {
    const won = make({ checkOut: "MASTER_OUT", startingScore: 60, legs });
    throwDarts(won, "T20");
    expect(won.isComplete()).toBe(true);
    const bust = make({ checkOut: "MASTER_OUT", startingScore: 20, legs });
    throwDarts(bust, "S20");
    expect(bust.isComplete()).toBe(false);
    expect(bust.state().seats[0]!.remainingScore).toBe(20);
  });

  it("straight out finishes from a rest of 1", () => {
    const engine = make({ checkOut: "STRAIGHT_OUT", startingScore: 21, legs });
    throwDarts(engine, "S20");
    expect(engine.state().seats[0]!.remainingScore).toBe(1);
    throwDarts(engine, "S1");
    expect(engine.isComplete()).toBe(true);
  });

  it.each(["DOUBLE_OUT", "MASTER_OUT"] as const)(
    "busts a rest of 1 under %s",
    (checkOut) => {
      const engine = make({ checkOut, startingScore: 21, legs });
      throwDarts(engine, "S20");
      expect(lastTurn(engine).totalScore).toBe(0);
      expect(lastTurn(engine).completedAt).not.toBeNull();
    },
  );

  it("finishes straight out in quick score without a claim", () => {
    const engine = make({ checkOut: "STRAIGHT_OUT", startingScore: 121, legs });
    engine.record({ scoreAttempted: 121 });
    expect(engine.isComplete()).toBe(true);
  });

  it("refuses a quick-score finish no 3 darts can make", () => {
    const straight = make({
      checkOut: "STRAIGHT_OUT",
      startingScore: 179,
      legs,
    });
    expect(() => straight.record({ scoreAttempted: 179 })).toThrow(/finish/i);
    const master = make({ checkOut: "MASTER_OUT", startingScore: 179, legs });
    expect(() =>
      master.record({ scoreAttempted: 179, finishedOnDouble: true }),
    ).toThrow(/finish/i);
    expect(master.facts().turns).toHaveLength(0);
  });
});

describe("501_V3 resume", () => {
  it("rebuilds the same state from its facts", () => {
    const engine = make({ checkIn: "DOUBLE_IN", checkOut: "MASTER_OUT" }, 2);
    throwDarts(engine, "S20 D20 S5 MISS MISS MISS T20 D10");
    const resumed = new FiveOhOneEngine(
      config({ checkIn: "DOUBLE_IN", checkOut: "MASTER_OUT" }, 2),
      engine.facts(),
      "501_V3",
    );
    expect(resumed.state()).toEqual(engine.state());
  });
});
