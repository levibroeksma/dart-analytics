import { describe, it, expect } from "vitest";
import {
  judgeHighAndLowVisit,
  HighAndLowEngine,
  foldHighAndLowState,
  highAndLowEngineFactory,
} from "@modules/game/high-and-low.engine.module";
import { getEngineFactory } from "@modules/game/engine.registry";
import { located } from "./support/checkout-observations";
import type {
  DartObservation,
  DartZoneKey,
  HighAndLowState,
} from "@modules/types";
import type {
  HighAndLowEngineConfig,
  HighAndLowSnapshot,
  Seated,
} from "@lib/types";

function configOf(count: number): Seated<HighAndLowSnapshot> {
  const sides = ["A", "B", "C", "D"];
  return {
    lives: 3,
    seats: Array.from({ length: count }, (_, index) => ({
      participantRef: `p${index + 1}`,
      displayName: `Player ${index + 1}`,
      sideKey: sides[index],
      participantTypeKey: "PLAYER" as const,
    })),
  };
}

const four = configOf(4);
const three = configOf(3);
const two = configOf(2);

function dart(n: number | null, zone: DartZoneKey): DartObservation {
  return located({
    hitTargetNumber: n,
    hitZoneKey: zone,
    locationX: null,
    locationY: null,
  });
}

const t = (n: number) => dart(n, "TREBLE");
const miss = dart(null, "MISS");

function engineAfter(
  inputs: (DartObservation | number)[],
  config: HighAndLowEngineConfig = four,
): HighAndLowEngine {
  const engine = new HighAndLowEngine(config);
  for (const input of inputs) engine.record(input);
  return engine;
}

const seatOf = (state: HighAndLowState, ref: string) =>
  state.seats.find((seat) => seat.participantRef === ref)!;

describe("judgeHighAndLowVisit", () => {
  it("sets the target with none yet or on a re-throw, beats strictly above it, else misses", () => {
    expect(judgeHighAndLowVisit(null, 0, false)).toBe("SET");
    expect(judgeHighAndLowVisit(60, 20, true)).toBe("SET");
    expect(judgeHighAndLowVisit(60, 61, false)).toBe("BEAT");
    expect(judgeHighAndLowVisit(60, 60, false)).toBe("MISS");
    expect(judgeHighAndLowVisit(60, 59, false)).toBe("MISS");
  });
});

describe("HighAndLowEngine under HIGH_AND_LOW_V2", () => {
  it("is built for the version", () => {
    expect(getEngineFactory("HIGH_AND_LOW_V2")?.rulesetVersionKey).toBe(
      "HIGH_AND_LOW_V2",
    );
  });

  it("starts every seat on the chosen lives", () => {
    const seven = { ...two, lives: 7, equalScore: "LOSES" } as const;
    const state = engineAfter([60, 60], seven).state();
    expect(state.seats.map((seat) => seat.lives)).toEqual([7, 6]);
    expect(state.rethrowRef).toBe("p2");
  });

  it("lets an equal score beat the target when it may", () => {
    expect(judgeHighAndLowVisit(60, 60, false, true)).toBe("BEAT");
    expect(judgeHighAndLowVisit(60, 59, false, true)).toBe("MISS");
    const ties = { ...two, lives: 3, equalScore: "BEATS" } as const;
    const state = engineAfter([60, 60], ties).state();
    expect(seatOf(state, "p2")).toMatchObject({ lives: 3, last: "BEAT" });
    expect(state).toMatchObject({
      rethrowRef: null,
      activeParticipantRef: "p1",
    });
  });
});

describe("HighAndLowEngine", () => {
  it("registers HIGH_AND_LOW_V1 as a SHARED engine with three lives", () => {
    expect(getEngineFactory("HIGH_AND_LOW_V1")).toBe(highAndLowEngineFactory);
  });

  it("moves the target on a beat and passes play on", () => {
    const state = engineAfter([60, 85]).state();
    expect(state.target).toBe(85);
    expect(seatOf(state, "p1")).toMatchObject({ last: "SET", lives: 3 });
    expect(seatOf(state, "p2")).toMatchObject({ last: "BEAT", lives: 3 });
    expect(state).toMatchObject({
      activeParticipantRef: "p3",
      rethrowRef: null,
    });
  });

  it("costs a life on a tie and keeps the same seat up to re-throw a fresh target", () => {
    const engine = engineAfter([60, 60]);
    expect(engine.state()).toMatchObject({
      target: 60,
      rethrowRef: "p2",
      activeParticipantRef: "p2",
    });
    expect(seatOf(engine.state(), "p2")).toMatchObject({
      last: "MISS",
      lives: 2,
    });
    engine.record(5);
    expect(engine.state()).toMatchObject({
      target: 5,
      rethrowRef: null,
      activeParticipantRef: "p3",
    });
    expect(seatOf(engine.state(), "p2")).toMatchObject({
      last: "SET",
      lives: 2,
    });
  });

  it("scores a board visit by its darts and keeps the open visit's sum", () => {
    const engine = engineAfter([t(20), t(20)]);
    expect(seatOf(engine.state(), "p1")).toMatchObject({
      openTotal: 120,
      dartsInVisit: 2,
      lastVisitTotal: null,
    });
    engine.record(miss);
    expect(engine.state().target).toBe(120);
    expect(engine.state().activeParticipantRef).toBe("p2");
  });

  it("refuses a keypad total while a board visit is open, or out of range", () => {
    const engine = engineAfter([t(20)]);
    expect(() => engine.record(60)).toThrow(/open visit/);
    expect(() => engineAfter([]).record(181)).toThrow(/between 0 and 180/);
  });

  it("lets a seat on its last life re-throw, then puts it out and skips it", () => {
    // p2 misses three times, re-throwing after each; the third re-throw puts it out.
    const state = engineAfter(
      [100, 10, 5, 50, 60, 10, 5, 50, 60, 10, 5],
      three,
    ).state();
    expect(seatOf(state, "p2")).toMatchObject({
      lives: 0,
      out: true,
      outPlace: 3,
      last: "SET",
    });
    expect(state).toMatchObject({
      status: "IN_PROGRESS",
      outOrder: ["p2"],
      target: 5,
      activeParticipantRef: "p3",
    });
  });

  it("ends at the miss that leaves one seat with lives: no re-throw", () => {
    const engine = engineAfter([100, 10, 5, 50, 10, 5, 50], two);
    expect(engine.state()).toMatchObject({
      rethrowRef: null,
      target: 50,
      activeParticipantRef: "p2",
    });
    expect(engine.wouldComplete(50)).toBe(true);
    expect(engine.wouldComplete(51)).toBe(false);
    expect(engine.wouldComplete(t(20))).toBe(false);
    engine.record(10);
    expect(engine.state()).toMatchObject({
      status: "COMPLETE",
      winningSideKey: "A",
      outOrder: ["p2"],
      activeParticipantRef: "p1",
    });
    expect(seatOf(engine.state(), "p2")).toMatchObject({
      lives: 0,
      outPlace: 2,
    });
    expect(() => engine.record(10)).toThrow();
  });

  it("folds the same state from its facts, rehydrates and undoes", () => {
    const engine = engineAfter([60, 60, t(20)]);
    expect(foldHighAndLowState(engine.facts(), four)).toEqual(engine.state());
    const again = highAndLowEngineFactory.create(four, engine.facts());
    expect(again.state()).toEqual(engine.state());
    engine.undo();
    engine.undo();
    expect(engine.state()).toMatchObject({ target: 60, rethrowRef: null });
    expect(seatOf(engine.state(), "p2").lives).toBe(3);
  });

  it("does not end the game on a re-throw or a miss with lives to spare", () => {
    expect(engineAfter([100, 10], two).wouldComplete(0)).toBe(false);
    expect(engineAfter([100], two).wouldComplete(0)).toBe(false);
  });
});
