import { describe, it, expect } from "vitest";
import {
  GoldHuntEngine,
  foldGoldHuntState,
  goldHuntEngineFactory,
  goldHuntVisitResult,
  walkGoldHuntDarts,
} from "@modules/game/gold-hunt.engine.module";
import { getEngineFactory } from "@modules/game/engine.registry";
import type {
  DartObservation,
  DartZoneKey,
  GoldHuntState,
} from "@modules/types";
import type { Seated, GoldHuntSnapshot, GoldHuntV2Snapshot } from "@lib/types";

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

const config = (rounds = 10): Seated<GoldHuntSnapshot> => ({
  rounds,
  target: 181,
  goldPerHit: 3,
  seats: SEATS,
});

function dart(
  hitTargetNumber: number | null,
  hitZoneKey: DartZoneKey,
): DartObservation {
  return { hitTargetNumber, hitZoneKey, locationX: null, locationY: null };
}

const s = (n: number) => dart(n, "OUTER_SINGLE");
const t = (n: number) => dart(n, "TREBLE");
const miss = dart(null, "MISS");
const pass = [miss, miss, miss];

function engineAfter(
  observations: DartObservation[],
  snapshot: Seated<GoldHuntSnapshot | GoldHuntV2Snapshot> = config(),
): GoldHuntEngine {
  const engine = new GoldHuntEngine(snapshot);
  for (const observation of observations) engine.record(observation);
  return engine;
}

const seatA = (state: GoldHuntState) => state.seats[0];

describe("walkGoldHuntDarts", () => {
  it("adds each dart's board score to the running score", () => {
    expect(walkGoldHuntDarts(0, [{ score: 60 }, { score: 20 }])).toEqual({
      running: 80,
      gold: 0,
      wraps: 0,
    });
  });

  it("earns 3 gold on exactly 181 and carries on from 0", () => {
    expect(walkGoldHuntDarts(121, [{ score: 60 }, { score: 20 }])).toEqual({
      running: 20,
      gold: 3,
      wraps: 0,
    });
  });

  it("wraps an overshoot to the total minus 181, with no gold", () => {
    expect(walkGoldHuntDarts(160, [{ score: 60 }, { score: 5 }])).toEqual({
      running: 44,
      gold: 0,
      wraps: 1,
    });
  });
});

describe("GoldHuntEngine", () => {
  it("registers GOLD_HUNT_V1 with PER_SEAT stages", () => {
    expect(getEngineFactory("GOLD_HUNT_V1")).toBe(goldHuntEngineFactory);
    expect(goldHuntEngineFactory.stageOwnership).toBe("PER_SEAT");
  });

  it("keeps the running score across visits and passes the turn after three darts", () => {
    const state = engineAfter([t(20), t(20), s(1)]).state();
    expect(seatA(state)).toMatchObject({
      running: 121,
      gold: 0,
      visits: 1,
      dartsInVisit: 0,
    });
    expect(state.activeParticipantRef).toBe("p2");
  });

  it("books gold mid-visit: the darts judged one at a time, not as a visit total", () => {
    const state = engineAfter([
      t(20),
      t(20),
      s(1),
      ...pass,
      t(20),
      s(20),
      miss,
    ]).state();
    expect(seatA(state)).toMatchObject({ gold: 3, hits: 1, running: 20 });
  });

  it("counts the open visit's gold live", () => {
    const state = engineAfter([t(20), t(20), s(1), ...pass, t(20)]).state();
    expect(seatA(state)).toMatchObject({
      gold: 3,
      running: 0,
      dartsInVisit: 1,
    });
  });

  it("wraps an overshoot and counts it", () => {
    const state = engineAfter([t(20), t(20), t(20), ...pass, t(20)]).state();
    expect(seatA(state)).toMatchObject({ running: 59, wraps: 1, gold: 0 });
  });

  it("ends after every seat's last round: most gold wins", () => {
    const gold = [t(20), t(20), s(1), ...pass, t(20), s(20), miss];
    const engine = engineAfter([...gold, ...Array(20).fill(miss)], config(5));
    expect(engine.state().status).toBe("IN_PROGRESS");
    engine.record(miss);
    expect(engine.state()).toMatchObject({
      status: "COMPLETE",
      winningSideKey: "A",
    });
  });

  it("calls equal most gold a TIE with no winner", () => {
    const engine = engineAfter(Array(30).fill(miss), config(5));
    expect(engine.state()).toMatchObject({
      status: "TIE",
      winningSideKey: null,
    });
  });

  it("refuses darts once the game has ended", () => {
    const engine = engineAfter(Array(30).fill(miss), config(5));
    expect(() => engine.record(miss)).toThrow();
  });

  it("predicts the final dart of the last round", () => {
    const engine = engineAfter(Array(29).fill(miss), config(5));
    expect(engine.wouldComplete(miss)).toBe(true);
    const early = engineAfter(Array(28).fill(miss), config(5));
    expect(early.wouldComplete(miss)).toBe(false);
  });

  it("folds the same state from its facts", () => {
    const engine = engineAfter([t(20), t(20), t(20)]);
    expect(foldGoldHuntState(engine.facts(), config())).toEqual(engine.state());
  });
});

describe("goldHuntVisitResult", () => {
  const seat = {
    participantRef: "p1",
    sideKey: "A",
    gold: 0,
    visitGold: [],
    running: 0,
    wraps: 0,
    hits: 0,
    visits: 0,
    dartsInVisit: 0,
  };

  it("names Gold, Wrap or 0", () => {
    expect(goldHuntVisitResult(seat, { ...seat, gold: 3 })).toBe("Gold");
    expect(goldHuntVisitResult(seat, { ...seat, wraps: 1 })).toBe("Wrap");
    expect(goldHuntVisitResult(seat, seat)).toBe("0");
  });
});

describe("gold hunt V2, equal gold", () => {
  const withEqualGold = (
    equalGold: GoldHuntV2Snapshot["equalGold"],
  ): Seated<GoldHuntV2Snapshot> => ({ ...config(5), equalGold });
  const level = Array.from({ length: 10 }, () => pass).flat();
  const gold = [t(20), t(20), t(20)];

  it("registers GOLD_HUNT_V2 beside V1", () => {
    expect(getEngineFactory("GOLD_HUNT_V2")?.rulesetVersionKey).toBe(
      "GOLD_HUNT_V2",
    );
  });

  it("draws, or plays on in extra rounds", () => {
    expect(engineAfter(level, withEqualGold("DRAW")).state().status).toBe(
      "TIE",
    );
    const engine = engineAfter(level, withEqualGold("EXTRA_ROUND"));
    expect(engine.state()).toMatchObject({
      status: "IN_PROGRESS",
      activeParticipantRef: "p1",
    });
    for (const dart of [...gold, ...pass, s(1)]) engine.record(dart);
    expect(seatA(engine.state())).toMatchObject({ gold: 3, running: 0 });
    for (const dart of [miss, miss, miss, miss]) engine.record(dart);
    expect(engine.wouldComplete(miss)).toBe(true);
    engine.record(miss);
    expect(engine.state()).toMatchObject({
      status: "COMPLETE",
      winningSideKey: "A",
    });
    expect(seatA(engine.state()).visitGold).toEqual([0, 0, 0, 0, 0, 0, 3]);
  });
});
