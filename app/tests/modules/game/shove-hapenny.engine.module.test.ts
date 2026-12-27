import { describe, expect, it } from "vitest";
import {
  ShoveHapennyEngine,
  applyShoveDart,
  bedHit,
  closedBeds,
  foldShoveHapennyState,
  shoveHapennyEngineFactory,
} from "@modules/game/shove-hapenny.engine.module";
import type {
  DartObservation,
  DartZoneKey,
  ShoveHapennySeatState,
} from "@modules/types";

const seat = (n: number) => ({
  participantRef: `p${n}`,
  displayName: `P${n}`,
  sideKey: "AB"[n - 1],
  participantTypeKey: n === 1 ? ("PLAYER" as const) : ("GUEST" as const),
});
const config = () => ({ seats: [seat(1), seat(2)] });

const dart = (number: number | null, zone: DartZoneKey): DartObservation => ({
  hitTargetNumber: number,
  hitZoneKey: zone,
  locationX: null,
  locationY: null,
});
const miss = dart(null, "MISS");
const s = (n: number) => dart(n, "OUTER_SINGLE");
const d = (n: number) => dart(n, "DOUBLE");
const t = (n: number) => dart(n, "TREBLE");

const seatWith = (marks: number[], sideKey = "A"): ShoveHapennySeatState => ({
  participantRef: `p-${sideKey}`,
  sideKey,
  marks,
  gifted: 0,
  lost: 0,
  darts: 0,
  dartsInVisit: 0,
});
const empty = () => Array.from({ length: 9 }, () => 0);

function play(engine: ShoveHapennyEngine, darts: DartObservation[]) {
  for (const each of darts) engine.record(each);
}

describe("bedHit", () => {
  it("marks beds 1 to 9 by ring and nothing else", () => {
    expect(bedHit(s(1), 9)).toEqual({ bed: 1, marks: 1 });
    expect(bedHit(d(9), 9)).toEqual({ bed: 9, marks: 2 });
    expect(bedHit(t(5), 9)).toEqual({ bed: 5, marks: 3 });
    expect(bedHit(t(10), 9)).toBeNull();
    expect(bedHit(dart(25, "OUTER_BULL"), 9)).toBeNull();
    expect(bedHit(miss, 9)).toBeNull();
  });
});

describe("applyShoveDart", () => {
  it("fills the thrower's bed and gifts the surplus to the opponent", () => {
    const thrower = seatWith([2, ...empty().slice(1)]);
    const opponent = seatWith(empty(), "B");
    const [after, other] = applyShoveDart(thrower, opponent, t(1), "OPPONENT");
    expect(after.marks[0]).toBe(3);
    expect(other.marks[0]).toBe(2);
    expect(after).toMatchObject({ gifted: 2, lost: 0, darts: 1 });
  });

  it("gifts every mark on a closed bed and loses what the opponent cannot take", () => {
    const thrower = seatWith([3, ...empty().slice(1)]);
    const opponent = seatWith([2, ...empty().slice(1)], "B");
    const [after, other] = applyShoveDart(thrower, opponent, t(1), "OPPONENT");
    expect(other.marks[0]).toBe(3);
    expect(after).toMatchObject({ gifted: 1, lost: 2 });
  });

  it("counts a dead dart and marks nothing", () => {
    const [after, other] = applyShoveDart(
      seatWith(empty()),
      seatWith(empty(), "B"),
      t(20),
      "OPPONENT",
    );
    expect(closedBeds(after) + closedBeds(other)).toBe(0);
    expect(after.darts).toBe(1);
  });
});

describe("ShoveHapennyEngine", () => {
  it("starts with nine open beds a seat and seat 1 to throw", () => {
    const state = new ShoveHapennyEngine(config()).state();
    expect(state.activeParticipantRef).toBe("p1");
    expect(state.seats[0].marks).toEqual(empty());
    expect(state.status).toBe("IN_PROGRESS");
  });

  it("passes the throw on after three darts", () => {
    const engine = new ShoveHapennyEngine(config());
    play(engine, [t(1), d(2)]);
    expect(engine.state().seats[0].dartsInVisit).toBe(2);
    play(engine, [miss]);
    expect(engine.state().activeParticipantRef).toBe("p2");
    expect(engine.state().seats[0].marks.slice(0, 2)).toEqual([3, 2]);
  });

  it("wins at once on the dart that closes the ninth bed", () => {
    const engine = new ShoveHapennyEngine(config());
    play(engine, [t(1), t(2), t(3), miss, miss, miss]);
    play(engine, [t(4), t(5), t(6), miss, miss, miss]);
    play(engine, [t(7), t(8)]);
    expect(engine.wouldComplete(t(9))).toBe(true);
    expect(engine.wouldComplete(s(9))).toBe(false);
    play(engine, [t(9)]);
    expect(engine.state()).toMatchObject({
      status: "COMPLETE",
      winningSideKey: "A",
    });
    expect(() => engine.record(s(1))).toThrow(/game has ended/);
  });

  it("lets a gift close the opponent's ninth bed and win it the game", () => {
    const engine = new ShoveHapennyEngine(config());
    play(engine, [t(2), t(3), t(4)]);
    play(engine, [t(1), t(2), t(3)]);
    play(engine, [t(5), t(6), t(7)]);
    play(engine, [t(4), t(5), t(6)]);
    play(engine, [t(8), t(9), miss]);
    play(engine, [t(7), t(8), d(9)]);
    expect(engine.state().seats[1].marks[8]).toBe(2);
    expect(engine.wouldComplete(s(9))).toBe(true);
    play(engine, [s(9)]);
    expect(engine.state().seats[0].gifted).toBe(1);
    expect(engine.state()).toMatchObject({
      status: "COMPLETE",
      winningSideKey: "B",
    });
  });

  it("refolds its own facts to the same state", () => {
    const engine = shoveHapennyEngineFactory.create(config());
    play(engine as ShoveHapennyEngine, [t(1), d(1), s(4), t(2)]);
    expect(foldShoveHapennyState(engine.facts(), config())).toEqual(
      engine.state(),
    );
  });
});

describe("Shove Ha'penny V2", () => {
  it("loses every surplus mark when the setting says so", () => {
    const thrower = seatWith([2, ...empty().slice(1)]);
    const opponent = seatWith(empty(), "B");
    const [after, other] = applyShoveDart(thrower, opponent, t(1), "LOST");
    expect(other.marks[0]).toBe(0);
    expect(after).toMatchObject({ gifted: 0, lost: 2 });
  });

  it("plays fifteen beds and wins only once all are closed", () => {
    const rules = { ...config(), beds: 15 as const, surplus: "LOST" as const };
    const engine = new ShoveHapennyEngine(rules);
    for (let bed = 1; bed <= 14; bed += 1) {
      engine.record(t(bed));
      if (bed % 3 === 0) play(engine, [miss, miss, miss]);
    }
    expect(closedBeds(engine.state().seats[0])).toBe(14);
    expect(engine.wouldComplete(t(9))).toBe(false);
    expect(engine.wouldComplete(t(15))).toBe(true);
  });
});
