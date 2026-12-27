import { describe, it, expect } from "vitest";
import {
  FootballDartsEngine,
  foldFootballDartsState,
  footballDart,
  footballDartsEngineFactory,
} from "@modules/game/football-darts.engine.module";
import { getEngineFactory } from "@modules/game/engine.registry";
import type {
  DartObservation,
  DartZoneKey,
  FootballDartsState,
} from "@modules/types";
import type {
  FootballDartsSnapshot,
  FootballDartsV2Snapshot,
  Seated,
} from "@lib/types";

const config: Seated<FootballDartsSnapshot> = {
  goalsToWin: 10,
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

const d = (n: number) => dart(n, "DOUBLE");
const t20 = dart(20, "TREBLE");
const miss = dart(null, "MISS");
const bull = dart(25, "OUTER_BULL");
const dbull = dart(25, "INNER_BULL");
const pass = [miss, miss, miss];

function engineAfter(observations: DartObservation[]): FootballDartsEngine {
  const engine = new FootballDartsEngine(config);
  for (const observation of observations) engine.record(observation);
  return engine;
}

/** Four visits of two goals and one of one for seat A, each answered by a blank visit from B. */
const TWO_GOALS = [bull, d(20), d(20), ...pass];
const NINE_GOALS = [
  ...TWO_GOALS,
  ...TWO_GOALS,
  ...TWO_GOALS,
  ...TWO_GOALS,
  bull,
  d(20),
  miss,
  ...pass,
];

const seatA = (state: FootballDartsState) => state.seats[0];

describe("footballDart", () => {
  it("wins the ball with either bull, scores with any double only while holding it", () => {
    expect(footballDart(false, bull)).toBe("BALL");
    expect(footballDart(false, dbull)).toBe("BALL");
    expect(footballDart(false, d(16))).toBeNull();
    expect(footballDart(true, d(16))).toBe("GOAL");
    expect(footballDart(true, dbull)).toBeNull();
    expect(footballDart(true, t20)).toBeNull();
    expect(footballDart(true, miss)).toBeNull();
  });
});

describe("football darts engine", () => {
  it("registers FOOTBALL_DARTS_V1 as a SHARED engine", () => {
    expect(getEngineFactory("FOOTBALL_DARTS_V1")).toBe(
      footballDartsEngineFactory,
    );
    expect(footballDartsEngineFactory.stageOwnership).toBe("SHARED");
  });

  it("opens on seat 0 with no goals and no ball", () => {
    const state = new FootballDartsEngine(config).state();
    expect(state.activeParticipantRef).toBe("p1");
    expect(seatA(state)).toMatchObject({ goals: 0, possession: false });
  });

  it("scores every double after the bull in one visit, then loses the ball", () => {
    const engine = engineAfter([bull, d(20), d(1)]);
    const state = engine.state();
    expect(seatA(state)).toMatchObject({
      goals: 2,
      possession: false,
      possessions: 1,
      visits: 1,
    });
    expect(state.activeParticipantRef).toBe("p2");
  });

  it("counts no goal for a double before the bull, and holds the ball within the visit", () => {
    const engine = engineAfter([d(20), bull]);
    expect(seatA(engine.state())).toMatchObject({
      goals: 0,
      possession: true,
    });
  });

  it("ends on the tenth goal, leaving the visit's last dart unthrown", () => {
    const engine = engineAfter([...NINE_GOALS, bull, d(20)]);
    const state = engine.state();
    expect(state.status).toBe("COMPLETE");
    expect(state.winningSideKey).toBe("A");
    expect(seatA(state).goals).toBe(10);
    expect(engine.facts().turns.at(-1)?.darts).toHaveLength(2);
    expect(() => engine.record(miss)).toThrow();
  });

  it("predicts the winning goal only with the ball on nine goals", () => {
    const engine = engineAfter(NINE_GOALS);
    expect(engine.wouldComplete(d(5))).toBe(false);
    engine.record(dbull);
    expect(engine.wouldComplete(d(5))).toBe(true);
    expect(engine.wouldComplete(t20)).toBe(false);
  });

  it("folds the same state from its own facts", () => {
    const engine = engineAfter([bull, d(20), miss, dbull, d(3)]);
    expect(foldFootballDartsState(engine.facts(), config)).toEqual(
      engine.state(),
    );
  });
});

describe("FOOTBALL_DARTS_V2", () => {
  const strict: Seated<FootballDartsV2Snapshot> = {
    ...config,
    goalsToWin: 2,
    offBoard: "LOSES_BALL",
  };

  it("ends the visit and loses the ball on a dart off the board", () => {
    const engine = new FootballDartsEngine(strict);
    for (const each of [bull, miss]) engine.record(each);
    expect(engine.state().activeParticipantRef).toBe("p2");
    expect(seatA(engine.state())).toMatchObject({
      goals: 0,
      possession: false,
    });
    expect(foldFootballDartsState(engine.facts(), strict)).toEqual(
      engine.state(),
    );
  });

  it("keeps the visit open on a miss inside the board", () => {
    const engine = new FootballDartsEngine(strict);
    for (const each of [bull, t20]) engine.record(each);
    expect(engine.state().activeParticipantRef).toBe("p1");
  });

  it("wins on the chosen number of goals", () => {
    const engine = new FootballDartsEngine(strict);
    for (const each of [bull, d(20), d(20)]) engine.record(each);
    expect(engine.state()).toMatchObject({
      status: "COMPLETE",
      winningSideKey: "A",
    });
  });
});
