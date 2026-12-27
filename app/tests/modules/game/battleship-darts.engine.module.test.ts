import { describe, expect, it } from "vitest";
import {
  BattleshipDartsEngine,
  battleshipDartsEngineFactory,
  battleshipFleetOf,
  foldBattleshipDartsState,
  onTheGrid,
  readDeclaration,
  shipsAfloat,
  shipsIn,
} from "@modules/game/battleship-darts.engine.module";
import type {
  DartDeclarationKey,
  DartObservation,
  DartZoneKey,
} from "@modules/types";

const seat = (n: number) => ({
  participantRef: `p${n}`,
  displayName: `P${n}`,
  sideKey: "AB"[n - 1],
  participantTypeKey: n === 1 ? ("PLAYER" as const) : ("GUEST" as const),
});
const CONFIG = { seats: [seat(1), seat(2)] };
const FULL = battleshipFleetOf(CONFIG);

const dart = (
  declaredResultKey: DartDeclarationKey | null = "MISS",
  hitZoneKey: DartZoneKey = "TREBLE",
): DartObservation => ({
  hitTargetNumber: hitZoneKey === "MISS" ? null : 20,
  hitZoneKey,
  locationX: null,
  locationY: null,
  declaredResultKey,
});
const miss = dart();

function play(darts: DartObservation[]) {
  const engine = new BattleshipDartsEngine(CONFIG);
  for (const each of darts) engine.record(each);
  return engine;
}

/** Every sink of the full fleet, in visits of three, seat 2 missing each of its visits. */
const sinkTheFleet = (): DartObservation[] => {
  const sinks = FULL.flatMap(({ ship, count }) =>
    Array.from({ length: count }, () =>
      dart(`SUNK_${ship}` as DartDeclarationKey),
    ),
  );
  const out: DartObservation[] = [];
  for (let at = 0; at < sinks.length; at += 3) {
    out.push(...sinks.slice(at, at + 3));
    if (at + 3 < sinks.length) out.push(miss, miss, miss);
  }
  return out;
};

describe("the fleet and its declarations", () => {
  it("counts eight ships in the full fleet, 19 segments", () => {
    expect(shipsIn(FULL)).toBe(8);
    expect(FULL.reduce((sum, s) => sum + s.count * s.segments, 0)).toBe(19);
  });

  it("reads a declaration apart, a miss as null", () => {
    expect(readDeclaration("HIT_CRUISER")).toEqual({
      sunk: false,
      ship: "CRUISER",
    });
    expect(readDeclaration("SUNK_AIRCRAFT_CARRIER")).toEqual({
      sunk: true,
      ship: "AIRCRAFT_CARRIER",
    });
    expect(readDeclaration("MISS")).toBeNull();
    expect(readDeclaration(null)).toBeNull();
  });

  it("keeps the bulls and a dart off the board off the grid", () => {
    expect(onTheGrid(dart("MISS", "OUTER_SINGLE"))).toBe(true);
    expect(onTheGrid(dart("MISS", "OUTER_BULL"))).toBe(false);
    expect(onTheGrid(dart("MISS", "INNER_BULL"))).toBe(false);
    expect(onTheGrid(dart("MISS", "MISS"))).toBe(false);
  });
});

describe("BattleshipDartsEngine", () => {
  it("counts a declared hit for the thrower and stores the declaration", () => {
    const engine = play([dart("HIT_CRUISER")]);
    expect(engine.state().seats[0]).toMatchObject({ hits: 1, sunk: 0 });
    expect(engine.facts().turns[0].darts[0]).toMatchObject({
      declaredResultKey: "HIT_CRUISER",
      intendedTargetNumber: null,
      intendedZoneKey: null,
    });
  });

  it("sinks a ship on a sunk declaration, which is also a hit", () => {
    const seat1 = play([dart("SUNK_SUBMARINE")]).state().seats[0];
    expect(seat1).toMatchObject({ hits: 1, sunk: 1 });
    expect(shipsAfloat(seat1, "SUBMARINE", FULL)).toBe(2);
  });

  it("passes the visit after three darts", () => {
    const engine = play([miss, miss, miss]);
    expect(engine.state().thrower).toBe(1);
    expect(engine.facts().turns[0].completedAt).not.toBeNull();
    engine.record(dart("HIT_FRIGATE"));
    expect(engine.state().seats[1].hits).toBe(1);
  });

  it("counts a call on a bull, or a ship already all sunk, as a miss", () => {
    const seat1 = play([
      dart("HIT_CRUISER", "INNER_BULL"),
      dart("SUNK_FRIGATE"),
      dart("SUNK_FRIGATE"),
    ]).state().seats[0];
    expect(seat1).toMatchObject({ hits: 1, sunk: 1 });
  });

  it("ends the game on the eighth sink, mid-visit", () => {
    const engine = play(sinkTheFleet());
    const state = engine.state();
    expect(state.status).toBe("COMPLETE");
    expect(state.winningSideKey).toBe("A");
    expect(state.seats[0]).toMatchObject({ won: true, sunk: 8, hits: 8 });
    expect(() => engine.record(miss)).toThrow();
  });

  it("refolds the stored facts to the same state", () => {
    const engine = play([dart("HIT_AIRCRAFT_CARRIER"), dart("SUNK_DESTROYER")]);
    expect(foldBattleshipDartsState(engine.facts(), CONFIG)).toEqual(
      engine.state(),
    );
  });

  it("registers its factory for BATTLESHIP_DARTS_V1", () => {
    expect(battleshipDartsEngineFactory.rulesetVersionKey).toBe(
      "BATTLESHIP_DARTS_V1",
    );
  });
});

describe("Battleship Darts V2", () => {
  const small = { ...CONFIG, fleet: "SMALL" as const };
  const fleet = battleshipFleetOf(small);

  it("leaves the Carrier and one Destroyer out of the small fleet", () => {
    expect(shipsIn(fleet)).toBe(6);
    const [seat1] = new BattleshipDartsEngine(small).state().seats;
    expect(shipsAfloat(seat1, "AIRCRAFT_CARRIER", fleet)).toBe(0);
    expect(shipsAfloat(seat1, "DESTROYER", fleet)).toBe(1);
  });

  it("ends the game on the sixth sink", () => {
    const engine = new BattleshipDartsEngine(small);
    const sinks = ["FRIGATE", "CRUISER", "DESTROYER"] as const;
    for (const ship of sinks) engine.record(dart(`SUNK_${ship}`));
    for (let i = 0; i < 3; i += 1) engine.record(miss);
    for (let i = 0; i < 2; i += 1) engine.record(dart("SUNK_SUBMARINE"));
    expect(engine.state().status).toBe("IN_PROGRESS");
    engine.record(dart("SUNK_SUBMARINE"));
    expect(engine.state()).toMatchObject({
      status: "COMPLETE",
      winningSideKey: "A",
    });
  });
});
