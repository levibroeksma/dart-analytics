import { describe, it, expect } from "vitest";
import {
  indy500LastVisitLabel,
  indy500SeatResult,
} from "@lib/game/indy-500-seats";
import { Indy500Engine } from "@modules/game/indy-500.engine.module";
import type { Indy500EngineConfig, Indy500Snapshot, Seated } from "@lib/types";
import type { DartObservation, DartZoneKey } from "@modules/types";

const config: Seated<Indy500Snapshot> = {
  target: 500,
  pitInterval: 100,
  seats: ["A", "B"].map((sideKey, index) => ({
    participantRef: `p${index + 1}`,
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
const bull = dart(25, "OUTER_BULL");
const miss = dart(null, "MISS");
const missVisit = [miss, miss, miss];

function turnsAfter(
  darts: DartObservation[],
  played: Indy500EngineConfig = config,
) {
  const engine = new Indy500Engine(played);
  for (const observation of darts) engine.record(observation);
  return { turns: engine.facts().turns, state: engine.state() };
}

describe("indy500LastVisitLabel", () => {
  it("is — before a first visit", () => {
    expect(indy500LastVisitLabel([], config, "p1")).toBe("—");
  });

  it("reads the points, a zero and a pit stop", () => {
    const first = turnsAfter([t20, t20, t20, ...missVisit]);
    expect(indy500LastVisitLabel(first.turns, config, "p1")).toBe("+180");
    expect(indy500LastVisitLabel(first.turns, config, "p2")).toBe("0");
    const pit = turnsAfter([t20, t20, t20, ...missVisit, bull, miss, miss]);
    expect(indy500LastVisitLabel(pit.turns, config, "p1")).toBe("Pit");
  });

  it("reads a pit stop on the chosen double, and a bull that misses it", () => {
    const race: Indy500EngineConfig = {
      seats: config.seats,
      target: 250,
      pitInterval: 50,
      pitStop: 20,
    };
    const owed = [t20, miss, miss, ...missVisit];
    const pit = turnsAfter([...owed, dart(20, "DOUBLE"), miss, miss], race);
    expect(indy500LastVisitLabel(pit.turns, race, "p1")).toBe("Pit");
    const off = turnsAfter([...owed, bull, miss, miss], race);
    expect(indy500LastVisitLabel(off.turns, race, "p1")).toBe("0");
  });

  it("skips the open visit", () => {
    const { turns } = turnsAfter([t20, t20, t20, ...missVisit, bull]);
    expect(indy500LastVisitLabel(turns, config, "p1")).toBe("+180");
  });
});

describe("indy500SeatResult", () => {
  it("projects the folded seat", () => {
    const { state } = turnsAfter([
      t20,
      t20,
      t20,
      ...missVisit,
      bull,
      t20,
      miss,
    ]);
    expect(indy500SeatResult(state.seats[0])).toEqual({
      participantRef: "p1",
      sideKey: "A",
      total: 240,
      visits: 2,
      pitStops: 1,
      busts: 0,
    });
  });
});
