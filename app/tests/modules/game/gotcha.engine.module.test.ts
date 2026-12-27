import { describe, it, expect } from "vitest";
import {
  GotchaEngine,
  foldGotchaState,
  gotchaEngineFactory,
  gotchaRulesOf,
} from "@modules/game/gotcha.engine.module";
import { getEngineFactory } from "@modules/game/engine.registry";
import { seededUniform } from "@modules/game/seeded-rng.module";
import { randomObservation } from "./support/engine-oracle";
import { located } from "./support/checkout-observations";
import type { DartObservation, DartZoneKey, GotchaState } from "@modules/types";
import type { GotchaSnapshot, GotchaV2Snapshot, Seated } from "@lib/types";

function configOf(count: number): Seated<GotchaSnapshot> {
  const sides = ["A", "B", "C", "D"];
  return {
    target: 301,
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
const s = (n: number) => dart(n, "OUTER_SINGLE");
const miss = dart(null, "MISS");

function engineAfter(
  inputs: (DartObservation | number)[],
  config: Seated<GotchaSnapshot | GotchaV2Snapshot> = duel,
): GotchaEngine {
  const engine = new GotchaEngine(config);
  for (const input of inputs) engine.record(input);
  return engine;
}

const seatOf = (state: GotchaState, ref: string) =>
  state.seats.find((seat) => seat.participantRef === ref)!;

describe("gotcha engine", () => {
  it("registers GOTCHA_V1 as a SHARED engine", () => {
    expect(getEngineFactory("GOTCHA_V1")).toBe(gotchaEngineFactory);
    expect(gotchaEngineFactory.stageOwnership).toBe("SHARED");
    expect(gotchaRulesOf(duel).target).toBe(301);
  });

  it("adds each visit total and alternates seats", () => {
    const state = engineAfter([60, 45, 100]).state();
    expect(seatOf(state, "p1")).toMatchObject({ total: 160, visits: 2 });
    expect(seatOf(state, "p2")).toMatchObject({ total: 45, visits: 1 });
    expect(state.activeParticipantRef).toBe("p2");
  });

  it("board darts add their board scores and hold a short visit open", () => {
    const engine = engineAfter([t(20), s(5)]);
    expect(seatOf(engine.state(), "p1")).toMatchObject({
      total: 0,
      openTotal: 65,
      dartsInVisit: 2,
    });
    engine.record(miss);
    expect(seatOf(engine.state(), "p1")).toMatchObject({
      total: 65,
      dartsThrown: 3,
    });
    expect(engine.state().activeParticipantRef).toBe("p2");
  });

  it("a visit past 301 busts: the total stays and the bust counts", () => {
    const state = engineAfter([180, 0, 100, 0, 60]).state();
    expect(seatOf(state, "p1")).toMatchObject({ total: 280, busts: 1 });
    expect(state.status).toBe("IN_PROGRESS");
  });

  it("a dart that touches 301 before dart 3 still busts on the visit total", () => {
    const state = engineAfter([180, 0, 101, 0, t(20), s(1), s(1)]).state();
    expect(seatOf(state, "p1")).toMatchObject({ total: 281, busts: 1 });
  });

  it("exactly 301 wins at once and the next seat never throws", () => {
    const engine = engineAfter([180, 0, 121]);
    expect(engine.state()).toMatchObject({
      status: "COMPLETE",
      winningSideKey: "A",
      activeParticipantRef: "p1",
    });
    expect(engine.isComplete()).toBe(true);
    expect(() => engine.record(60)).toThrow(/game has ended/);
  });

  it("ending a visit on an opponent's total kills them back to 0", () => {
    const state = engineAfter([100, 60, 0, 40]).state();
    expect(seatOf(state, "p1")).toMatchObject({
      total: 0,
      killsSuffered: 1,
    });
    expect(seatOf(state, "p2")).toMatchObject({ total: 100, killsMade: 1 });
  });

  it("a bust kills nobody and leaves the thrower's total", () => {
    const state = engineAfter([180, 50, 100, 50, 60]).state();
    expect(seatOf(state, "p1")).toMatchObject({
      total: 280,
      busts: 1,
      killsMade: 0,
    });
    expect(seatOf(state, "p2")).toMatchObject({ total: 100, killsSuffered: 0 });
  });

  it("a killed seat climbs again from 0", () => {
    const state = engineAfter([100, 60, 0, 40, 60]).state();
    expect(seatOf(state, "p1")).toMatchObject({
      total: 60,
      killsSuffered: 1,
      killsMade: 0,
    });
    expect(seatOf(state, "p2")).toMatchObject({ total: 100, killsMade: 1 });
  });

  it("two seats both on 0 are no kill", () => {
    const state = engineAfter([0, 0]).state();
    expect(seatOf(state, "p2").killsMade).toBe(0);
  });

  it("refuses a keypad total out of range or over an open board visit", () => {
    expect(() => engineAfter([181])).toThrow(/between 0 and 180/);
    expect(() => engineAfter([-1])).toThrow(/between 0 and 180/);
    expect(() => engineAfter([t(20), 60])).toThrow(/open visit/);
  });

  it("wouldComplete is true only for the visit that lands on 301", () => {
    const engine = engineAfter([180, 0]);
    expect(engine.wouldComplete(121)).toBe(true);
    expect(engine.wouldComplete(120)).toBe(false);
    expect(engine.wouldComplete(181)).toBe(false);
    const board = engineAfter([180, 0, t(20), t(20)]);
    expect(board.wouldComplete(s(1))).toBe(true);
    expect(board.wouldComplete(s(2))).toBe(false);
  });

  it("undo removes a whole keypad visit and reopens a win", () => {
    const engine = engineAfter([180, 0, 121]);
    expect(engine.undo()).toBe(true);
    expect(engine.state().status).toBe("IN_PROGRESS");
    expect(seatOf(engine.state(), "p1").total).toBe(180);
  });

  it("folds an empty log to the starting state", () => {
    expect(foldGotchaState({ stages: [], turns: [] }, duel)).toMatchObject({
      activeParticipantRef: "p1",
      status: "IN_PROGRESS",
      winningSideKey: null,
    });
  });

  it.each([2, 3, 4])(
    "rehydrating from facts matches live recording at %i seats",
    (seatCount) => {
      const config = configOf(seatCount);
      for (const seed of [1, 2, 3]) {
        const rand = seededUniform(seed, 0);
        const engine = new GotchaEngine(config);
        for (let step = 0; step < 300 && !engine.isComplete(); step += 1) {
          const roll = rand();
          try {
            if (roll < 0.1) engine.undo();
            else if (roll < 0.5) engine.record(Math.floor(rand() * 181));
            else engine.record(located(randomObservation(rand)));
          } catch {
            continue;
          }
          const rebuilt = gotchaEngineFactory.create(config, engine.facts());
          expect(rebuilt.state()).toEqual(engine.state());
        }
      }
    },
  );
});

describe("gotcha V2, the settings", () => {
  const configWith = (
    settings: Partial<GotchaV2Snapshot>,
    seats = 2,
  ): Seated<GotchaV2Snapshot> => ({
    ...configOf(seats),
    target: 101,
    finish: "ANY",
    kill: "RESET",
    ...settings,
  });
  const d = (n: number) => dart(n, "DOUBLE");

  it("registers GOTCHA_V2 beside V1", () => {
    expect(getEngineFactory("GOTCHA_V2")?.rulesetVersionKey).toBe("GOTCHA_V2");
  });

  it("wins on exactly the chosen target and busts past it", () => {
    const config = configWith({});
    expect(engineAfter([60, 0, 41], config).state().winningSideKey).toBe("A");
    expect(
      seatOf(engineAfter([60, 0, 42], config).state(), "p1"),
    ).toMatchObject({ total: 60, busts: 1 });
  });

  describe("double finish", () => {
    const config = configWith({ finish: "DOUBLE" });

    it("wins only when the last scoring dart is a double or the inner bull", () => {
      const after = (...visit: DartObservation[]) =>
        engineAfter([61, 0, ...visit], config).state();
      expect(after(s(10), s(10), d(10)).status).toBe("COMPLETE");
      expect(after(s(20), d(10), miss).status).toBe("COMPLETE");
      expect(after(d(10), s(10), s(10))).toMatchObject({
        status: "IN_PROGRESS",
      });
      expect(seatOf(after(d(10), s(10), s(10)), "p1")).toMatchObject({
        total: 61,
        busts: 1,
      });
      const bullseye = dart(25, "INNER_BULL");
      expect(
        engineAfter([51, 0, miss, miss, bullseye], config).state(),
      ).toMatchObject({ status: "COMPLETE" });
    });

    it("busts a visit that leaves 1", () => {
      expect(
        seatOf(engineAfter([60, 0, 40], config).state(), "p1"),
      ).toMatchObject({ total: 60, busts: 1 });
    });

    it("takes a keypad total at its word", () => {
      expect(engineAfter([61, 0, 40], config).state().status).toBe("COMPLETE");
    });
  });

  describe("a kill that costs a turn", () => {
    it("keeps the victim's score and passes their next turn over", () => {
      const engine = engineAfter(
        [40, 20, 0],
        configWith({ kill: "SKIP_TURN" }),
      );
      engine.record(20);
      const state = engine.state();
      expect(seatOf(state, "p1")).toMatchObject({
        total: 40,
        killsSuffered: 1,
      });
      expect(state.activeParticipantRef).toBe("p2");
      engine.record(5);
      expect(engine.state().activeParticipantRef).toBe("p1");
    });

    it("kills once per arrival: a scoreless visit on the same total is no second kill", () => {
      const engine = engineAfter(
        [40, 40, 0],
        configWith({ kill: "SKIP_TURN" }),
      );
      expect(seatOf(engine.state(), "p2").killsMade).toBe(1);
      expect(engine.state().activeParticipantRef).toBe("p1");
    });

    it("skips every killed seat with more than two at the table", () => {
      const engine = engineAfter(
        [30, 20, 10, 0, 10],
        configWith({ kill: "SKIP_TURN" }, 3),
      );
      expect(seatOf(engine.state(), "p1").killsSuffered).toBe(1);
      expect(engine.state().activeParticipantRef).toBe("p3");
      engine.record(20);
      expect(engine.state().activeParticipantRef).toBe("p3");
    });

    it("undo gives the turn back", () => {
      const engine = engineAfter([40, 40], configWith({ kill: "SKIP_TURN" }));
      expect(engine.state().activeParticipantRef).toBe("p2");
      engine.undo();
      expect(engine.state().activeParticipantRef).toBe("p2");
      expect(seatOf(engine.state(), "p1").killsSuffered).toBe(0);
    });
  });
});
