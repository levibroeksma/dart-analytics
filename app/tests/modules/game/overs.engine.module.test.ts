import { describe, it, expect } from "vitest";
import {
  judgeOversVisit,
  OversEngine,
  foldOversState,
  oversEngineFactory,
} from "@modules/game/overs.engine.module";
import { getEngineFactory } from "@modules/game/engine.registry";
import { located } from "./support/checkout-observations";
import type { DartObservation, DartZoneKey, OversState } from "@modules/types";
import type { OversEngineConfig, OversSnapshot, Seated } from "@lib/types";

function configOf(count: number): Seated<OversSnapshot> {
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

const duel = configOf(2);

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
  config: OversEngineConfig = duel,
): OversEngine {
  const engine = new OversEngine(config);
  for (const input of inputs) engine.record(input);
  return engine;
}

const seatOf = (state: OversState, ref: string) =>
  state.seats.find((seat) => seat.participantRef === ref)!;

describe("judgeOversVisit", () => {
  it("sets the target on the opening visit, beats strictly above it, else fails", () => {
    expect(judgeOversVisit(null, 0)).toBe("OPEN");
    expect(judgeOversVisit(60, 61)).toBe("BEAT");
    expect(judgeOversVisit(60, 60)).toBe("FAIL");
    expect(judgeOversVisit(0, 0)).toBe("FAIL");
  });
});

describe("overs engine under OVERS_V2", () => {
  const settings = { ...duel, lives: 2, direction: "UNDER" } as const;

  it("is built for the version, and plays a V1 config as three lives, over", () => {
    expect(getEngineFactory("OVERS_V2")?.rulesetVersionKey).toBe("OVERS_V2");
    const inputs = [85, 40, 42, 41];
    const defaults = { ...duel, direction: "OVER" } as const;
    expect(engineAfter(inputs, defaults).state()).toEqual(
      engineAfter(inputs).state(),
    );
  });

  it("asks for a lower visit when the direction is under", () => {
    expect(judgeOversVisit(60, 59, "UNDER")).toBe("BEAT");
    expect(judgeOversVisit(60, 60, "UNDER")).toBe("FAIL");
    expect(judgeOversVisit(60, 61, "UNDER")).toBe("FAIL");
    const state = engineAfter([85, 40, 42, 41], settings).state();
    expect(seatOf(state, "p1")).toMatchObject({ lives: 2, last: "BEAT" });
    expect(seatOf(state, "p2")).toMatchObject({ lives: 1, last: "FAIL" });
  });

  it("puts a seat out on its last chosen life", () => {
    const engine = engineAfter([10, 100, 20, 90], settings);
    expect(engine.wouldComplete(30)).toBe(false);
    engine.record(30);
    expect(engine.wouldComplete(80)).toBe(true);
    engine.record(80);
    expect(engine.state()).toMatchObject({
      status: "COMPLETE",
      winningSideKey: "B",
    });
  });
});

describe("overs engine", () => {
  it("registers OVERS_V1 as a SHARED engine", () => {
    expect(getEngineFactory("OVERS_V1")).toBe(oversEngineFactory);
    expect(oversEngineFactory.stageOwnership).toBe("SHARED");
  });

  it("judges each seat against its own last visit; a fail sets the lower target", () => {
    const state = engineAfter([85, 40, 42, 41]).state();
    expect(seatOf(state, "p1")).toMatchObject({
      lives: 2,
      target: 42,
      last: "FAIL",
      highest: 85,
      total: 127,
      visits: 2,
    });
    expect(seatOf(state, "p2")).toMatchObject({
      lives: 3,
      target: 41,
      last: "BEAT",
    });
    expect(state).toMatchObject({ round: 3, roundLeft: 2 });
    expect(state.activeParticipantRef).toBe("p1");
  });

  it("scores a board visit by its darts and keeps the open visit's sum", () => {
    const engine = engineAfter([t(20), t(20)]);
    expect(seatOf(engine.state(), "p1")).toMatchObject({
      openTotal: 120,
      dartsInVisit: 2,
      target: null,
    });
    engine.record(miss);
    expect(seatOf(engine.state(), "p1")).toMatchObject({
      target: 120,
      last: "OPEN",
    });
    expect(engine.state().activeParticipantRef).toBe("p2");
  });

  it("refuses a keypad total while a board visit is open, or out of range", () => {
    const engine = engineAfter([t(20)]);
    expect(() => engine.record(60)).toThrow(/open visit/);
    expect(() => engineAfter([]).record(181)).toThrow(/between 0 and 180/);
  });

  it("ends at the end of a round with one seat holding a life", () => {
    const engine = engineAfter([50, 50, 40, 60, 30, 70]);
    expect(engine.wouldComplete(20)).toBe(false);
    engine.record(20);
    expect(engine.state().status).toBe("IN_PROGRESS");
    expect(seatOf(engine.state(), "p1").lives).toBe(0);
    expect(engine.wouldComplete(10)).toBe(true);
    expect(engine.wouldComplete(t(20))).toBe(false);
    engine.record(90);
    expect(engine.state()).toMatchObject({
      status: "COMPLETE",
      winningSideKey: "B",
      outOrder: ["p1"],
    });
    expect(seatOf(engine.state(), "p1")).toMatchObject({
      out: true,
      outRound: 4,
    });
    expect(() => engine.record(10)).toThrow();
  });

  it("gives every seat a life back when all lose their last in one round", () => {
    const engine = engineAfter([90, 90, 80, 80, 70, 70, 60]);
    expect(engine.wouldComplete(50)).toBe(false);
    engine.record(50);
    expect(engine.state()).toMatchObject({ status: "IN_PROGRESS", round: 5 });
    expect(
      engine.state().seats.map((seat) => [seat.lives, seat.revivals]),
    ).toEqual([
      [1, 1],
      [1, 1],
    ]);
  });

  it("skips a seat that is out in later rounds", () => {
    const three = configOf(3);
    const engine = engineAfter(
      [90, 10, 10, 80, 20, 20, 70, 30, 30, 60, 40, 40],
      three,
    );
    const state = engine.state();
    expect(seatOf(state, "p1").out).toBe(true);
    expect(state).toMatchObject({ status: "IN_PROGRESS", round: 5 });
    expect(state.activeParticipantRef).toBe("p2");
    expect(engine.wouldComplete(50)).toBe(false);
  });

  it("folds the same state from its facts, rehydrates and undoes", () => {
    const engine = engineAfter([60, 70, t(20)]);
    expect(foldOversState(engine.facts(), duel)).toEqual(engine.state());
    const again = oversEngineFactory.create(duel, engine.facts());
    expect(again.state()).toEqual(engine.state());
    engine.undo();
    engine.undo();
    expect(seatOf(engine.state(), "p2").visits).toBe(0);
  });
});
