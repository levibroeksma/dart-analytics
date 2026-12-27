import { describe, it, expect } from "vitest";
import {
  CastleEngine,
  castleBricks,
  castleEngineFactory,
  castleVisitHits,
  foldCastleState,
} from "@modules/game/castle.engine.module";
import { getEngineFactory } from "@modules/game/engine.registry";
import type { CastleState, DartObservation, DartZoneKey } from "@modules/types";
import type { CastleSnapshot, CastleV2Snapshot, Seated } from "@lib/types";

const config: Seated<CastleSnapshot> = {
  bricks: 15,
  seatNumbers: [20, 19],
  seats: [
    {
      participantRef: "p1",
      displayName: "Levi",
      sideKey: "A",
      participantTypeKey: "PLAYER",
    },
    {
      participantRef: "p2",
      displayName: "Guest",
      sideKey: "B",
      participantTypeKey: "GUEST",
    },
  ],
};

function dart(
  hitTargetNumber: number | null,
  hitZoneKey: DartZoneKey,
): DartObservation {
  return { hitTargetNumber, hitZoneKey, locationX: null, locationY: null };
}

const s = (n: number) => dart(n, "OUTER_SINGLE");
const d = (n: number) => dart(n, "DOUBLE");
const t = (n: number) => dart(n, "TREBLE");
const miss = dart(null, "MISS");
const bull = dart(25, "INNER_BULL");

function engineAfter(observations: DartObservation[]): CastleEngine {
  const engine = new CastleEngine(config);
  for (const observation of observations) engine.record(observation);
  return engine;
}

const seatA = (state: CastleState) => state.seats[0];
const seatB = (state: CastleState) => state.seats[1];

describe("castleBricks", () => {
  it("is 1 for a single, 2 for a double, 3 for a treble, else 0", () => {
    expect(castleBricks(s(20))).toBe(1);
    expect(castleBricks(dart(20, "INNER_SINGLE"))).toBe(1);
    expect(castleBricks(d(20))).toBe(2);
    expect(castleBricks(t(20))).toBe(3);
    expect(castleBricks(bull)).toBe(0);
    expect(castleBricks(miss)).toBe(0);
  });
});

describe("castle engine", () => {
  it("registers CASTLE_V1 as a SHARED engine", () => {
    expect(getEngineFactory("CASTLE_V1")).toBe(castleEngineFactory);
    expect(castleEngineFactory.stageOwnership).toBe("SHARED");
  });

  it("opens on seat 0 with empty castles on each seat's number", () => {
    const state = new CastleEngine(config).state();
    expect(state.activeParticipantRef).toBe("p1");
    expect(state.status).toBe("IN_PROGRESS");
    expect(state.seats.map((seat) => [seat.number, seat.bricks])).toEqual([
      [20, 0],
      [19, 0],
    ]);
  });

  it("builds on the own number by ring and passes the turn after 3 darts", () => {
    const engine = engineAfter([s(20), d(20), t(20)]);
    const state = engine.state();
    expect(seatA(state)).toMatchObject({ bricks: 6, built: 6, visits: 1 });
    expect(state.activeParticipantRef).toBe("p2");
    expect(engine.facts().turns[0].completedAt).not.toBeNull();
  });

  it("attacks the other seat's number, floored at 0, counting only bricks taken", () => {
    const state = engineAfter([t(20), t(20), miss, d(20), miss, miss]).state();
    expect(seatA(state).bricks).toBe(4);
    expect(seatB(state).removed).toBe(2);
    const floored = engineAfter([
      s(20),
      miss,
      miss,
      t(20),
      t(20),
      miss,
    ]).state();
    expect(seatA(floored).bricks).toBe(0);
    expect(seatB(floored).removed).toBe(1);
  });

  it("ignores bulls, misses and numbers no seat owns", () => {
    const state = engineAfter([bull, miss, t(5)]).state();
    expect(state.seats.every((seat) => seat.bricks === 0)).toBe(true);
    expect(seatA(state)).toMatchObject({ built: 0, removed: 0, visits: 1 });
  });

  it("caps a castle at 15; the excess is not counted as built", () => {
    const pass = [miss, miss, miss];
    const state = engineAfter([
      ...[t(20), t(20), t(20)],
      ...pass,
      ...[t(20), s(20), miss],
      ...pass,
      t(20),
    ]).state();
    expect(seatA(state)).toMatchObject({ bricks: 15, built: 15 });
  });

  it("ends on the 15th brick, leaving the visit's last dart unthrown", () => {
    const engine = engineAfter([
      t(20),
      t(20),
      t(20),
      miss,
      miss,
      miss,
      t(20),
      t(20),
    ]);
    const state = engine.state();
    expect(state.status).toBe("COMPLETE");
    expect(state.winningSideKey).toBe("A");
    expect(state.activeParticipantRef).toBe("p1");
    expect(engine.facts().turns.at(-1)?.darts).toHaveLength(2);
    expect(engine.facts().turns.at(-1)?.completedAt).not.toBeNull();
    expect(() => engine.record(miss)).toThrow();
  });

  it("predicts the winning dart, and only for the thrower's own number", () => {
    const engine = engineAfter([t(20), t(20), t(20), miss, miss, miss, t(20)]);
    expect(engine.wouldComplete(t(20))).toBe(true);
    expect(engine.wouldComplete(s(20))).toBe(false);
    expect(engine.wouldComplete(t(19))).toBe(false);
  });

  it("folds the same state from its own facts", () => {
    const engine = engineAfter([t(20), d(19), s(5), miss]);
    expect(foldCastleState(engine.facts(), config)).toEqual(engine.state());
  });

  it("projects each seat as its number and tallies only (foldEliminationRace)", () => {
    const state = foldCastleState({ stages: [], turns: [] }, config);
    expect(Object.keys(state.seats[0]).sort()).toEqual([
      "bricks",
      "built",
      "crowned",
      "number",
      "participantRef",
      "removed",
      "sideKey",
      "visits",
    ]);
  });
});

describe("Castle V2", () => {
  const rules = (over: Partial<CastleV2Snapshot>) => ({
    ...config,
    bricks: 10 as const,
    finishOnBull: false,
    ...over,
  });
  const after = (
    observations: DartObservation[],
    chosen: ReturnType<typeof rules>,
  ) => {
    const engine = new CastleEngine(chosen);
    for (const observation of observations) engine.record(observation);
    return engine;
  };
  const NINE = [t(20), t(20), t(20), miss, miss, miss];

  it("wins on the chosen number of bricks", () => {
    const state = after([...NINE, s(20)], rules({})).state();
    expect(state).toMatchObject({ status: "COMPLETE", winningSideKey: "A" });
  });

  it("needs a bull with a full castle when it finishes there", () => {
    const engine = after([...NINE, bull, s(20)], rules({ finishOnBull: true }));
    expect(engine.state().status).toBe("IN_PROGRESS");
    expect(engine.wouldComplete(bull)).toBe(true);
    engine.record(dart(25, "OUTER_BULL"));
    expect(engine.state()).toMatchObject({
      status: "COMPLETE",
      winningSideKey: "A",
    });
  });

  it("drops the bull finish when the castle is no longer full", () => {
    const full = [...NINE, s(20), miss, miss, s(20), miss, miss];
    const engine = after(full, rules({ finishOnBull: true }));
    expect(engine.state().seats[0].bricks).toBe(9);
    expect(engine.wouldComplete(bull)).toBe(false);
  });

  it("marks the darts of a visit that changed a castle", () => {
    const chosen = rules({ finishOnBull: true });
    const engine = after([...NINE, bull, s(20), bull], chosen);
    expect(castleVisitHits(engine.facts(), chosen)).toEqual([
      false,
      true,
      true,
    ]);
    expect(castleVisitHits({ stages: [], turns: [] }, chosen)).toEqual([]);
  });
});
