import { describe, expect, it } from "vitest";
import {
  BingoDartsEngine,
  bingoDartsEngineFactory,
  bingoHit,
  bingoMarkedDarts,
  closedCount,
  foldBingoDartsState,
} from "@modules/game/bingo-darts.engine.module";
import type { DartObservation, DartZoneKey } from "@modules/types";

const CARDS = [
  [3, 9, 11, 14, 17],
  [1, 2, 4, 5, 6],
];

const seat = (n: number) => ({
  participantRef: `p${n}`,
  displayName: `P${n}`,
  sideKey: "ABCD"[n - 1],
  participantTypeKey: n === 1 ? ("PLAYER" as const) : ("GUEST" as const),
});
const config = () => ({ cards: CARDS, seats: [seat(1), seat(2)] });

const dart = (number: number | null, zone: DartZoneKey): DartObservation => ({
  hitTargetNumber: number,
  hitZoneKey: zone,
  locationX: null,
  locationY: null,
});
const miss = dart(null, "MISS");
const treble = (number: number) => dart(number, "TREBLE");

function visit(
  engine: { record(d: DartObservation): unknown },
  darts: DartObservation[],
) {
  for (const d of darts) engine.record(d);
}

describe("bingoHit", () => {
  it("marks a card number by its ring and nothing off the card", () => {
    const card = CARDS[0];
    expect(bingoHit(card, dart(9, "OUTER_SINGLE"))).toEqual({
      objectiveIndex: 1,
      marks: 1,
    });
    expect(bingoHit(card, dart(17, "DOUBLE"))).toEqual({
      objectiveIndex: 4,
      marks: 2,
    });
    expect(bingoHit(card, treble(3))).toEqual({ objectiveIndex: 0, marks: 3 });
    expect(bingoHit(card, treble(20))).toBeNull();
    expect(bingoHit(card, dart(25, "INNER_BULL"))).toBeNull();
    expect(bingoHit(card, miss)).toBeNull();
  });
});

describe("BingoDartsEngine", () => {
  it("deals each seat its own card with seat 1 to throw", () => {
    const state = new BingoDartsEngine(config()).state();
    expect(state.activeParticipantRef).toBe("p1");
    expect(state.seats.map((s) => s.card)).toEqual(CARDS);
    expect(state.status).toBe("IN_PROGRESS");
  });

  it("marks only the thrower's card and passes after three darts", () => {
    const engine = new BingoDartsEngine(config());
    visit(engine, [dart(9, "DOUBLE"), treble(1), dart(17, "INNER_SINGLE")]);
    const [first, second] = engine.state().seats;
    expect(first.marks).toEqual([0, 2, 0, 0, 1]);
    expect(second.marks).toEqual([0, 0, 0, 0, 0]);
    expect(first.dartsThrown).toBe(3);
    expect(engine.state().activeParticipantRef).toBe("p2");
  });

  it("closes a number at three marks and loses the extra marks", () => {
    const engine = new BingoDartsEngine(config());
    visit(engine, [dart(9, "DOUBLE"), dart(9, "DOUBLE"), dart(9, "TREBLE")]);
    const first = engine.state().seats[0];
    expect(first.marks[1]).toBe(3);
    expect(closedCount(first)).toBe(1);
  });

  it("wins at once on the dart that closes the last number, mid-visit", () => {
    const engine = new BingoDartsEngine(config());
    visit(engine, [treble(3), treble(9), treble(11)]);
    visit(engine, [miss, miss, miss]);
    engine.record(treble(14));
    expect(engine.wouldComplete(treble(17))).toBe(true);
    expect(engine.wouldComplete(treble(20))).toBe(false);
    engine.record(treble(17));
    const state = engine.state();
    expect(state.status).toBe("COMPLETE");
    expect(state.winningSideKey).toBe("A");
    expect(state.activeParticipantRef).toBe("p1");
    expect(engine.facts().turns.at(-1)?.darts).toHaveLength(2);
    expect(() => engine.record(miss)).toThrow();
    expect(engine.wouldComplete(treble(20))).toBe(false);
  });

  it("is registered and folds the same from facts", () => {
    const engine = bingoDartsEngineFactory.create(config());
    visit(engine, [treble(3), miss, miss]);
    engine.record(treble(1));
    expect(foldBingoDartsState(engine.facts(), config())).toEqual(
      engine.state(),
    );
  });

  it("undoes a dart back into the open visit", () => {
    const engine = new BingoDartsEngine(config());
    visit(engine, [treble(3), treble(9)]);
    engine.undo();
    expect(engine.state().seats[0].marks).toEqual([3, 0, 0, 0, 0]);
    expect(engine.state().activeParticipantRef).toBe("p1");
  });
});

describe("bingoMarkedDarts", () => {
  it("judges a visit's darts from the seat's card, a closed number marking nothing", () => {
    const engine = new BingoDartsEngine(config());
    visit(engine, [treble(3), miss, miss]);
    const before = engine.state().seats[0];
    expect(
      bingoMarkedDarts(
        before,
        [treble(3), dart(9, "DOUBLE"), treble(20)],
        config(),
      ),
    ).toEqual([false, true, false]);
  });
});

describe("Bingo Darts V2", () => {
  const card = [12, 3, 19, 7, 20, 1];
  const asDealt = {
    cards: [card, card],
    order: "AS_DEALT" as const,
    seats: [seat(1), seat(2)],
  };

  it("plays a card of any size, the same card for every seat", () => {
    const [first, second] = new BingoDartsEngine(asDealt).state().seats;
    expect(first.card).toEqual(card);
    expect(second.marks).toHaveLength(6);
  });

  it("marks only the first number still open when the card closes as dealt", () => {
    const engine = new BingoDartsEngine(asDealt);
    const visitDarts = [treble(3), treble(12), dart(3, "DOUBLE")];
    const before = engine.state().seats[0];
    expect(bingoMarkedDarts(before, visitDarts, asDealt)).toEqual([
      false,
      true,
      true,
    ]);
    visit(engine, visitDarts);
    expect(engine.state().seats[0].marks).toEqual([3, 2, 0, 0, 0, 0]);
  });
});
