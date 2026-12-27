import { describe, expect, it } from "vitest";
import {
  SCRAM_TARGETS,
  ScramEngine,
  foldScramState,
  scramEngineFactory,
  scramVisitHits,
  scramTargetOf,
} from "@modules/game/scram.engine.module";
import type { DartObservation, DartZoneKey } from "@modules/types";

const seat = (n: number) => ({
  participantRef: `p${n}`,
  displayName: `P${n}`,
  sideKey: "AB"[n - 1],
  participantTypeKey: n === 1 ? ("PLAYER" as const) : ("GUEST" as const),
});
const config = { seats: [seat(1), seat(2)] };

const dart = (number: number | null, zone: DartZoneKey): DartObservation => ({
  hitTargetNumber: number,
  hitZoneKey: zone,
  locationX: null,
  locationY: null,
});
const miss = dart(null, "MISS");
const single = (n: number) => dart(n, "SINGLE");
const treble = (n: number) => dart(n, "TREBLE");
const close = (n: number) => (n === 25 ? dart(25, "OUTER_BULL") : single(n));

/** Plays a whole phase: the Stopper closes three targets a visit, the Scorer throws `scorer` each visit. */
function playPhase(engine: ScramEngine, scorer: DartObservation[]) {
  const targets = [...SCRAM_TARGETS];
  while (targets.length > 0) {
    const visit = targets.splice(0, 3);
    for (const target of visit) engine.record(close(target));
    if (targets.length === 0) return;
    for (const d of scorer) engine.record(d);
  }
}

/** Closes 1–20 (seven Stopper visits, the Scorer missing between), leaving the Stopper's next visit on the bull alone. */
function toTheBull(engine: ScramEngine) {
  const visits = [
    ...Array.from({ length: 6 }, (_, v) =>
      [1, 2, 3].map((i) => close(v * 3 + i)),
    ),
    [close(19), close(20), miss],
  ];
  for (const visit of visits) {
    for (const d of visit) engine.record(d);
    for (let i = 0; i < 3; i += 1) engine.record(miss);
  }
}

describe("scramTargetOf", () => {
  it("reads any ring of 1–20 as its number, either bull as 25, a miss as null", () => {
    expect(scramTargetOf(treble(7))).toBe(7);
    expect(scramTargetOf(dart(7, "DOUBLE"))).toBe(7);
    expect(scramTargetOf(dart(25, "INNER_BULL"))).toBe(25);
    expect(scramTargetOf(miss)).toBeNull();
  });
});

describe("ScramEngine", () => {
  it("opens phase 1 with seat 1 as Stopper and all 21 targets open", () => {
    const state = new ScramEngine(config).state();
    expect(state.phase).toBe(1);
    expect(state.open).toHaveLength(21);
    expect(state.activeParticipantRef).toBe("p1");
    expect(state.seats.map((s) => s.role)).toEqual(["STOPPER", "SCORER"]);
  });

  it("closes what the Stopper hits and scores the Scorer only on open targets", () => {
    const engine = new ScramEngine(config);
    engine.record(treble(20));
    engine.record(single(19));
    engine.record(miss);
    expect(engine.state().open).not.toContain(20);
    expect(engine.state().activeParticipantRef).toBe("p2");
    engine.record(treble(20));
    expect(engine.state().visitPoints).toBe(0);
    engine.record(treble(18));
    engine.record(dart(25, "INNER_BULL"));
    const state = engine.state();
    expect(state.seats[1]).toMatchObject({ total: 104, best: 104 });
    expect(state.seats[0].total).toBe(0);
    expect(state.activeParticipantRef).toBe("p1");
  });

  it("ends the phase on the closing dart and swaps roles on a fresh board in a new leg", () => {
    const engine = new ScramEngine(config);
    playPhase(engine, [single(20), miss, miss]);
    const state = engine.state();
    expect(state.phase).toBe(2);
    expect(state.open).toHaveLength(21);
    expect(state.activeParticipantRef).toBe("p2");
    expect(state.seats.map((s) => s.role)).toEqual(["SCORER", "STOPPER"]);
    expect(state.seats[0].stopDarts).toBe(21);
    const facts = engine.facts();
    expect(facts.stages.map((s) => s.clientKey)).toEqual(["leg-1", "leg-2"]);
    expect(facts.turns.at(-1)?.completedAt).not.toBeNull();
  });

  it("closes a Stopper visit early when its first dart closes the last target", () => {
    const engine = new ScramEngine(config);
    toTheBull(engine);
    engine.record(miss);
    engine.record(dart(25, "INNER_BULL"));
    const state = engine.state();
    expect(state.phase).toBe(2);
    expect(engine.facts().turns.at(-1)?.darts).toHaveLength(2);
    expect(state.activeParticipantRef).toBe("p2");
  });

  it("gives the higher Scorer total the win after phase 2, and a tie on equal totals", () => {
    const engine = new ScramEngine(config);
    playPhase(engine, [single(20), miss, miss]);
    playPhase(engine, [treble(20), miss, miss]);
    const state = engine.state();
    expect(state.status).toBe("COMPLETE");
    expect(state.winningSideKey).toBe("A");
    expect(state.seats.map((s) => s.role)).toEqual(["DONE", "DONE"]);
    expect(() => engine.record(miss)).toThrow();

    const tied = new ScramEngine(config);
    playPhase(tied, [single(20), miss, miss]);
    playPhase(tied, [single(20), miss, miss]);
    expect(tied.state().status).toBe("TIE");
    expect(tied.state().winningSideKey).toBeNull();
  });

  it("predicts completion only for the phase-2 Stopper's last closing dart", () => {
    const engine = new ScramEngine(config);
    playPhase(engine, [miss, miss, miss]);
    toTheBull(engine);
    expect(engine.wouldComplete(miss)).toBe(false);
    expect(engine.wouldComplete(dart(25, "OUTER_BULL"))).toBe(true);
  });

  it("undoes across the phase boundary", () => {
    const engine = new ScramEngine(config);
    playPhase(engine, [miss, miss, miss]);
    expect(engine.state().phase).toBe(2);
    engine.undo();
    expect(engine.state().phase).toBe(1);
    expect(engine.state().open).toEqual([25]);
    expect(engine.facts().stages).toHaveLength(1);
  });

  it("is registered and folds the same from facts", () => {
    const engine = scramEngineFactory.create(config);
    engine.record(single(1));
    engine.record(single(2));
    expect(foldScramState(engine.facts(), config)).toEqual(engine.state());
  });
});

/** Records one visit. */
function playVisit(engine: ScramEngine, darts: DartObservation[]) {
  for (const each of darts) engine.record(each);
}

describe("Scram V2", () => {
  const rules = (over: object) => ({
    ...config,
    targets: "ALL" as const,
    marksToClose: 1 as const,
    closingOrder: "ANY" as const,
    ...over,
  });

  it("plays 15 to 20 and the bull on the short board", () => {
    const engine = new ScramEngine(rules({ targets: "HIGH" }));
    expect(engine.state().open).toEqual([15, 16, 17, 18, 19, 20, 25]);
    playVisit(engine, [single(14), single(15), miss]);
    playVisit(engine, [treble(14), treble(16), miss]);
    expect(engine.state().open).toHaveLength(6);
    expect(engine.state().seats[1].total).toBe(48);
  });

  it("closes a target on its marks, by ring, and keeps it scoring until then", () => {
    const chosen = rules({ marksToClose: 3 });
    const engine = new ScramEngine(chosen);
    playVisit(engine, [dart(20, "DOUBLE"), treble(19), dart(25, "INNER_BULL")]);
    expect(engine.state().open).toContain(20);
    expect(engine.state().open).not.toContain(19);
    expect(engine.state().marks).toMatchObject({ 20: 2, 25: 2 });
    playVisit(engine, [single(20), miss, miss]);
    expect(engine.state().seats[1].total).toBe(20);
    playVisit(engine, [single(20), single(20), miss]);
    expect(engine.state().open).not.toContain(20);
    expect(scramVisitHits(engine.facts(), chosen)).toEqual([
      true,
      false,
      false,
    ]);
  });

  it("closes only the lowest open target in order", () => {
    const chosen = rules({ closingOrder: "IN_ORDER" });
    const engine = new ScramEngine(chosen);
    playVisit(engine, [single(2), single(1), single(2)]);
    expect(engine.state().open[0]).toBe(3);
    expect(scramVisitHits(engine.facts(), chosen)).toEqual([false, true, true]);
  });
});
