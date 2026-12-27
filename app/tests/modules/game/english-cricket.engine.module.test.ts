import { describe, it, expect } from "vitest";
import {
  EnglishCricketEngine,
  dartWickets,
  englishCricketEngineFactory,
  foldEnglishCricketState,
} from "@modules/game/english-cricket.engine.module";
import { getEngineFactory } from "@modules/game/engine.registry";
import type {
  DartObservation,
  DartZoneKey,
  EnglishCricketState,
} from "@modules/types";
import type {
  EnglishCricketSnapshot,
  EnglishCricketV2Snapshot,
  Seated,
} from "@lib/types";

const config: Seated<EnglishCricketSnapshot> = {
  wickets: 10,
  runThreshold: 40,
  seats: ["A", "B"].map((sideKey, i) => ({
    participantRef: `p${i + 1}`,
    displayName: sideKey,
    sideKey,
    participantTypeKey: "PLAYER" as const,
  })),
};

const dart = (n: number | null, zone: DartZoneKey): DartObservation => ({
  hitTargetNumber: n,
  hitZoneKey: zone,
  locationX: null,
  locationY: null,
});
const t20 = dart(20, "TREBLE");
const s1 = dart(1, "OUTER_SINGLE");
const bull = dart(25, "OUTER_BULL");
const dbull = dart(25, "INNER_BULL");
const miss = dart(null, "MISS");

function engineAfter(darts: DartObservation[]) {
  const engine = new EnglishCricketEngine(config);
  for (const d of darts) engine.record(d);
  return engine;
}

const seat = (state: EnglishCricketState, i: 0 | 1) => state.seats[i];

/** A batting visit of 180 (140 runs) followed by a bowling visit of three inner bulls (6 wickets). */
const BAT_180 = [t20, t20, t20];
const BOWL_6 = [dbull, dbull, dbull];
/** Innings 1 over: p1 bats 140 + 140, p2 takes 6 then 4 (the 2nd inner bull is the 10th wicket). */
const INNINGS_1 = [...BAT_180, ...BOWL_6, ...BAT_180, dbull, dbull];

describe("dartWickets", () => {
  it("is 1 for an outer bull, 2 for an inner bull, else 0", () => {
    expect([bull, dbull, t20, miss].map(dartWickets)).toEqual([1, 2, 0, 0]);
  });
});

describe("english cricket engine", () => {
  it("registers ENGLISH_CRICKET_V1 as a SHARED engine", () => {
    expect(getEngineFactory("ENGLISH_CRICKET_V1")).toBe(
      englishCricketEngineFactory,
    );
    expect(englishCricketEngineFactory.stageOwnership).toBe("SHARED");
  });

  it("opens with seat 1 batting the first innings", () => {
    const state = new EnglishCricketEngine(config).state();
    expect(state).toMatchObject({
      innings: 1,
      batterRef: "p1",
      activeParticipantRef: "p1",
      status: "IN_PROGRESS",
    });
  });

  it("scores the excess over 40 as runs and keeps the best visit", () => {
    const state = engineAfter([
      ...BAT_180,
      miss,
      miss,
      miss,
      t20,
      s1,
      miss,
    ]).state();
    expect(seat(state, 0)).toMatchObject({
      runs: 161,
      battingVisits: 2,
      bestVisit: 140,
    });
    expect(state.activeParticipantRef).toBe("p2");
  });

  it("takes wickets on the bulls and alternates bat and bowl", () => {
    const state = engineAfter([...BAT_180, bull, dbull, s1]).state();
    expect(seat(state, 1)).toMatchObject({ wickets: 3, bowlingVisits: 1 });
    expect(state.activeParticipantRef).toBe("p1");
  });

  it("ends the innings on the tenth wicket and swaps roles, the bowler batting next", () => {
    const engine = engineAfter(INNINGS_1);
    const state = engine.state();
    expect(seat(state, 1)).toMatchObject({ wickets: 10, bowlingVisits: 2 });
    expect(state).toMatchObject({
      innings: 2,
      batterRef: "p2",
      activeParticipantRef: "p2",
    });
    expect(engine.facts().turns.at(-1)?.darts).toHaveLength(2);
    expect(engine.facts().turns.at(-1)?.completedAt).not.toBeNull();
  });

  it("ignores wickets past ten", () => {
    const state = engineAfter([
      ...BAT_180,
      ...BOWL_6,
      ...BAT_180,
      bull,
      bull,
      bull,
      ...BAT_180,
      dbull,
    ]).state();
    expect(seat(state, 1).wickets).toBe(10);
  });

  it("ends the game on the second innings' tenth wicket; higher runs win", () => {
    const engine = engineAfter([
      ...INNINGS_1,
      ...BAT_180,
      ...BOWL_6,
      ...BAT_180,
    ]);
    expect(engine.wouldComplete(dbull)).toBe(false);
    engine.record(dbull);
    expect(engine.wouldComplete(dbull)).toBe(true);
    expect(engine.wouldComplete(bull)).toBe(false);
    engine.record(dbull);
    const state = engine.state();
    expect(state.status).toBe("COMPLETE");
    expect(seat(state, 0).runs).toBe(280);
    expect(seat(state, 1).runs).toBe(280);
    expect(state.winningSideKey).toBeNull();
    expect(() => engine.record(miss)).toThrow();
  });

  it("names the seat with more runs the winner", () => {
    const state = engineAfter([
      ...INNINGS_1,
      t20,
      miss,
      miss,
      ...BOWL_6,
      miss,
      miss,
      miss,
      dbull,
      dbull,
    ]).state();
    expect(state.winningSideKey).toBe("A");
  });

  it("folds the same state from its own facts", () => {
    const engine = engineAfter([...BAT_180, bull, miss]);
    expect(foldEnglishCricketState(engine.facts(), config)).toEqual(
      engine.state(),
    );
    expect(seat(engine.state(), 1)).toMatchObject({
      dartsInVisit: 2,
      openTotal: 25,
    });
  });
});

describe("ENGLISH_CRICKET_V2", () => {
  const after = (
    rules: Partial<EnglishCricketV2Snapshot>,
    darts: DartObservation[],
  ) => {
    const engine = new EnglishCricketEngine({
      ...config,
      secondInnings: "ALL_WICKETS",
      ...rules,
    });
    for (const each of darts) engine.record(each);
    return engine;
  };
  /** Innings 1 without a run, then a chase of 140 for seat 2. */
  const CHASE = [
    ...[miss, miss, miss],
    ...BOWL_6,
    ...[miss, miss, miss],
    ...[dbull, dbull],
    ...BAT_180,
  ];

  it("counts runs above the chosen threshold", () => {
    const state = after({ runThreshold: 30 }, [t20, miss, miss]).state();
    expect(seat(state, 0).runs).toBe(30);
  });

  it("closes an innings on the fifth wicket", () => {
    const state = after({ wickets: 5 }, [...BAT_180, ...BOWL_6]).state();
    expect(state).toMatchObject({ innings: 2, batterRef: "p2" });
    expect(seat(state, 1).wickets).toBe(5);
  });

  it("stops the chase at the end of the visit that goes ahead", () => {
    const stops = after({ secondInnings: "STOPS_WHEN_WON" }, CHASE);
    expect(stops.state()).toMatchObject({
      status: "COMPLETE",
      winningSideKey: "B",
    });
    expect(() => stops.record(miss)).toThrow();
    const all = after({ secondInnings: "ALL_WICKETS" }, CHASE);
    expect(all.state().status).toBe("IN_PROGRESS");
  });
});
