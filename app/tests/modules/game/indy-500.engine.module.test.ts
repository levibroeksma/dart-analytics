import { describe, it, expect } from "vitest";
import {
  Indy500Engine,
  foldIndy500State,
  indy500EngineFactory,
  indy500RulesOf,
  indy500VisitResult,
  walkIndy500Visit,
} from "@modules/game/indy-500.engine.module";
import { boardScore } from "@modules/game/board-progression.module";
import { getEngineFactory } from "@modules/game/engine.registry";
import { seededUniform } from "@modules/game/seeded-rng.module";
import { randomObservation } from "./support/engine-oracle";
import type {
  DartObservation,
  DartZoneKey,
  Indy500SeatState,
  Indy500State,
} from "@modules/types";
import type { Indy500Snapshot, Indy500V2Snapshot, Seated } from "@lib/types";

function configOf(count: number): Seated<Indy500Snapshot> {
  const sides = ["A", "B", "C", "D"];
  return {
    target: 500,
    pitInterval: 100,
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
  return {
    hitTargetNumber: n,
    hitZoneKey: zone,
    locationX: null,
    locationY: null,
  };
}

const t = (n: number) => dart(n, "TREBLE");
const s = (n: number) => dart(n, "OUTER_SINGLE");
const bull = dart(25, "OUTER_BULL");
const bullseye = dart(25, "INNER_BULL");
const miss = dart(null, "MISS");
const missVisit = [miss, miss, miss];

const fact = (o: DartObservation) => ({
  hitTargetNumber: o.hitTargetNumber,
  hitZoneKey: o.hitZoneKey,
  score: boardScore(o.hitTargetNumber, o.hitZoneKey),
});

function engineAfter(
  darts: DartObservation[],
  config: Seated<Indy500Snapshot | Indy500V2Snapshot> = duel,
): Indy500Engine {
  const engine = new Indy500Engine(config);
  for (const observation of darts) engine.record(observation);
  return engine;
}

const seatOf = (state: Indy500State, ref: string) =>
  state.seats.find((seat) => seat.participantRef === ref)!;

/** p1 throws `p1Visits`, p2 misses a visit after each. */
function p1Throws(...p1Visits: DartObservation[][]): DartObservation[] {
  return p1Visits.flatMap((visit) => [...visit, ...missVisit]);
}

const INDY = indy500RulesOf(duel);

describe("walkIndy500Visit", () => {
  it("scores board scores and notes a crossed threshold", () => {
    expect(
      walkIndy500Visit(80, false, [t(20), s(1), s(1)].map(fact), INDY),
    ).toEqual({
      points: 62,
      owed: false,
      cleared: false,
      crossed: true,
      ended: false,
      bust: false,
    });
  });

  it("while owed: non-bulls score 0, the clearing bull scores 0, later darts count", () => {
    const visit = walkIndy500Visit(
      120,
      true,
      [t(20), bull, bullseye].map(fact),
      INDY,
    );
    expect(visit).toMatchObject({ points: 50, owed: false, cleared: true });
  });

  it("busts at the dart that passes 500 and ends the visit", () => {
    expect(walkIndy500Visit(480, false, [t(20)].map(fact), INDY)).toMatchObject(
      {
        ended: true,
        bust: true,
      },
    );
  });

  it("ends the visit on exactly 500", () => {
    expect(walkIndy500Visit(440, false, [t(20)].map(fact), INDY)).toMatchObject(
      {
        points: 60,
        ended: true,
        bust: false,
      },
    );
  });
});

describe("indy 500 engine", () => {
  it("registers INDY_500_V1 as a PER_SEAT engine", () => {
    expect(getEngineFactory("INDY_500_V1")).toBe(indy500EngineFactory);
    expect(indy500EngineFactory.stageOwnership).toBe("PER_SEAT");
    expect(indy500RulesOf(duel)).toMatchObject({
      target: 500,
      pitInterval: 100,
      pitStop: "BULL",
    });
  });

  it("alternates seats visit by visit and keeps totals apart", () => {
    const state = engineAfter([t(20), t(20), s(1), t(19)]).state();
    expect(seatOf(state, "p1")).toMatchObject({ total: 121, visits: 1 });
    expect(seatOf(state, "p2")).toMatchObject({
      dartsInVisit: 1,
      openPoints: 57,
    });
    expect(state.activeParticipantRef).toBe("p2");
  });

  it("crossing a threshold owes one stop from the next visit; the crossing darts still score", () => {
    const state = engineAfter(p1Throws([t(20), t(20), t(20)])).state();
    expect(seatOf(state, "p1")).toMatchObject({ total: 180, owed: true });
  });

  it("a visit crossing two thresholds still owes one stop", () => {
    const engine = engineAfter(
      p1Throws([t(20), t(20), t(20)], [s(19), bull, t(20)]),
    );
    // visit 2: owed, s19 scores 0, bull clears for 0, t20 scores 60 → 240 crosses 200
    expect(seatOf(engine.state(), "p1")).toMatchObject({
      total: 240,
      pitStops: 1,
      owed: true,
    });
  });

  it("a visit without a bull scores nothing and the stop stays owed", () => {
    const engine = engineAfter(
      p1Throws([t(20), t(20), t(20)], [t(20), t(20), t(20)]),
    );
    expect(seatOf(engine.state(), "p1")).toMatchObject({
      total: 180,
      pitStops: 0,
      owed: true,
    });
  });

  it("shows the stop cleared mid-visit on the open visit", () => {
    const engine = engineAfter([...p1Throws([t(20), t(20), t(20)]), bull]);
    expect(seatOf(engine.state(), "p1")).toMatchObject({
      owed: false,
      owedAtVisitStart: true,
      openPoints: 0,
    });
  });

  it("a bust voids the visit, ends it at once and restores the stop it cleared", () => {
    // p1 to 460 with stops: 180 (owed) → bull,t20,t20 = 300 (owed) → bull,t20,t20 = 420 (owed) → bull,s20,s20 = 460 (owed? 460 crosses nothing)
    const to460 = p1Throws(
      [t(20), t(20), t(20)],
      [bull, t(20), t(20)],
      [bull, t(20), t(20)],
      [bull, s(20), s(20)],
    );
    const before = seatOf(engineAfter(to460).state(), "p1");
    expect(before).toMatchObject({ total: 460, owed: false, pitStops: 3 });
    const engine = engineAfter([...to460, t(20)]);
    const seat = seatOf(engine.state(), "p1");
    expect(seat).toMatchObject({ total: 460, busts: 1, dartsInVisit: 0 });
    expect(engine.state().activeParticipantRef).toBe("p2");
  });

  it("the dart on exactly 500 wins at once", () => {
    const to440 = p1Throws(
      [t(20), t(20), t(20)],
      [bull, t(20), t(20)],
      [bull, t(20), t(20)],
      [bull, s(10), s(10)],
    );
    const engine = engineAfter(to440);
    expect(seatOf(engine.state(), "p1").total).toBe(440);
    expect(engine.wouldComplete(t(20))).toBe(true);
    expect(engine.wouldComplete(t(19))).toBe(false);
    engine.record(t(20));
    expect(engine.state()).toMatchObject({
      status: "COMPLETE",
      winningSideKey: "A",
    });
    expect(engine.isComplete()).toBe(true);
    expect(() => engine.record(miss)).toThrow(/game has ended/);
  });

  it("names a visit's result for the replay", () => {
    const seat = (over: Partial<Indy500SeatState>) =>
      ({ total: 100, busts: 0, pitStops: 1, ...over }) as Indy500SeatState;
    expect(indy500VisitResult(seat({}), seat({ busts: 1 }))).toBe("Bust");
    expect(indy500VisitResult(seat({}), seat({ pitStops: 2 }))).toBe("Pit");
    expect(
      indy500VisitResult(seat({}), seat({ pitStops: 2, total: 140 })),
    ).toBe("Pit +40");
    expect(indy500VisitResult(seat({}), seat({ total: 160 }))).toBe("+60");
    expect(indy500VisitResult(seat({}), seat({}))).toBe("0");
  });

  it("folds an empty log to the starting state", () => {
    expect(foldIndy500State({ stages: [], turns: [] }, duel)).toMatchObject({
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
        const engine = new Indy500Engine(config);
        for (let step = 0; step < 400 && !engine.isComplete(); step += 1) {
          if (rand() < 0.1) engine.undo();
          else engine.record(randomObservation(rand));
          const rebuilt = indy500EngineFactory.create(config, engine.facts());
          expect(rebuilt.state()).toEqual(engine.state());
        }
      }
    },
  );
});

describe("indy 500 V2, the settings", () => {
  const shortTrack: Seated<Indy500V2Snapshot> = {
    ...duel,
    target: 250,
    pitInterval: 50,
    pitStop: "BULL",
  };

  it("registers INDY_500_V2 beside V1", () => {
    expect(getEngineFactory("INDY_500_V2")?.rulesetVersionKey).toBe(
      "INDY_500_V2",
    );
  });

  it("the short track owes a stop every 50 and wins on exactly 250", () => {
    const start = p1Throws([s(20), s(20), s(10)]);
    expect(seatOf(engineAfter(start, shortTrack).state(), "p1").owed).toBe(
      true,
    );
    const visit = [t(20), t(20)].map(fact);
    expect(walkIndy500Visit(130, false, visit, shortTrack)).toMatchObject({
      points: 120,
      ended: true,
      bust: false,
    });
    expect(walkIndy500Visit(131, false, visit, shortTrack).bust).toBe(true);
  });

  it("a chosen double is the only dart that clears a stop", () => {
    const d20 = { ...shortTrack, pitStop: 20 };
    const clears = (...darts: DartObservation[]) =>
      walkIndy500Visit(60, true, darts.map(fact), d20);
    expect(clears(bull, bullseye, s(20))).toMatchObject({
      cleared: false,
      points: 0,
    });
    expect(clears(dart(20, "DOUBLE"), s(20))).toMatchObject({
      cleared: true,
      points: 20,
    });
  });
});
