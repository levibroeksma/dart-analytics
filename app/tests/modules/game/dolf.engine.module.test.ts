import { describe, it, expect } from "vitest";
import {
  DolfEngine,
  dolfDartKind,
  dolfEngineFactory,
  foldDolfState,
  walkDolfHole,
} from "@modules/game/dolf.engine.module";
import { getEngineFactory } from "@modules/game/engine.registry";
import type { DartObservation, DartZoneKey } from "@modules/types";
import type { DolfSnapshot, DolfV2Snapshot, Seated } from "@lib/types";

const SEATS = [
  {
    participantRef: "p1",
    displayName: "Levi",
    sideKey: "A",
    participantTypeKey: "PLAYER" as const,
  },
  {
    participantRef: "p2",
    displayName: "Guest",
    sideKey: "B",
    participantTypeKey: "GUEST" as const,
  },
];

const NINE = (
  holes: DolfV2Snapshot["holes"],
  bullBonus = true,
): Seated<DolfV2Snapshot> => ({ holes, bullBonus, seats: SEATS });

const CONFIG: Seated<DolfSnapshot> = { holes: 20, seats: SEATS };

function dart(
  hitTargetNumber: number | null,
  hitZoneKey: DartZoneKey,
): DartObservation {
  return { hitTargetNumber, hitZoneKey, locationX: null, locationY: null };
}

const t = (n: number) => dart(n, "TREBLE");
const d = (n: number) => dart(n, "DOUBLE");
const s = (n: number) => dart(n, "OUTER_SINGLE");
const innerBull = dart(25, "INNER_BULL");
const outerBull = dart(25, "OUTER_BULL");
const miss = dart(null, "MISS");

/** Plays every hole for both seats: `a` and `b` give one hole's three darts. */
function playRound(
  engine: DolfEngine,
  a: (hole: number) => DartObservation,
  b: (hole: number) => DartObservation,
  holes = 20,
  firstHole = 1,
) {
  for (let hole = firstHole; hole <= holes; hole += 1) {
    for (let i = 0; i < 3; i += 1) engine.record(a(hole));
    for (let i = 0; i < 3; i += 1) engine.record(b(hole));
  }
}

describe("dolfDartKind", () => {
  it("names a dart against the hole's number", () => {
    expect(dolfDartKind(t(4), 4, true)).toBe("EAGLE");
    expect(dolfDartKind(d(4), 4, true)).toBe("BIRDIE");
    expect(dolfDartKind(s(4), 4, true)).toBe("PAR");
    expect(dolfDartKind(dart(4, "INNER_SINGLE"), 4, true)).toBe("PAR");
    expect(dolfDartKind(dart(4, "SINGLE"), 4, true)).toBe("PAR");
    expect(dolfDartKind(t(20), 4, true)).toBe("BOGEY");
    expect(dolfDartKind(miss, 4, true)).toBe("BOGEY");
    expect(dolfDartKind(innerBull, 4, true)).toBe("BONUS");
    expect(dolfDartKind(outerBull, 4, true)).toBe("RETHROW");
  });
});

describe("walkDolfHole", () => {
  it("scores three counted darts and closes the hole", () => {
    expect(walkDolfHole([t(1), d(1), miss], 1, true)).toEqual({
      score: -2,
      names: { EAGLE: 1, BIRDIE: 1, PAR: 0, BOGEY: 1 },
      bonusDarts: 0,
      dartsLeft: 0,
      done: true,
    });
  });

  it("gives two extra darts per inner bull, stacking", () => {
    const walk = walkDolfHole([innerBull, s(2), innerBull, s(2)], 2, true);
    expect(walk).toMatchObject({
      score: 0,
      bonusDarts: 4,
      dartsLeft: 3,
      done: false,
    });
  });

  it("counts an outer bull as nothing", () => {
    expect(
      walkDolfHole([outerBull, outerBull, t(3), t(3)], 3, true),
    ).toMatchObject({
      score: -4,
      dartsLeft: 1,
      done: false,
    });
  });
});

describe("DolfEngine", () => {
  it("registers DOLF_V1 with PER_SEAT stages", () => {
    expect(getEngineFactory("DOLF_V1")).toBe(dolfEngineFactory);
    expect(dolfEngineFactory.stageOwnership).toBe("PER_SEAT");
  });

  it("passes to the next seat after three counted darts", () => {
    const engine = new DolfEngine(CONFIG);
    engine.record(t(1));
    engine.record(outerBull);
    expect(engine.state().seats[0]).toMatchObject({
      holeSoFar: -2,
      dartsLeft: 2,
      dartsInVisit: 2,
    });
    engine.record(d(1));
    engine.record(s(1));
    expect(engine.state().seats[0]).toMatchObject({
      total: -3,
      holeScores: [-3],
      visits: 1,
      hole: 2,
      dartsLeft: 3,
    });
    expect(engine.state().activeParticipantRef).toBe("p2");
  });

  it("keeps the visit open for bonus darts", () => {
    const engine = new DolfEngine(CONFIG);
    engine.record(innerBull);
    engine.record(s(1));
    engine.record(s(1));
    expect(engine.state().activeParticipantRef).toBe("p1");
    engine.record(t(1));
    engine.record(miss);
    expect(engine.state().seats[0]).toMatchObject({
      total: -1,
      bonusDarts: 2,
      visits: 1,
    });
    expect(engine.state().activeParticipantRef).toBe("p2");
  });

  it("ends after hole 20 with the lowest total winning", () => {
    const engine = new DolfEngine(CONFIG);
    playRound(engine, d, s);
    expect(engine.state()).toMatchObject({
      status: "COMPLETE",
      winningSideKey: "A",
    });
    expect(engine.state().seats.map((seat) => seat.total)).toEqual([-60, 0]);
    expect(engine.state().seats[0].names.BIRDIE).toBe(60);
    expect(() => engine.record(s(1))).toThrow();
  });

  it("reports level lowest totals as a tie", () => {
    const engine = new DolfEngine(CONFIG);
    playRound(engine, s, s);
    expect(engine.state()).toMatchObject({
      status: "TIE",
      winningSideKey: null,
    });
  });

  it("predicts the dart that ends the game, not a bonus-earning one", () => {
    const engine = new DolfEngine(CONFIG);
    playRound(engine, s, s, 20 - 1);
    for (let i = 0; i < 3; i += 1) engine.record(s(20));
    engine.record(s(20));
    engine.record(s(20));
    expect(engine.wouldComplete(innerBull)).toBe(false);
    expect(engine.wouldComplete(outerBull)).toBe(false);
    expect(engine.wouldComplete(miss)).toBe(true);
  });

  it("folds the same state from its facts and rehydrates", () => {
    const engine = new DolfEngine(CONFIG);
    engine.record(innerBull);
    engine.record(t(1));
    expect(foldDolfState(engine.facts(), CONFIG)).toEqual(engine.state());
    const again = dolfEngineFactory.create(CONFIG, engine.facts());
    expect(again.state()).toEqual(engine.state());
  });

  it("undoes the dart that closed a hole", () => {
    const engine = new DolfEngine(CONFIG);
    for (let i = 0; i < 3; i += 1) engine.record(s(1));
    expect(engine.undo()).toBe(true);
    expect(engine.state().seats[0]).toMatchObject({
      visits: 0,
      dartsInVisit: 2,
    });
    expect(engine.state().activeParticipantRef).toBe("p1");
  });
});

describe("DOLF_V2", () => {
  it("counts both bulls as a bogey with the bonus off", () => {
    expect(dolfDartKind(innerBull, 4, false)).toBe("BOGEY");
    expect(dolfDartKind(outerBull, 4, false)).toBe("BOGEY");
    const engine = new DolfEngine(NINE("ALL", false));
    for (const each of [innerBull, outerBull, s(1)]) engine.record(each);
    expect(engine.state().seats[0]).toMatchObject({ total: 2, bonusDarts: 0 });
    expect(engine.state().activeParticipantRef).toBe("p2");
  });

  it("ends a front nine after hole 9", () => {
    const engine = new DolfEngine(NINE("FRONT_NINE"));
    playRound(engine, d, s, 8);
    expect(engine.state().status).toBe("IN_PROGRESS");
    playRound(engine, d, s, 9, 9);
    expect(engine.state()).toMatchObject({
      status: "COMPLETE",
      winningSideKey: "A",
    });
  });

  it("plays a back nine on holes 11 to 19", () => {
    const engine = new DolfEngine(NINE("BACK_NINE"));
    expect(engine.state().seats[0]).toMatchObject({
      hole: 11,
      firstHole: 11,
      lastHole: 19,
    });
    playRound(engine, s, d, 19, 11);
    expect(engine.state()).toMatchObject({
      status: "COMPLETE",
      winningSideKey: "B",
    });
    expect(engine.state().seats[1].total).toBe(-27);
  });
});
