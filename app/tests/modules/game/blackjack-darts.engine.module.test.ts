import { describe, expect, it } from "vitest";
import {
  BlackjackDartsEngine,
  blackjackDartsEngineFactory,
  blackjackRank,
  blackjackRankValue,
  blackjackTotal,
  foldBlackjackDartsState,
} from "@modules/game/blackjack-darts.engine.module";
import { getEngineFactory } from "@modules/game/engine.registry";
import type { DartObservation, DartZoneKey } from "@modules/types";

const seat = (n: number) => ({
  participantRef: `p${n}`,
  displayName: `P${n}`,
  sideKey: "ABCD"[n - 1],
  participantTypeKey: n === 1 ? ("PLAYER" as const) : ("GUEST" as const),
});
const config = (seats = 2) => ({
  seats: Array.from({ length: seats }, (_, i) => seat(i + 1)),
});

const dart = (number: number | null, zone: DartZoneKey): DartObservation => ({
  hitTargetNumber: number,
  hitZoneKey: zone,
  locationX: null,
  locationY: null,
});
const miss = dart(null, "MISS");
const s = (number: number) => dart(number, "OUTER_SINGLE");
const t = (number: number) => dart(number, "TREBLE");
const STICK = { kind: "STICK" as const };

function play(
  engine: BlackjackDartsEngine,
  inputs: (DartObservation | typeof STICK)[],
) {
  for (const input of inputs) engine.record(input);
}

describe("blackjackTotal and blackjackRank", () => {
  it("adds board scores, a miss adding nothing", () => {
    expect(blackjackTotal([t(7)])).toBe(21);
    expect(blackjackTotal([s(11), miss, dart(null, "OUTER_BULL")])).toBe(36);
  });

  it("ranks 21 in one or two darts a Blackjack and in three a plain 21", () => {
    expect(blackjackRank([t(7)])).toBe("BLACKJACK");
    expect(blackjackRank([s(11), s(10)])).toBe("BLACKJACK");
    expect(blackjackRank([s(11), s(10), miss])).toBe("TWENTY_ONE");
    expect(blackjackRank([s(5), s(6), s(10)])).toBe("TWENTY_ONE");
  });

  it("ranks over 21 a bust and anything under its total", () => {
    expect(blackjackRank([s(20), s(2)])).toBe("BUST");
    expect(blackjackRank([s(20)])).toBe("TOTAL");
    expect(blackjackRank([miss, miss, miss])).toBe("TOTAL");
  });

  it("orders Blackjack, 21, totals high to low, then bust", () => {
    const values = [
      blackjackRankValue("BLACKJACK", 21),
      blackjackRankValue("TWENTY_ONE", 21),
      blackjackRankValue("TOTAL", 20),
      blackjackRankValue("TOTAL", 0),
      blackjackRankValue("BUST", 30),
    ];
    expect([...values].sort((a, b) => b - a)).toEqual(values);
  });
});

describe("BlackjackDartsEngine", () => {
  it("starts with seat 1 to throw and nothing ranked", () => {
    const state = new BlackjackDartsEngine(config()).state();
    expect(state.activeParticipantRef).toBe("p1");
    expect(state.status).toBe("IN_PROGRESS");
    expect(state.seats[0]).toMatchObject({ total: 0, darts: 0, done: false });
    expect(state.seats[0].rank).toBeNull();
  });

  it("ends a visit on a stick and passes the throw on", () => {
    const engine = new BlackjackDartsEngine(config());
    play(engine, [s(19), STICK]);
    expect(engine.state().seats[0]).toMatchObject({
      total: 19,
      darts: 1,
      done: true,
      rank: "TOTAL",
    });
    expect(engine.state().activeParticipantRef).toBe("p2");
  });

  it("refuses a stick before the visit's first dart, and undoes one", () => {
    const engine = new BlackjackDartsEngine(config());
    expect(() => engine.record(STICK)).toThrow(/before sticking/);
    play(engine, [s(10), STICK]);
    expect(engine.undo()).toBe(true);
    expect(engine.state().seats[0]).toMatchObject({ darts: 1, done: false });
    expect(engine.state().activeParticipantRef).toBe("p1");
  });

  it("ends a visit at once on a bust, forfeiting the darts left", () => {
    const engine = new BlackjackDartsEngine(config());
    play(engine, [t(20)]);
    expect(engine.state().seats[0]).toMatchObject({
      total: 60,
      darts: 1,
      done: true,
      rank: "BUST",
    });
    expect(engine.state().activeParticipantRef).toBe("p2");
  });

  it("ends a visit on its third dart", () => {
    const engine = new BlackjackDartsEngine(config());
    play(engine, [s(5), s(5), s(5)]);
    expect(engine.state().seats[0]).toMatchObject({ total: 15, done: true });
    expect(engine.facts().turns).toHaveLength(1);
  });

  it("keeps a two-dart 21 open, and a third-dart miss makes it a plain 21", () => {
    const engine = new BlackjackDartsEngine(config());
    play(engine, [s(11), s(10)]);
    expect(engine.state().seats[0].done).toBe(false);
    play(engine, [miss]);
    expect(engine.state().seats[0].rank).toBe("TWENTY_ONE");
  });

  it("gives the game to the single best rank once every seat has thrown", () => {
    const engine = new BlackjackDartsEngine(config(3));
    play(engine, [s(20), STICK, t(7), STICK, s(18), s(2), STICK]);
    const state = engine.state();
    expect(state.status).toBe("COMPLETE");
    expect(state.winningSideKey).toBe("B");
    expect(state.seats.map((seat) => seat.rank)).toEqual([
      "TOTAL",
      "BLACKJACK",
      "TOTAL",
    ]);
  });

  it("draws when the best rank and total are shared, every bust included", () => {
    const tie = new BlackjackDartsEngine(config());
    play(tie, [s(20), STICK, s(20), STICK]);
    expect(tie.state()).toMatchObject({ status: "TIE", winningSideKey: null });

    const busts = new BlackjackDartsEngine(config());
    play(busts, [t(20), t(19)]);
    expect(busts.state()).toMatchObject({
      status: "TIE",
      winningSideKey: null,
    });
  });

  it("asks completion only of the last seat's closing input", () => {
    const engine = new BlackjackDartsEngine(config());
    expect(engine.wouldComplete(t(20))).toBe(false);
    play(engine, [s(20), STICK, s(10)]);
    expect(engine.wouldComplete(s(1))).toBe(false);
    expect(engine.wouldComplete(STICK)).toBe(true);
    expect(engine.wouldComplete(t(20))).toBe(true);
  });

  it("refuses every input once the game is over", () => {
    const engine = new BlackjackDartsEngine(config());
    play(engine, [t(7), STICK, t(20)]);
    expect(engine.wouldComplete(s(1))).toBe(false);
    expect(() => engine.record(s(1))).toThrow(/game has ended/);
    expect(() => engine.record(STICK)).toThrow(/game has ended/);
  });

  it("refolds its own facts to the same state", () => {
    const engine = blackjackDartsEngineFactory.create(config(3));
    play(engine as BlackjackDartsEngine, [s(19), STICK, t(7), s(3), s(3)]);
    expect(foldBlackjackDartsState(engine.facts(), config(3))).toEqual(
      engine.state(),
    );
  });
});

describe("blackjack darts V2, rounds", () => {
  const rounds = (count: number, seats = 2) => ({
    ...config(seats),
    rounds: count,
  });

  it("registers BLACKJACK_DARTS_V2 beside V1", () => {
    expect(getEngineFactory("BLACKJACK_DARTS_V2")?.rulesetVersionKey).toBe(
      "BLACKJACK_DARTS_V2",
    );
  });

  it("opens the next round with the next seat and keeps the last hands", () => {
    const engine = new BlackjackDartsEngine(rounds(3));
    play(engine, [s(20), STICK, s(10), STICK]);
    const state = engine.state();
    expect(state).toMatchObject({
      status: "IN_PROGRESS",
      round: 2,
      rounds: 3,
      activeParticipantRef: "p2",
    });
    expect(state.seats[0]).toMatchObject({
      darts: 0,
      done: false,
      roundsWon: 1,
      lastHand: { total: 20, rank: "TOTAL" },
    });
    expect(state.seats[1].roundsWon).toBe(0);
  });

  it("gives the game to the most rounds won; a drawn round counts for nobody", () => {
    const engine = new BlackjackDartsEngine(rounds(2));
    play(engine, [s(20), STICK, s(10), STICK]);
    play(engine, [s(5), STICK, s(5)]);
    expect(engine.wouldComplete(STICK)).toBe(true);
    expect(engine.wouldComplete(s(1))).toBe(false);
    play(engine, [STICK]);
    expect(engine.state()).toMatchObject({
      status: "COMPLETE",
      winningSideKey: "A",
    });
  });

  it("is a tie on equal rounds won", () => {
    const engine = new BlackjackDartsEngine(rounds(2));
    play(engine, [s(20), STICK, s(10), STICK, s(20), STICK, s(10), STICK]);
    expect(engine.state()).toMatchObject({
      status: "TIE",
      winningSideKey: null,
    });
  });

  it("undoes back into the round before", () => {
    const engine = new BlackjackDartsEngine(rounds(2));
    play(engine, [s(20), STICK, s(10), STICK]);
    engine.undo();
    expect(engine.state()).toMatchObject({
      round: 1,
      activeParticipantRef: "p2",
    });
  });
});
