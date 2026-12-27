import { describe, expect, it } from "vitest";
import {
  MulliganEngine,
  foldMulliganState,
  isMulliganMark,
  markedDarts,
  mulliganEngineFactory,
  rankMulliganSeats,
} from "@modules/game/mulligan.engine.module";
import type { DartObservation, DartZoneKey } from "@modules/types";

const NUMBERS = [17, 14, 20, 9, 11, 3];

const seat = (n: number) => ({
  participantRef: `p${n}`,
  displayName: `P${n}`,
  sideKey: "ABCD"[n - 1],
  participantTypeKey: n === 1 ? ("PLAYER" as const) : ("GUEST" as const),
});
const config = (count = 2) => ({
  numbers: NUMBERS,
  seats: Array.from({ length: count }, (_, i) => seat(i + 1)),
});

const dart = (number: number | null, zone: DartZoneKey): DartObservation => ({
  hitTargetNumber: number,
  hitZoneKey: zone,
  locationX: null,
  locationY: null,
});
const miss = dart(null, "MISS");
const treble = (number: number) => dart(number, "TREBLE");

/** Records three darts as one visit. */
function visit(
  engine: { record(d: DartObservation): unknown },
  darts: DartObservation[],
) {
  for (const d of darts) engine.record(d);
}

describe("isMulliganMark", () => {
  it("marks a number only with its treble", () => {
    const target = 17;
    expect(isMulliganMark(target, treble(17), "TREBLE")).toBe(true);
    expect(isMulliganMark(target, dart(17, "DOUBLE"), "TREBLE")).toBe(false);
    expect(isMulliganMark(target, dart(17, "INNER_SINGLE"), "TREBLE")).toBe(
      false,
    );
    expect(isMulliganMark(target, treble(20), "TREBLE")).toBe(false);
  });

  it("takes either bull on the bull", () => {
    expect(isMulliganMark(25, dart(25, "OUTER_BULL"), "TREBLE")).toBe(true);
    expect(isMulliganMark(25, dart(25, "INNER_BULL"), "TREBLE")).toBe(true);
    expect(isMulliganMark(25, miss, "TREBLE")).toBe(false);
  });
});

describe("MulliganEngine", () => {
  it("starts every seat on the first number with seat 1 to throw", () => {
    const state = new MulliganEngine(config()).state();
    expect(state.activeParticipantRef).toBe("p1");
    expect(state.numbers).toEqual(NUMBERS);
    expect(state.seats.map((s) => s.target)).toEqual([17, 17]);
    expect(state.status).toBe("IN_PROGRESS");
  });

  it("counts only trebles of the current number and passes after three darts", () => {
    const engine = new MulliganEngine(config());
    visit(engine, [treble(17), dart(17, "INNER_SINGLE"), treble(20)]);
    const state = engine.state();
    expect(state.seats[0]).toMatchObject({
      target: 17,
      marks: 1,
      closed: 0,
      darts: 3,
      hits: 1,
    });
    expect(state.activeParticipantRef).toBe("p2");
  });

  it("carries marks between visits and closes on the third", () => {
    const engine = new MulliganEngine(config());
    visit(engine, [treble(17), treble(17), miss]);
    visit(engine, [miss, miss, miss]);
    visit(engine, [treble(17), miss, miss]);
    expect(engine.state().seats[0]).toMatchObject({
      target: 14,
      marks: 0,
      closed: 1,
    });
  });

  it("judges the darts after a close against the next number", () => {
    const engine = new MulliganEngine({ ...config(), seats: [seat(1)] });
    visit(engine, [treble(17), treble(17), miss]);
    visit(engine, [treble(17), treble(14), treble(17)]);
    expect(engine.state().seats[0]).toMatchObject({
      target: 14,
      marks: 1,
      closed: 1,
    });
  });

  it("wins at once on either bull after the six numbers, mid-visit", () => {
    const engine = new MulliganEngine({ ...config(), seats: [seat(1)] });
    for (const number of NUMBERS)
      visit(engine, [treble(number), treble(number), treble(number)]);
    expect(engine.state().seats[0]).toMatchObject({ target: 25, closed: 6 });
    engine.record(miss);
    expect(engine.wouldComplete(dart(25, "OUTER_BULL"))).toBe(true);
    expect(engine.wouldComplete(miss)).toBe(false);
    engine.record(dart(25, "OUTER_BULL"));
    const state = engine.state();
    expect(state.status).toBe("COMPLETE");
    expect(state.winningSideKey).toBe("A");
    expect(state.seats[0]).toMatchObject({ status: "FINISHED", hits: 19 });
    expect(engine.facts().turns.at(-1)?.darts).toHaveLength(2);
    expect(() => engine.record(miss)).toThrow();
  });

  it("does not let a bull count before the six numbers are closed", () => {
    const engine = new MulliganEngine(config());
    expect(engine.wouldComplete(dart(25, "INNER_BULL"))).toBe(false);
    engine.record(dart(25, "INNER_BULL"));
    expect(engine.state().seats[0].hits).toBe(0);
  });

  it("asks no completion once a seat has won", () => {
    const engine = new MulliganEngine({ ...config(), seats: [seat(1)] });
    for (const number of NUMBERS)
      visit(engine, [treble(number), treble(number), treble(number)]);
    engine.record(dart(25, "INNER_BULL"));
    expect(engine.state().status).toBe("COMPLETE");
    expect(engine.wouldComplete(dart(25, "INNER_BULL"))).toBe(false);
  });

  it("is registered and folds the same from facts", () => {
    const engine = mulliganEngineFactory.create(config());
    visit(engine, [treble(17), miss, miss]);
    engine.record(treble(17));
    expect(foldMulliganState(engine.facts(), config())).toEqual(engine.state());
  });
});

describe("markedDarts", () => {
  it("judges a visit's darts in order from the seat's state, across a close", () => {
    const engine = new MulliganEngine({ ...config(), seats: [seat(1)] });
    visit(engine, [treble(17), treble(17), miss]);
    const before = engine.state().seats[0];
    expect(
      markedDarts(before, [treble(17), treble(17), treble(14)], config()),
    ).toEqual([true, false, true]);
  });
});

describe("rankMulliganSeats", () => {
  const base = {
    participantRef: "x",
    sideKey: "A",
    status: "IN_PROGRESS" as const,
  };
  it("puts the finisher first, then more numbers closed, then more marks", () => {
    const ranked = rankMulliganSeats([
      { ...base, sideKey: "A", closed: 3, marks: 1 },
      { ...base, sideKey: "B", closed: 4, marks: 0 },
      { ...base, sideKey: "C", closed: 3, marks: 2 },
      {
        ...base,
        sideKey: "D",
        closed: 6,
        marks: 0,
        status: "FINISHED" as const,
      },
    ]);
    expect(ranked.map((s) => s.sideKey)).toEqual(["D", "B", "C", "A"]);
  });
});

describe("Mulligan V2", () => {
  const rules = (over: object) => ({
    ...config(),
    seats: [seat(1)],
    marksWith: "TREBLE" as const,
    marksToClose: 3 as const,
    order: "LISTED" as const,
    ...over,
  });

  it("counts a double as one mark when the setting says so", () => {
    const engine = new MulliganEngine(rules({ marksWith: "DOUBLE_OR_TREBLE" }));
    visit(engine, [dart(17, "DOUBLE"), treble(17), dart(17, "INNER_SINGLE")]);
    expect(engine.state().seats[0]).toMatchObject({ marks: 2, hits: 2 });
  });

  it("closes a number on two marks", () => {
    const engine = new MulliganEngine(rules({ marksToClose: 2 }));
    visit(engine, [treble(17), treble(17), treble(14)]);
    expect(engine.state().seats[0]).toMatchObject({
      closed: 1,
      target: 14,
      marks: 1,
      marksToClose: 2,
    });
  });

  it("marks any open number in any order, never one already closed", () => {
    const engine = new MulliganEngine(rules({ order: "ANY", marksToClose: 2 }));
    visit(engine, [treble(3), treble(20), treble(3)]);
    engine.record(treble(3));
    expect(engine.state().seats[0]).toMatchObject({
      target: null,
      closed: 1,
      marks: 1,
      hits: 3,
      numberMarks: [0, 0, 1, 0, 0, 2],
    });
  });

  it("needs all six before the bull counts in any order", () => {
    const engine = new MulliganEngine(rules({ order: "ANY", marksToClose: 2 }));
    engine.record(dart(25, "INNER_BULL"));
    for (const number of [...NUMBERS].reverse())
      visit(engine, [treble(number), treble(number)]);
    expect(engine.state().seats[0]).toMatchObject({ target: 25, hits: 12 });
    expect(engine.wouldComplete(dart(25, "OUTER_BULL"))).toBe(true);
  });
});
