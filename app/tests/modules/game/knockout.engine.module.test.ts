import { describe, it, expect } from "vitest";
import {
  judgeKnockoutVisit,
  KnockoutEngine,
  foldKnockoutState,
  knockoutEngineFactory,
} from "@modules/game/knockout.engine.module";
import { getEngineFactory } from "@modules/game/engine.registry";
import { located } from "./support/checkout-observations";
import type {
  DartObservation,
  DartZoneKey,
  KnockoutState,
} from "@modules/types";
import type {
  KnockoutEngineConfig,
  KnockoutSnapshot,
  Seated,
} from "@lib/types";

function configOf(count: number): Seated<KnockoutSnapshot> {
  const sides = ["A", "B", "C", "D"];
  return {
    strikes: 3,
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
  config: KnockoutEngineConfig = four,
): KnockoutEngine {
  const engine = new KnockoutEngine(config);
  for (const input of inputs) engine.record(input);
  return engine;
}

const seatOf = (state: KnockoutState, ref: string) =>
  state.seats.find((seat) => seat.participantRef === ref)!;

describe("judgeKnockoutVisit", () => {
  it("sets the target with no target yet, survives at or above it, else strikes", () => {
    expect(judgeKnockoutVisit(null, 0)).toBe("OPEN");
    expect(judgeKnockoutVisit(60, 61)).toBe("SURVIVE");
    expect(judgeKnockoutVisit(60, 60)).toBe("SURVIVE");
    expect(judgeKnockoutVisit(60, 59)).toBe("STRIKE");
  });
});

describe("knockout engine under KNOCKOUT_V2", () => {
  const settings = {
    ...three,
    strikes: 1,
    equalScore: "SURVIVES",
    targetFrom: "LAST_SURVIVOR",
  } as const;

  it("is built for the version", () => {
    expect(getEngineFactory("KNOCKOUT_V2")?.rulesetVersionKey).toBe(
      "KNOCKOUT_V2",
    );
  });

  it("puts a seat out on the chosen strikes", () => {
    const engine = engineAfter([60, 45], settings);
    expect(seatOf(engine.state(), "p2")).toMatchObject({
      strikes: 1,
      out: true,
    });
    expect(engine.wouldComplete(59)).toBe(true);
    expect(engine.wouldComplete(60)).toBe(false);
  });

  it("strikes an equal score when it does not survive", () => {
    expect(judgeKnockoutVisit(60, 60, true)).toBe("STRIKE");
    expect(judgeKnockoutVisit(60, 61, true)).toBe("SURVIVE");
    const strict = { ...settings, strikes: 5, equalScore: "STRIKE" } as const;
    const state = engineAfter([60, 60], strict).state();
    expect(seatOf(state, "p2")).toMatchObject({ strikes: 1, last: "STRIKE" });
  });

  it("takes the target from every last visit, a strike included", () => {
    const visits = [60, 45, 50];
    const last = {
      ...settings,
      strikes: 5,
      targetFrom: "LAST_VISIT",
    } as const;
    const state = engineAfter(visits, last).state();
    expect(state.target).toBe(50);
    expect(seatOf(state, "p3")).toMatchObject({ strikes: 0, last: "SURVIVE" });
    const survivor = { ...settings, strikes: 5 } as const;
    expect(engineAfter(visits, survivor).state().target).toBe(60);
  });
});

describe("knockout engine", () => {
  it("registers KNOCKOUT_V1 as a SHARED engine", () => {
    expect(getEngineFactory("KNOCKOUT_V1")).toBe(knockoutEngineFactory);
    expect(knockoutEngineFactory.stageOwnership).toBe("SHARED");
  });

  it("moves the shared target on a survive and leaves it on a strike", () => {
    const state = engineAfter([60, 45, 85, 41, 85]).state();
    expect(state.target).toBe(85);
    expect(seatOf(state, "p1")).toMatchObject({
      strikes: 0,
      last: "SURVIVE",
      lastVisitTotal: 85,
      visits: 2,
      total: 145,
      highest: 85,
    });
    expect(seatOf(state, "p2")).toMatchObject({ strikes: 1, last: "STRIKE" });
    expect(seatOf(state, "p3")).toMatchObject({ strikes: 0, last: "SURVIVE" });
    expect(seatOf(state, "p4")).toMatchObject({ strikes: 1, last: "STRIKE" });
    expect(state).toMatchObject({ round: 2, activeParticipantRef: "p2" });
  });

  it("records a strike's total as the striker's highest without moving the target", () => {
    const state = engineAfter([140, 120]).state();
    expect(state.target).toBe(140);
    expect(seatOf(state, "p2")).toMatchObject({
      last: "STRIKE",
      strikes: 1,
      highest: 120,
      out: false,
      outPlace: null,
    });
  });

  it("scores a board visit by its darts and keeps the open visit's sum", () => {
    const engine = engineAfter([t(20), t(20)]);
    expect(seatOf(engine.state(), "p1")).toMatchObject({
      openTotal: 120,
      dartsInVisit: 2,
      lastVisitTotal: null,
    });
    expect(engine.state().target).toBeNull();
    engine.record(miss);
    expect(engine.state().target).toBe(120);
    expect(seatOf(engine.state(), "p1").last).toBe("OPEN");
    expect(engine.state().activeParticipantRef).toBe("p2");
  });

  it("refuses a keypad total while a board visit is open, or out of range", () => {
    const engine = engineAfter([t(20)]);
    expect(() => engine.record(60)).toThrow(/open visit/);
    expect(() => engineAfter([]).record(181)).toThrow(/between 0 and 180/);
  });

  it("puts a seat out at its third strike and skips it after", () => {
    const engine = engineAfter([100, 10, 100, 100, 100, 10, 100, 100, 100, 10]);
    const state = engine.state();
    expect(seatOf(state, "p2")).toMatchObject({
      strikes: 3,
      out: true,
      outPlace: 4,
    });
    expect(state).toMatchObject({
      status: "IN_PROGRESS",
      outOrder: ["p2"],
      activeParticipantRef: "p3",
      round: 3,
    });
    expect(engine.wouldComplete(10)).toBe(false);
  });

  it("ends the moment one seat is left; the winner is the last standing", () => {
    const engine = engineAfter([100, 10, 10, 100, 10, 10, 100, 10], three);
    expect(engine.wouldComplete(99)).toBe(true);
    expect(engine.wouldComplete(100)).toBe(false);
    expect(engine.wouldComplete(t(20))).toBe(false);
    engine.record(99);
    expect(engine.state()).toMatchObject({
      status: "COMPLETE",
      winningSideKey: "A",
      outOrder: ["p2", "p3"],
      activeParticipantRef: "p1",
    });
    expect(seatOf(engine.state(), "p2").outPlace).toBe(3);
    expect(seatOf(engine.state(), "p3").outPlace).toBe(2);
    expect(seatOf(engine.state(), "p1").outPlace).toBeNull();
    expect(() => engine.record(10)).toThrow();
  });

  it("folds the same state from its facts, rehydrates and undoes", () => {
    const engine = engineAfter([60, 70, t(20)]);
    expect(foldKnockoutState(engine.facts(), four)).toEqual(engine.state());
    const again = knockoutEngineFactory.create(four, engine.facts());
    expect(again.state()).toEqual(engine.state());
    engine.undo();
    engine.undo();
    expect(seatOf(engine.state(), "p2").visits).toBe(0);
    expect(engine.state().target).toBe(60);
  });
});
