import { describe, it, expect } from "vitest";
import {
  ARMIES,
  WarfareEngine,
  foldWarfareState,
  warfareEngineFactory,
  warfareHit,
} from "@modules/game/warfare.engine.module";
import { getEngineFactory } from "@modules/game/engine.registry";
import type {
  DartObservation,
  DartZoneKey,
  WarfareState,
} from "@modules/types";
import type { Seated, WarfareSnapshot } from "@lib/types";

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

const config = (
  playerArmy: "TOP" | "BOTTOM" = "TOP",
  seats = SEATS,
): Seated<WarfareSnapshot> => ({ soldiers: 10, playerArmy, seats });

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

function engineAfter(
  observations: DartObservation[],
  snapshot = config(),
): WarfareEngine {
  const engine = new WarfareEngine(snapshot);
  for (const observation of observations) engine.record(observation);
  return engine;
}

const seatA = (state: WarfareState) => state.seats[0];
const seatB = (state: WarfareState) => state.seats[1];

/** p1 (Top) takes nine Bottom soldiers over three visits; p2 passes. */
const NINE_TAKEN = [
  ...ARMIES.BOTTOM.slice(0, 3).map(s),
  ...pass,
  ...ARMIES.BOTTOM.slice(3, 6).map(s),
  ...pass,
  ...ARMIES.BOTTOM.slice(6, 9).map(s),
  ...pass,
];

describe("warfare engine", () => {
  it("registers WARFARE_V1 as a SHARED engine", () => {
    expect(getEngineFactory("WARFARE_V1")).toBe(warfareEngineFactory);
    expect(warfareEngineFactory.stageOwnership).toBe("SHARED");
  });

  it("gives the PLAYER seat the chosen army and the other seat the other half", () => {
    const state = new WarfareEngine(config("BOTTOM")).state();
    expect(state.seats.map((seat) => seat.army)).toEqual(["BOTTOM", "TOP"]);
    const guestFirst = new WarfareEngine(
      config("TOP", [SEATS[1], SEATS[0]]),
    ).state();
    expect(guestFirst.seats.map((seat) => seat.army)).toEqual([
      "BOTTOM",
      "TOP",
    ]);
    expect(seatA(state).alive).toEqual([...ARMIES.BOTTOM]);
  });

  it("takes an enemy soldier in any ring, and friendly fire takes your own", () => {
    const state = engineAfter([t(11), s(20), s(11)]).state();
    expect(seatB(state).alive).not.toContain(11);
    expect(seatA(state)).toMatchObject({ taken: 1, friendlyFire: 1, darts: 3 });
    expect(seatA(state).alive).not.toContain(20);
    expect(seatB(state).alive).toHaveLength(9);
  });

  it("ignores bulls, misses and eliminated numbers", () => {
    const state = engineAfter([
      bull,
      miss,
      s(11),
      ...pass,
      ...pass,
      s(11),
    ]).state();
    expect(seatA(state)).toMatchObject({ taken: 1, friendlyFire: 0 });
  });

  it("wins on the enemy's last soldier mid-visit", () => {
    const engine = engineAfter([...NINE_TAKEN, s(ARMIES.BOTTOM[9])]);
    const state = engine.state();
    expect(state.status).toBe("COMPLETE");
    expect(state.winningSideKey).toBe("A");
    expect(seatB(state).alive).toEqual([]);
    expect(engine.facts().turns.at(-1)?.darts).toHaveLength(1);
    expect(() => engine.record(miss)).toThrow();
  });

  it("loses when friendly fire takes your own last soldier", () => {
    const ownNine = [
      ...ARMIES.TOP.slice(0, 3).map(s),
      ...pass,
      ...ARMIES.TOP.slice(3, 6).map(s),
      ...pass,
      ...ARMIES.TOP.slice(6, 9).map(s),
      ...pass,
    ];
    const engine = engineAfter([...ownNine, s(ARMIES.TOP[9])]);
    expect(engine.state().winningSideKey).toBe("B");
    expect(seatA(engine.state()).friendlyFire).toBe(10);
  });

  it("predicts the dart that takes an army's last soldier", () => {
    const engine = engineAfter(NINE_TAKEN);
    expect(engine.wouldComplete(s(ARMIES.BOTTOM[9]))).toBe(true);
    expect(engine.wouldComplete(s(20))).toBe(false);
    expect(engine.wouldComplete(miss)).toBe(false);
  });

  it("folds the same state from its own facts", () => {
    const engine = engineAfter([s(11), s(20), bull, t(14)]);
    expect(foldWarfareState(engine.facts(), config())).toEqual(engine.state());
  });
});

describe("Warfare V2", () => {
  const rules = (lives: 1 | 3, hits: "ANY_RING" | "DOUBLE_TREBLE") => ({
    soldiers: 10 as const,
    playerArmy: "TOP" as const,
    seats: SEATS,
    lives,
    hits,
  });
  const played = (
    darts: DartObservation[],
    chosen: ReturnType<typeof rules>,
  ) => {
    const engine = new WarfareEngine(chosen);
    for (const each of darts) engine.record(each);
    return engine;
  };

  it("reads a dart's worth from the lives and the counting rings", () => {
    const worth = (lives: 1 | 3, hits: "ANY_RING" | "DOUBLE_TREBLE") =>
      [s(11), dart(11, "DOUBLE"), t(11), bull, miss].map((each) =>
        warfareHit(each, { lives, hits }),
      );
    expect(worth(1, "ANY_RING")).toEqual([1, 1, 1, 0, 0]);
    expect(worth(3, "ANY_RING")).toEqual([1, 2, 3, 0, 0]);
    expect(worth(1, "DOUBLE_TREBLE")).toEqual([0, 1, 1, 0, 0]);
    expect(worth(3, "DOUBLE_TREBLE")).toEqual([0, 2, 3, 0, 0]);
  });

  it("takes a soldier once its three lives are gone", () => {
    const engine = played(
      [s(11), dart(11, "DOUBLE"), s(14)],
      rules(3, "ANY_RING"),
    );
    expect(seatB(engine.state()).alive).not.toContain(11);
    expect(seatB(engine.state()).lives[14]).toBe(2);
    expect(seatA(engine.state()).taken).toBe(1);
  });

  it("counts friendly fire only when an own soldier falls", () => {
    const engine = played([s(20), miss, miss], rules(3, "ANY_RING"));
    expect(seatA(engine.state())).toMatchObject({ friendlyFire: 0 });
    expect(seatA(engine.state()).lives[20]).toBe(2);
    const fallen = played([t(20), miss, miss], rules(3, "ANY_RING"));
    expect(seatA(fallen.state())).toMatchObject({ friendlyFire: 1 });
    expect(seatA(fallen.state()).alive).toHaveLength(9);
  });

  it("ignores singles when only doubles and trebles count", () => {
    const engine = played([s(11), t(14), miss], rules(1, "DOUBLE_TREBLE"));
    expect(seatB(engine.state()).alive).toHaveLength(9);
  });
});
