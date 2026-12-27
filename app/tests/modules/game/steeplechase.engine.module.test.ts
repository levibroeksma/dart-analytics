import { describe, expect, it } from "vitest";
import { STEEPLECHASE_DEFAULTS } from "@lib/game/rulesets/default-settings";
import { getEngineFactory } from "@modules/game/engine.registry";
import {
  STEEPLECHASE_COURSE,
  SteeplechaseEngine,
  clearingZones,
  foldSteeplechaseState,
  isSteeplechaseClear,
  rankSteeplechaseSeats,
  steeplechaseEngineFactory,
} from "@modules/game/steeplechase.engine.module";
import type { SteeplechaseV2Snapshot } from "@lib/types";
import type { BoardTarget, DartObservation, DartZoneKey } from "@modules/types";

const seat = (n: number) => ({
  participantRef: `p${n}`,
  displayName: `P${n}`,
  sideKey: "ABCD"[n - 1],
  participantTypeKey: n === 1 ? ("PLAYER" as const) : ("GUEST" as const),
});
const config = (count = 2) => ({
  seats: Array.from({ length: count }, (_, i) => seat(i + 1)),
});

const dart = (number: number | null, zone: DartZoneKey): DartObservation => ({
  hitTargetNumber: number,
  hitZoneKey: zone,
  locationX: null,
  locationY: null,
});
const miss = dart(null, "MISS");
const zonesOf = (
  number: number,
  settings: Partial<SteeplechaseV2Snapshot> = {},
) => clearingZones(number, { ...STEEPLECHASE_DEFAULTS, ...settings });
const clear = (number: number) => dart(number, zonesOf(number)[0]);

/** Darts that clear the first `count` course segments, one visit each, for the active seat. */
function clearRun(count: number): DartObservation[] {
  return STEEPLECHASE_COURSE.slice(0, count).map(clear);
}

describe("clearingZones", () => {
  it("is the treble on the four fences, the inner bull on the bull, else the inner single", () => {
    expect([13, 17, 8, 5].map((number) => zonesOf(number))).toEqual([
      ["TREBLE"],
      ["TREBLE"],
      ["TREBLE"],
      ["TREBLE"],
    ]);
    expect(zonesOf(25)).toEqual(["INNER_BULL"]);
    expect(zonesOf(20)).toEqual(["INNER_SINGLE"]);
  });

  it.each([
    [2, [13, 5]],
    [4, [13, 17, 8, 5]],
    [7, [13, 6, 15, 17, 19, 8, 5]],
  ] as const)(
    "asks the treble on the course of %i fences",
    (fences, numbers) => {
      expect(
        STEEPLECHASE_COURSE.filter(
          (number) => zonesOf(number, { fences })[0] === "TREBLE",
        ),
      ).toEqual(numbers);
    },
  );

  it("takes both singles and both bulls when the settings say so", () => {
    expect(zonesOf(20, { clearWith: "ANY_SINGLE" })).toEqual([
      "INNER_SINGLE",
      "OUTER_SINGLE",
    ]);
    expect(zonesOf(25, { finish: "EITHER_BULL" })).toEqual([
      "INNER_BULL",
      "OUTER_BULL",
    ]);
  });
});

describe("isSteeplechaseClear", () => {
  const clears = (target: BoardTarget, observation: DartObservation) =>
    isSteeplechaseClear(target, observation, STEEPLECHASE_DEFAULTS);

  it("clears a regular segment only with the inner single", () => {
    const target = { kind: "NUMBER" as const, number: 20 };
    expect(clears(target, dart(20, "INNER_SINGLE"))).toBe(true);
    expect(clears(target, dart(20, "OUTER_SINGLE"))).toBe(false);
    expect(clears(target, dart(20, "TREBLE"))).toBe(false);
    expect(clears(target, dart(20, "DOUBLE"))).toBe(false);
    expect(clears(target, dart(1, "INNER_SINGLE"))).toBe(false);
  });

  it("clears a fence only with its treble and the bull only with the inner bull", () => {
    expect(clears({ kind: "NUMBER", number: 13 }, dart(13, "TREBLE"))).toBe(
      true,
    );
    expect(
      clears({ kind: "NUMBER", number: 13 }, dart(13, "INNER_SINGLE")),
    ).toBe(false);
    expect(clears({ kind: "BULL" }, dart(25, "INNER_BULL"))).toBe(true);
    expect(clears({ kind: "BULL" }, dart(25, "OUTER_BULL"))).toBe(false);
  });
});

describe("SteeplechaseEngine under STEEPLECHASE_V2", () => {
  const settings = {
    ...config(),
    fences: 2,
    clearWith: "ANY_SINGLE",
    visitsPerNumber: 2,
    finish: "EITHER_BULL",
  } as const;

  it("is built for the version", () => {
    expect(getEngineFactory("STEEPLECHASE_V2")?.rulesetVersionKey).toBe(
      "STEEPLECHASE_V2",
    );
  });

  it("clears a number with its outer single", () => {
    const engine = new SteeplechaseEngine(settings);
    engine.record(dart(20, "OUTER_SINGLE"));
    expect(engine.state().seats[0]).toMatchObject({ cleared: 1, target: 1 });
  });

  it("puts a seat out after the chosen visits on one number", () => {
    const engine = new SteeplechaseEngine(settings);
    for (let i = 0; i < 9; i += 1) engine.record(miss);
    expect(engine.state().seats.map((s) => s.status)).toEqual([
      "OUT",
      "IN_PROGRESS",
    ]);
  });

  it("finishes on the outer bull", () => {
    const engine = new SteeplechaseEngine({ ...settings, seats: [seat(1)] });
    for (const number of STEEPLECHASE_COURSE.slice(0, -1))
      engine.record(dart(number, zonesOf(number, settings)[0]));
    expect(engine.wouldComplete(dart(25, "OUTER_BULL"))).toBe(true);
    engine.record(dart(25, "OUTER_BULL"));
    expect(engine.state().status).toBe("COMPLETE");
  });
});

describe("SteeplechaseEngine", () => {
  it("starts every seat on 20 with seat 1 to throw", () => {
    const state = new SteeplechaseEngine(config()).state();
    expect(state.activeParticipantRef).toBe("p1");
    expect(state.seats.map((s) => s.target)).toEqual([20, 20]);
    expect(state.status).toBe("IN_PROGRESS");
  });

  it("ends the visit on the clearing dart and moves the seat on one", () => {
    const engine = new SteeplechaseEngine(config());
    engine.record(miss);
    engine.record(clear(20));
    const state = engine.state();
    expect(state.activeParticipantRef).toBe("p2");
    expect(state.seats[0]).toMatchObject({
      target: 1,
      cleared: 1,
      stalls: 0,
      visits: 1,
    });
    expect(engine.facts().turns[0].darts).toHaveLength(2);
  });

  it("puts a seat out after three blank visits and passes over it", () => {
    const engine = new SteeplechaseEngine(config(3));
    for (let visit = 0; visit < 3; visit += 1) {
      for (let i = 0; i < 3; i += 1) engine.record(miss);
      engine.record(clear(STEEPLECHASE_COURSE[visit]));
      engine.record(clear(STEEPLECHASE_COURSE[visit]));
    }
    const state = engine.state();
    expect(state.seats[0].status).toBe("OUT");
    expect(state.seats[0].visits).toBe(3);
    expect(state.activeParticipantRef).toBe("p2");
    engine.record(clear(4));
    engine.record(clear(4));
    expect(engine.state().activeParticipantRef).toBe("p2");
  });

  it("restarts the stall count after a clear", () => {
    const engine = new SteeplechaseEngine({ seats: [seat(1)] });
    for (let i = 0; i < 6; i += 1) engine.record(miss);
    engine.record(clear(20));
    expect(engine.state().seats[0]).toMatchObject({ stalls: 0, target: 1 });
  });

  it("wins at once for the first seat to clear the inner bull", () => {
    const engine = new SteeplechaseEngine(config());
    const run = clearRun(STEEPLECHASE_COURSE.length);
    for (const [index, d] of run.entries()) {
      if (index === run.length - 1) expect(engine.wouldComplete(d)).toBe(true);
      engine.record(d);
      if (index < run.length - 1) engine.record(miss);
      if (index < run.length - 1) engine.record(miss);
      if (index < run.length - 1) engine.record(miss);
    }
    const state = engine.state();
    expect(state.status).toBe("COMPLETE");
    expect(state.winningSideKey).toBe("A");
    expect(state.seats[0]).toMatchObject({ status: "FINISHED", cleared: 21 });
    expect(() => engine.record(miss)).toThrow();
  });

  it("lets a lone seat play on, and gives the furthest the win when all fall", () => {
    const engine = new SteeplechaseEngine(config());
    engine.record(clear(20));
    for (let visit = 0; visit < 3; visit += 1) {
      for (let i = 0; i < 3; i += 1) engine.record(miss);
      if (visit < 2) {
        for (let i = 0; i < 3; i += 1) engine.record(miss);
      }
    }
    expect(engine.state().seats[1].status).toBe("OUT");
    expect(engine.state().status).toBe("IN_PROGRESS");
    expect(engine.state().activeParticipantRef).toBe("p1");
    engine.record(miss);
    engine.record(miss);
    expect(engine.wouldComplete(miss)).toBe(true);
    engine.record(miss);
    const state = engine.state();
    expect(state.status).toBe("COMPLETE");
    expect(state.winningSideKey).toBe("A");
  });

  it("refuses every dart once a seat has won", () => {
    const engine = new SteeplechaseEngine({ ...config(), seats: [seat(1)] });
    for (const observation of clearRun(21)) engine.record(observation);
    expect(engine.state().status).toBe("COMPLETE");
    expect(() => engine.record(miss)).toThrow(/ended/);
  });

  it("is registered and folds the same from facts", () => {
    const engine = steeplechaseEngineFactory.create(config());
    engine.record(clear(20));
    expect(foldSteeplechaseState(engine.facts(), config())).toEqual(
      engine.state(),
    );
  });
});

describe("rankSteeplechaseSeats", () => {
  const base = {
    participantRef: "x",
    sideKey: "A",
    position: 0,
    target: 20,
    stalls: 0,
    visits: 0,
    dartsInVisit: 0,
  };
  it("puts the finisher first, then further, still-in before out, later out before earlier", () => {
    const ranked = rankSteeplechaseSeats([
      { ...base, sideKey: "A", cleared: 3, status: "OUT", outOrder: 4 },
      { ...base, sideKey: "B", cleared: 3, status: "OUT", outOrder: 9 },
      {
        ...base,
        sideKey: "C",
        cleared: 3,
        status: "IN_PROGRESS",
        outOrder: null,
      },
      {
        ...base,
        sideKey: "D",
        cleared: 21,
        status: "FINISHED",
        outOrder: null,
      },
    ]);
    expect(ranked.map((s) => s.sideKey)).toEqual(["D", "C", "B", "A"]);
  });
});
