import { describe, it, expect } from "vitest";
import {
  HareAndHoundsEngine,
  foldHareAndHoundsState,
  hareAndHoundsEngineFactory,
  ringNumber,
} from "@modules/game/hare-and-hounds.engine.module";
import { getEngineFactory } from "@modules/game/engine.registry";
import type {
  DartObservation,
  DartZoneKey,
  HareAndHoundsState,
} from "@modules/types";
import type { HareAndHoundsSnapshot, Seated } from "@lib/types";

const config: Seated<HareAndHoundsSnapshot> = {
  hareStart: 20,
  houndStart: 5,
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
const t = (n: number) => dart(n, "TREBLE");
const miss = dart(null, "MISS");
const bull = dart(25, "INNER_BULL");
const pass = [miss, miss, miss];

function engineAfter(observations: DartObservation[]): HareAndHoundsEngine {
  const engine = new HareAndHoundsEngine(config);
  for (const observation of observations) engine.record(observation);
  return engine;
}

const hare = (state: HareAndHoundsState) => state.seats[0];
const hound = (state: HareAndHoundsState) => state.seats[1];

describe("ringNumber", () => {
  it("walks the board clockwise; the Hound starts one step behind on 5", () => {
    expect(ringNumber("HARE", 0)).toBe(20);
    expect(ringNumber("HARE", 3)).toBe(4);
    expect(ringNumber("HARE", 20)).toBe(20);
    expect(ringNumber("HOUND", 0)).toBe(5);
    expect(ringNumber("HOUND", 1)).toBe(20);
  });
});

describe("hare and hounds engine", () => {
  it("registers HARE_AND_HOUNDS_V1 as a SHARED engine", () => {
    expect(getEngineFactory("HARE_AND_HOUNDS_V1")).toBe(
      hareAndHoundsEngineFactory,
    );
    expect(hareAndHoundsEngineFactory.stageOwnership).toBe("SHARED");
  });

  it("opens with the Hare (seat 0) on 20 throwing first, the Hound on 5", () => {
    const state = new HareAndHoundsEngine(config).state();
    expect(state.activeParticipantRef).toBe("p1");
    expect(state.seats.map((seat) => [seat.role, seat.number])).toEqual([
      ["HARE", 20],
      ["HOUND", 5],
    ]);
  });

  it("moves one step per hit on the visit's starting number, any ring", () => {
    const engine = engineAfter([s(20), t(20), s(1)]);
    const state = engine.state();
    expect(hare(state)).toMatchObject({ steps: 2, number: 18, visits: 1 });
    expect(hare(state).aim).toBe(18);
    expect(state.activeParticipantRef).toBe("p2");
  });

  it("ignores bulls, misses and other numbers", () => {
    const state = engineAfter([bull, miss, s(1)]).state();
    expect(hare(state)).toMatchObject({ steps: 0, number: 20, aim: 20 });
  });

  it("keeps the aim on the visit's starting number until the visit closes", () => {
    const engine = engineAfter([s(20)]);
    expect(hare(engine.state())).toMatchObject({ number: 1, aim: 20 });
  });

  it("lets the Hound catch the Hare on its number, mid-visit", () => {
    const engine = engineAfter([...pass, miss, t(5)]);
    const state = engine.state();
    expect(state.status).toBe("COMPLETE");
    expect(state.winningSideKey).toBe("B");
    expect(hound(state)).toMatchObject({ steps: 1, number: 20 });
    expect(engine.facts().turns.at(-1)?.darts).toHaveLength(2);
    expect(() => engine.record(miss)).toThrow();
  });

  it("predicts the catching dart only on the Hound's aim", () => {
    const engine = engineAfter([...pass, miss]);
    expect(engine.wouldComplete(s(5))).toBe(true);
    expect(engine.wouldComplete(s(20))).toBe(false);
  });

  it("gives the Hare the win on its 20th step, back on 20", () => {
    const ring = [
      20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5,
    ];
    // Hare throws three hits on each visit's number; the Hound misses.
    const darts: DartObservation[] = [];
    let steps = 0;
    while (steps < 18) {
      const n = ring[steps];
      darts.push(s(n), s(n), s(n), ...pass);
      steps += 3;
    }
    darts.push(s(ring[18]), s(ring[18]));
    const engine = engineAfter(darts);
    const state = engine.state();
    expect(state.winningSideKey).toBe("A");
    expect(hare(state)).toMatchObject({ steps: 20, number: 20 });
    expect(engine.facts().turns.at(-1)?.darts).toHaveLength(2);
  });

  it("folds the same state from its own facts", () => {
    const engine = engineAfter([s(20), miss, s(20), s(5), bull]);
    expect(foldHareAndHoundsState(engine.facts(), config)).toEqual(
      engine.state(),
    );
  });
});
