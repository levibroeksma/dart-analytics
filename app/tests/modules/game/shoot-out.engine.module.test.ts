import { describe, it, expect } from "vitest";
import {
  ShootOutEngine,
  foldShootOutState,
  isShootOutHit,
  lastVisitHits,
  shootOutEngineFactory,
} from "@modules/game/shoot-out.engine.module";
import { getEngineFactory } from "@modules/game/engine.registry";
import type {
  DartObservation,
  DartZoneKey,
  ShootOutState,
} from "@modules/types";
import type { Seated, ShootOutSnapshot, ShootOutV2Snapshot } from "@lib/types";

function configOf(count: number): Seated<ShootOutSnapshot> {
  const sides = ["A", "B", "C", "D"];
  return {
    seats: Array.from({ length: count }, (_, index) => ({
      participantRef: `p${index + 1}`,
      displayName: `Player ${index + 1}`,
      sideKey: sides[index],
      participantTypeKey: "PLAYER" as const,
    })),
  } as Seated<ShootOutSnapshot>;
}

const duel = configOf(2);

function dart(
  hitTargetNumber: number | null,
  hitZoneKey: DartZoneKey,
): DartObservation {
  return { hitTargetNumber, hitZoneKey, locationX: null, locationY: null };
}

const s = (n: number) => dart(n, "OUTER_SINGLE");
const t = (n: number) => dart(n, "TREBLE");
const miss = dart(null, "MISS");
const bull = dart(25, "INNER_BULL");

function engineAfter(observations: DartObservation[], config = duel) {
  const engine = new ShootOutEngine(config);
  for (const observation of observations) engine.record(observation);
  return engine;
}

const seatOf = (state: ShootOutState, ref: string) =>
  state.seats.find((seat) => seat.participantRef === ref)!;

/** Closes 1..n over full visits, alternating seats, three numbers a visit. */
function closingDarts(upTo: number): DartObservation[] {
  const darts: DartObservation[] = [];
  for (let n = 1; n <= upTo; n += 1) darts.push(s(n));
  while (darts.length % 3 !== 0) darts.push(miss);
  return darts;
}

describe("isShootOutHit", () => {
  it("counts any ring of an open number, never a target out of play, a miss or a closed number", () => {
    const open = new Set([1, 20]);
    expect(isShootOutHit(t(20), open)).toBe(true);
    expect(isShootOutHit(s(1), open)).toBe(true);
    expect(isShootOutHit(s(5), open)).toBe(false);
    expect(isShootOutHit(bull, open)).toBe(false);
    expect(isShootOutHit(miss, open)).toBe(false);
  });
});

describe("ShootOutEngine", () => {
  it("is registered for SHOOT_OUT_V1", () => {
    expect(getEngineFactory("SHOOT_OUT_V1")).toBe(shootOutEngineFactory);
  });

  it("scores a visit's hits times the open count at its start", () => {
    const state = engineAfter([t(20), s(19), miss]).state();
    expect(seatOf(state, "p1")).toMatchObject({
      total: 40,
      visits: 1,
      visitScores: [40],
      closed: [20, 19],
    });
    expect(state.open).toHaveLength(18);
    expect(state.multiplier).toBe(18);
    expect(state.activeParticipantRef).toBe("p2");
  });

  it("closes a number for every seat, so a second dart on it is no hit", () => {
    const state = engineAfter([s(20), s(20), miss, s(20), s(19), miss]).state();
    expect(seatOf(state, "p1").total).toBe(20);
    expect(seatOf(state, "p2")).toMatchObject({ total: 19, closed: [19] });
  });

  it("keeps the multiplier fixed for the whole visit", () => {
    const engine = engineAfter([s(1), s(2)]);
    const state = engine.state();
    expect(state.multiplier).toBe(20);
    expect(seatOf(state, "p1")).toMatchObject({
      openPoints: 40,
      dartsInVisit: 2,
      total: 0,
    });
    engine.record(s(3));
    expect(seatOf(engine.state(), "p1").total).toBe(60);
  });

  it("ends at the dart that closes the last number; highest total wins", () => {
    const opening = closingDarts(18);
    const engine = engineAfter([...opening, s(19)]);
    expect(engine.wouldComplete(s(20))).toBe(true);
    expect(engine.wouldComplete(s(1))).toBe(false);
    engine.record(s(20));
    const state = engine.state();
    expect(state.status).toBe("COMPLETE");
    expect(state.open).toEqual([]);
    const totals = state.seats.map((seat) => seat.total);
    const winner = state.seats[totals.indexOf(Math.max(...totals))]!;
    expect(state.winningSideKey).toBe(winner.sideKey);
    expect(() => engine.record(s(1))).toThrow();
  });

  it("reports equal highest totals as a tie with no winner", () => {
    const hitsPerVisit = [3, 3, 2, 1, 1, 3, 1, 3, 2, 1];
    const darts: DartObservation[] = [];
    let next = 1;
    for (const hits of hitsPerVisit) {
      for (let dartIndex = 0; dartIndex < 3; dartIndex += 1) {
        darts.push(dartIndex < hits ? s(next++) : miss);
        if (next > 20) break;
      }
    }
    const state = engineAfter(darts).state();
    expect(state.seats.map((seat) => seat.total)).toEqual([112, 112]);
    expect(state.status).toBe("TIE");
    expect(state.winningSideKey).toBeNull();
  });

  it("folds, rehydrates and undoes to the same state", () => {
    const engine = engineAfter([t(20), s(19), miss, s(18)], configOf(3));
    const three = configOf(3);
    expect(foldShootOutState(engine.facts(), three)).toEqual(engine.state());
    const rebuilt = shootOutEngineFactory.create(three, engine.facts());
    expect(rebuilt.state()).toEqual(engine.state());
    engine.undo();
    expect(seatOf(engine.state(), "p2").closed).toEqual([]);
    expect(engine.state().open).toHaveLength(18);
  });
});

describe("lastVisitHits", () => {
  it("marks each dart of the last turn a hit against the numbers closed before it", () => {
    const engine = engineAfter([s(20), miss, miss, s(20), s(19), s(19)]);
    expect(lastVisitHits(engine.facts().turns, duel)).toEqual([
      false,
      true,
      false,
    ]);
    expect(lastVisitHits([], duel)).toEqual([]);
  });
});

describe("Shoot Out V2", () => {
  const withBull = { ...duel, bull: true } as Seated<ShootOutV2Snapshot>;

  it("plays the bull as a 21st target when it is in play", () => {
    const engine = engineAfter([bull, s(20), miss], withBull);
    const state = engine.state();
    expect(seatOf(state, "p1")).toMatchObject({ total: 42, closed: [25, 20] });
    expect(state.open).toHaveLength(19);
    expect(lastVisitHits(engine.facts().turns, withBull)).toEqual([
      true,
      true,
      false,
    ]);
  });

  it("ends only once the bull is closed too", () => {
    const engine = engineAfter(closingDarts(20), withBull);
    expect(engine.state()).toMatchObject({ status: "IN_PROGRESS", open: [25] });
    expect(engine.wouldComplete(dart(25, "OUTER_BULL"))).toBe(true);
  });

  it("plays V1's twenty numbers with the bull out", () => {
    const out = { ...duel, bull: false } as Seated<ShootOutV2Snapshot>;
    expect(engineAfter([bull, s(20)], out).state()).toEqual(
      engineAfter([bull, s(20)]).state(),
    );
  });
});
