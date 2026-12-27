import { describe, expect, it } from "vitest";
import {
  NOUGHTS_AND_CROSSES_GRIDS,
  NOUGHTS_AND_CROSSES_LINES,
  NoughtsAndCrossesEngine,
  foldNoughtsAndCrossesState,
  noughtsAndCrossesEngineFactory,
  noughtsGridOf,
  squareHit,
} from "@modules/game/noughts-and-crosses.engine.module";
import type { DartObservation, DartZoneKey } from "@modules/types";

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
/** The dart that claims grid square `index`. */
const sq = (index: number) => {
  const square = NOUGHTS_AND_CROSSES_GRIDS.MIXED[index];
  return dart(square.number, square.zone);
};

function play(darts: DartObservation[]) {
  const engine = new NoughtsAndCrossesEngine(config());
  for (const each of darts) engine.record(each);
  return engine;
}

describe("squareHit", () => {
  it("claims only a square's exact bed", () => {
    expect(squareHit(dart(9, "TREBLE"), NOUGHTS_AND_CROSSES_GRIDS.MIXED)).toBe(
      0,
    );
    expect(squareHit(dart(9, "DOUBLE"), NOUGHTS_AND_CROSSES_GRIDS.MIXED)).toBe(
      -1,
    );
    expect(
      squareHit(dart(14, "OUTER_SINGLE"), NOUGHTS_AND_CROSSES_GRIDS.MIXED),
    ).toBe(1);
    expect(
      squareHit(dart(14, "INNER_SINGLE"), NOUGHTS_AND_CROSSES_GRIDS.MIXED),
    ).toBe(-1);
    expect(
      squareHit(dart(6, "INNER_SINGLE"), NOUGHTS_AND_CROSSES_GRIDS.MIXED),
    ).toBe(6);
    expect(
      squareHit(dart(6, "OUTER_SINGLE"), NOUGHTS_AND_CROSSES_GRIDS.MIXED),
    ).toBe(-1);
    expect(
      squareHit(dart(25, "INNER_BULL"), NOUGHTS_AND_CROSSES_GRIDS.MIXED),
    ).toBe(4);
    expect(
      squareHit(dart(25, "OUTER_BULL"), NOUGHTS_AND_CROSSES_GRIDS.MIXED),
    ).toBe(-1);
    expect(squareHit(miss, NOUGHTS_AND_CROSSES_GRIDS.MIXED)).toBe(-1);
  });

  it("has nine squares and eight lines", () => {
    expect(NOUGHTS_AND_CROSSES_GRIDS.MIXED).toHaveLength(9);
    expect(NOUGHTS_AND_CROSSES_LINES).toHaveLength(8);
  });
});

describe("NoughtsAndCrossesEngine", () => {
  it("claims squares for the thrower, several in one visit, and passes after three darts", () => {
    const state = play([sq(0), sq(1), miss]).state();
    expect(state.owners.slice(0, 3)).toEqual(["A", "A", null]);
    expect(state.seats[0]).toMatchObject({ mark: "X", claimed: 2, darts: 3 });
    expect(state.seats[1].mark).toBe("O");
    expect(state.activeParticipantRef).toBe("p2");
  });

  it("keeps a claimed square with its side", () => {
    const state = play([sq(4), miss, miss, sq(4), miss, miss]).state();
    expect(state.owners[4]).toBe("A");
    expect(state.seats[1].claimed).toBe(0);
  });

  it("wins on the dart that completes a line, mid-visit", () => {
    const engine = play([sq(0), sq(1), miss, miss, miss, miss]);
    expect(engine.wouldComplete(sq(2))).toBe(true);
    engine.record(sq(2));
    const state = engine.state();
    expect(state).toMatchObject({
      status: "COMPLETE",
      winningSideKey: "A",
      winningLine: [0, 1, 2],
    });
    expect(state.seats[0].darts).toBe(4);
  });

  it("draws when all nine squares are claimed with no line", () => {
    const visits = [
      [sq(0), sq(2), sq(7)],
      [sq(1), sq(3), sq(5)],
      [sq(4), sq(5), sq(3)],
      [sq(6), sq(8)],
    ];
    const darts = visits.flat();
    const state = play(darts).state();
    expect(state.owners).toEqual(["A", "B", "A", "B", "A", "B", "B", "A", "B"]);
    expect(state).toMatchObject({
      status: "COMPLETE",
      winningSideKey: null,
      winningLine: null,
    });
  });

  it("refolds the stored facts to the same state and refuses darts once over", () => {
    const engine = play([sq(0), sq(4), sq(8)]);
    expect(foldNoughtsAndCrossesState(engine.facts(), config())).toEqual(
      engine.state(),
    );
    expect(() => engine.record(miss)).toThrow();
  });

  it("registers its factory for NOUGHTS_AND_CROSSES_V1", () => {
    expect(noughtsAndCrossesEngineFactory.rulesetVersionKey).toBe(
      "NOUGHTS_AND_CROSSES_V1",
    );
  });
});

describe("Noughts and Crosses V2", () => {
  it.each([
    ["DOUBLES", "DOUBLE"],
    ["TREBLES", "TREBLE"],
  ] as const)("plays %s round an inner-bull centre", (grid, zone) => {
    const chosen = { ...config(), grid };
    expect(noughtsGridOf(chosen).map((square) => square.zone)).toEqual(
      [0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => (i === 4 ? "INNER_BULL" : zone)),
    );
    const engine = new NoughtsAndCrossesEngine(chosen);
    for (const n of [9, 14, 2]) engine.record(dart(n, zone));
    expect(engine.state()).toMatchObject({
      status: "COMPLETE",
      winningLine: [0, 1, 2],
    });
  });

  it("plays V1 on the mixed grid", () => {
    expect(noughtsGridOf(config())).toBe(NOUGHTS_AND_CROSSES_GRIDS.MIXED);
  });
});
