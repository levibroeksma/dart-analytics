import { describe, expect, it } from "vitest";
import {
  PokerDartsEngine,
  comparePokerHands,
  foldPokerDartsState,
  pokerDartsEngineFactory,
  pokerHand,
} from "@modules/game/poker-darts.engine.module";
import type { DartObservation, DartZoneKey } from "@modules/types";

const seat = (n: number) => ({
  participantRef: `p${n}`,
  displayName: `P${n}`,
  sideKey: "ABCD"[n - 1],
  participantTypeKey: n === 1 ? ("PLAYER" as const) : ("GUEST" as const),
});
const config = (rounds = 1, seats = 2) => ({
  rounds,
  seats: Array.from({ length: seats }, (_, i) => seat(i + 1)),
});

const dart = (number: number | null, zone: DartZoneKey): DartObservation => ({
  hitTargetNumber: number,
  hitZoneKey: zone,
  locationX: null,
  locationY: null,
});
const miss = dart(null, "MISS");
const bull = dart(25, "OUTER_BULL");
const s = (n: number) => dart(n, "OUTER_SINGLE");
const i = (n: number) => dart(n, "INNER_SINGLE");
const d = (n: number) => dart(n, "DOUBLE");
const t = (n: number) => dart(n, "TREBLE");

const category = (...darts: DartObservation[]) => pokerHand(darts).category;

function play(engine: PokerDartsEngine, darts: DartObservation[]) {
  for (const each of darts) engine.record(each);
}

describe("pokerHand", () => {
  it("ranks every category from the cards and the darts", () => {
    expect(category(t(17), d(17), s(5))).toBe("FIVE_PLUS");
    expect(category(d(5), d(6), d(7))).toBe("STRAIGHT_FLUSH");
    expect(category(t(9), s(9), s(4))).toBe("FOUR");
    expect(category(t(3), t(11), s(2))).toBe("FULL_HOUSE");
    expect(category(t(3), d(11), s(2))).toBe("FULL_HOUSE");
    expect(category(s(20), s(20), s(20))).toBe("FLUSH");
    expect(category(s(6), d(7), s(8))).toBe("STRAIGHT");
    expect(category(s(6), d(7), t(8))).toBe("FULL_HOUSE");
    expect(category(t(3), s(11), s(2))).toBe("THREE");
    expect(category(d(5), d(6), miss)).toBe("TWO_PAIR");
    expect(category(d(5), s(6), i(9))).toBe("PAIR");
    expect(category(s(5), s(19), miss)).toBe("HIGH");
    expect(category(miss, bull, miss)).toBe("NONE");
  });

  it("counts inner and outer singles as one ring and wraps no straight", () => {
    expect(category(s(4), i(9), s(15))).toBe("FLUSH");
    expect(category(s(19), d(20), s(1))).toBe("PAIR");
  });

  it("takes the best category that holds, high card when none does", () => {
    expect(category(t(20), t(19), t(18))).toBe("STRAIGHT_FLUSH");
    expect(category(d(4), d(4), s(4))).toBe("FIVE_PLUS");
    expect(category(d(2), s(9), bull)).toBe("PAIR");
    expect(category(s(2), d(9), bull)).toBe("PAIR");
    expect(category(s(2), s(9), d(14))).toBe("PAIR");
    expect(category(s(2), bull, miss)).toBe("HIGH");
  });

  it("orders groups by count, then number", () => {
    expect(pokerHand([t(3), d(11), s(2)]).groups).toEqual([
      { number: 3, count: 3 },
      { number: 11, count: 2 },
      { number: 2, count: 1 },
    ]);
  });
});

describe("comparePokerHands", () => {
  const hand = (...darts: DartObservation[]) => pokerHand(darts);

  it("ranks by category first", () => {
    expect(
      comparePokerHands(hand(t(3), t(11), s(2)), hand(s(20), s(20), s(20))),
    ).toBeGreaterThan(0);
  });

  it("breaks a category tie on group numbers, and five-or-more on count first", () => {
    expect(
      comparePokerHands(hand(d(20), s(1), s(2)), hand(d(19), s(18), s(3))),
    ).toBeGreaterThan(0);
    expect(
      comparePokerHands(hand(t(5), t(5), miss), hand(t(20), d(20), miss)),
    ).toBeGreaterThan(0);
    expect(
      comparePokerHands(hand(d(7), s(3), miss), hand(d(7), s(3), bull)),
    ).toBe(0);
    expect(
      comparePokerHands(hand(d(7), s(3), miss), hand(d(7), miss, miss)),
    ).toBeGreaterThan(0);
  });
});

describe("PokerDartsEngine", () => {
  it("passes the throw after three darts and scores the round's best hand", () => {
    const engine = new PokerDartsEngine(config(2));
    play(engine, [s(20), s(19), miss]);
    expect(engine.state().activeParticipantRef).toBe("p2");
    play(engine, [d(5), d(6), d(7)]);
    const state = engine.state();
    expect(state.round).toBe(2);
    expect(state.seats.map((each) => each.points)).toEqual([0, 1]);
    expect(state.rounds[0]).toMatchObject({ winnerRef: "p2" });
    expect(state.activeParticipantRef).toBe("p1");
  });

  it("draws a round whose best hand is shared exactly", () => {
    const engine = new PokerDartsEngine(config(2, 3));
    play(engine, [d(7), s(3), miss, d(7), s(3), bull, s(1), s(2), miss]);
    const state = engine.state();
    expect(state.rounds[0].winnerRef).toBeNull();
    expect(state.seats.every((each) => each.points === 0)).toBe(true);
  });

  it("ends on the dart that decides the last round", () => {
    const engine = new PokerDartsEngine(config(1));
    play(engine, [t(20), t(20), miss, s(1), s(2)]);
    expect(engine.wouldComplete(s(4))).toBe(true);
    play(engine, [s(4)]);
    expect(engine.state()).toMatchObject({
      status: "COMPLETE",
      winningSideKey: "A",
    });
    expect(() => engine.record(s(1))).toThrow(/game has ended/);
  });

  it("sends seats tied on points to sudden-death and replays a drawn one", () => {
    const engine = new PokerDartsEngine(config(1, 3));
    play(engine, [d(7), s(3), miss, d(7), s(3), miss, s(1), s(2), miss]);
    let state = engine.state();
    expect(state).toMatchObject({ suddenDeath: true, status: "IN_PROGRESS" });
    expect(state.contenders).toEqual(["p1", "p2", "p3"]);
    play(engine, [s(9), miss, miss, s(9), miss, miss, s(9), miss, miss]);
    state = engine.state();
    expect(state.suddenDeath).toBe(true);
    expect(state.status).toBe("IN_PROGRESS");
    play(engine, [s(1), miss, miss, s(2), miss, miss, s(3), miss]);
    expect(engine.wouldComplete(miss)).toBe(true);
    play(engine, [miss]);
    expect(engine.state()).toMatchObject({
      status: "COMPLETE",
      winningSideKey: "C",
    });
  });

  it("plays sudden-death among the points leaders only", () => {
    const engine = new PokerDartsEngine(config(2, 3));
    play(engine, [t(20), miss, miss, s(1), miss, miss, s(2), miss, miss]);
    play(engine, [s(1), miss, miss, t(20), miss, miss, s(2), miss, miss]);
    const state = engine.state();
    expect(state.contenders).toEqual(["p1", "p2"]);
    expect(state.activeParticipantRef).toBe("p1");
    play(engine, [s(5), miss, miss]);
    expect(engine.state().activeParticipantRef).toBe("p2");
  });

  it("refolds its own facts to the same state", () => {
    const engine = pokerDartsEngineFactory.create(config(3));
    play(engine as PokerDartsEngine, [t(1), d(1), s(4), t(2), miss]);
    expect(foldPokerDartsState(engine.facts(), config(3))).toEqual(
      engine.state(),
    );
  });
});
