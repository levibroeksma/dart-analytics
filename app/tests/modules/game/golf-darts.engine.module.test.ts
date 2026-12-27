import { describe, it, expect } from "vitest";
import {
  GolfDartsEngine,
  foldGolfDartsState,
  golfDartsEngineFactory,
  golfHoleOf,
  golfStanding,
  golfStrokes,
} from "@modules/game/golf-darts.engine.module";
import { getEngineFactory } from "@modules/game/engine.registry";
import type { DartObservation, DartZoneKey } from "@modules/types";
import type {
  GolfDartsSnapshot,
  GolfDartsV2Snapshot,
  Seated,
} from "@lib/types";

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

const CONFIG: Seated<GolfDartsSnapshot> = { holes: 9, seats: SEATS };

function dart(
  hitTargetNumber: number | null,
  hitZoneKey: DartZoneKey,
): DartObservation {
  return { hitTargetNumber, hitZoneKey, locationX: null, locationY: null };
}

const d = (n: number) => dart(n, "DOUBLE");
const t = (n: number) => dart(n, "TREBLE");
const s = (n: number) => dart(n, "OUTER_SINGLE");
const miss = dart(null, "MISS");
const STOP = { kind: "STOP" as const };

/** Both seats play holes 1–9, each banking its first dart: `a` and `b` give each hole's dart. */
function playNine(
  engine: GolfDartsEngine,
  a: (hole: number) => DartObservation,
  b: (hole: number) => DartObservation,
) {
  for (let hole = 1; hole <= 9; hole += 1) {
    engine.record(a(hole));
    engine.record(STOP);
    engine.record(b(hole));
    engine.record(STOP);
  }
}

describe("golfStrokes", () => {
  it("scores the counting dart against the hole's number", () => {
    expect(golfStrokes(d(4), 4, 3)).toBe(1);
    expect(golfStrokes(t(4), 4, 3)).toBe(2);
    expect(golfStrokes(s(4), 4, 3)).toBe(3);
    expect(golfStrokes(dart(4, "INNER_SINGLE"), 4, 3)).toBe(3);
    expect(golfStrokes(t(20), 4, 3)).toBe(4);
    expect(golfStrokes(dart(25, "INNER_BULL"), 4, 3)).toBe(4);
    expect(golfStrokes(miss, 4, 3)).toBe(5);
  });
});

describe("golfHoleOf", () => {
  it("plays holes 1–9, then hole 1 for every playoff visit", () => {
    expect(golfHoleOf(0, 9)).toBe(1);
    expect(golfHoleOf(8, 9)).toBe(9);
    expect(golfHoleOf(9, 9)).toBe(1);
    expect(golfHoleOf(12, 9)).toBe(1);
  });
});

describe("golfStanding", () => {
  const nine = (n: number) => Array(9).fill(n);

  it("waits until every seat has played its holes", () => {
    expect(golfStanding([nine(3), [3]], 9)).toMatchObject({
      status: "IN_PROGRESS",
      needs: [9, 9],
    });
  });

  it("gives the single lowest total the win", () => {
    expect(golfStanding([nine(3), nine(4)], 9)).toMatchObject({
      status: "COMPLETE",
      winner: 0,
    });
  });

  it("sends a tie to the hole-1 playoff, round by round", () => {
    expect(golfStanding([nine(3), nine(3)], 9)).toMatchObject({
      status: "IN_PROGRESS",
      needs: [10, 10],
    });
    expect(golfStanding([[...nine(3), 2], nine(3)], 9).needs).toEqual([10, 10]);
    expect(
      golfStanding(
        [
          [...nine(3), 2],
          [...nine(3), 2],
        ],
        9,
      ),
    ).toMatchObject({
      status: "IN_PROGRESS",
      needs: [11, 11],
    });
    expect(
      golfStanding(
        [
          [...nine(3), 2, 4],
          [...nine(3), 2, 3],
        ],
        9,
      ),
    ).toMatchObject({ status: "COMPLETE", winner: 1 });
  });
});

describe("GolfDartsEngine", () => {
  it("registers GOLF_DARTS_V1 with PER_SEAT stages", () => {
    expect(getEngineFactory("GOLF_DARTS_V1")).toBe(golfDartsEngineFactory);
    expect(golfDartsEngineFactory.stageOwnership).toBe("PER_SEAT");
  });

  it("counts only the last dart of a visit", () => {
    const engine = new GolfDartsEngine(CONFIG);
    engine.record(d(1));
    engine.record(s(1));
    engine.record(miss);
    expect(engine.state().seats[0]).toMatchObject({
      strokes: 5,
      holeStrokes: [5],
      visits: 1,
      hole: 2,
    });
    expect(engine.state().activeParticipantRef).toBe("p2");
  });

  it("closes a visit on Stop and banks its last dart", () => {
    const engine = new GolfDartsEngine(CONFIG);
    engine.record(s(1));
    expect(engine.state().seats[0]).toMatchObject({
      counting: 3,
      dartsInVisit: 1,
    });
    engine.record(t(1));
    engine.record(STOP);
    expect(engine.state().seats[0]).toMatchObject({
      strokes: 2,
      visits: 1,
      counting: null,
    });
    expect(engine.state().activeParticipantRef).toBe("p2");
  });

  it("refuses Stop before the visit's first dart, and undoes it", () => {
    const engine = new GolfDartsEngine(CONFIG);
    expect(() => engine.record(STOP)).toThrow(/before stopping/);
    engine.record(d(1));
    engine.record(STOP);
    expect(engine.undo()).toBe(true);
    expect(engine.state().seats[0]).toMatchObject({
      visits: 0,
      dartsInVisit: 1,
    });
    expect(engine.state().activeParticipantRef).toBe("p1");
  });

  it("ends after nine holes with the lowest total winning", () => {
    const engine = new GolfDartsEngine(CONFIG);
    playNine(engine, d, s);
    expect(engine.state()).toMatchObject({
      status: "COMPLETE",
      winningSideKey: "A",
      playoff: false,
    });
    expect(engine.state().seats.map((seat) => seat.strokes)).toEqual([9, 27]);
    expect(() => engine.record(STOP)).toThrow(/game has ended/);
  });

  it("plays a tie off on hole 1 until one seat posts the lower count", () => {
    const engine = new GolfDartsEngine(CONFIG);
    playNine(engine, s, s);
    expect(engine.state()).toMatchObject({ status: "IN_PROGRESS" });
    engine.record(t(1));
    engine.record(STOP);
    expect(engine.state().playoff).toBe(true);
    engine.record(t(1));
    engine.record(STOP);
    expect(engine.state().status).toBe("IN_PROGRESS");
    engine.record(s(1));
    engine.record(STOP);
    expect(engine.wouldComplete(d(1))).toBe(false);
    engine.record(d(1));
    expect(engine.wouldComplete(STOP)).toBe(true);
    engine.record(STOP);
    expect(engine.state()).toMatchObject({
      status: "COMPLETE",
      winningSideKey: "B",
    });
    expect(engine.state().seats[1].strokes).toBe(27);
    expect(() => engine.record(s(1))).toThrow();
  });

  it("predicts the third dart that ends the game", () => {
    const other = new GolfDartsEngine(CONFIG);
    for (let hole = 1; hole <= 8; hole += 1) {
      other.record(d(hole));
      other.record(STOP);
      other.record(s(hole));
      other.record(STOP);
    }
    other.record(d(9));
    other.record(STOP);
    other.record(s(9));
    other.record(s(9));
    expect(other.wouldComplete(s(9))).toBe(true);
    expect(other.wouldComplete(STOP)).toBe(true);
  });

  it("folds the same state from its facts", () => {
    const engine = new GolfDartsEngine(CONFIG);
    engine.record(t(1));
    engine.record(STOP);
    engine.record(s(1));
    expect(foldGolfDartsState(engine.facts(), CONFIG)).toEqual(engine.state());
  });

  it("rehydrates a stopped visit as closed", () => {
    const engine = new GolfDartsEngine(CONFIG);
    engine.record(d(1));
    engine.record(STOP);
    const again = golfDartsEngineFactory.create(CONFIG, engine.facts());
    expect(again.state()).toEqual(engine.state());
    expect(again.state().activeParticipantRef).toBe("p2");
  });
});

describe("GOLF_DARTS_V2", () => {
  const config = (
    holes: GolfDartsV2Snapshot["holes"],
    innerSingle: GolfDartsV2Snapshot["innerSingle"] = 3,
  ): Seated<GolfDartsV2Snapshot> => ({ holes, innerSingle, seats: SEATS });

  it("prices the inner single at 4 strokes when the course says so", () => {
    const inner = dart(1, "INNER_SINGLE");
    expect(golfStrokes(inner, 1, 4)).toBe(4);
    expect(golfStrokes(s(1), 1, 4)).toBe(3);
    const engine = new GolfDartsEngine(config(9, 4));
    engine.record(inner);
    engine.record(STOP);
    expect(engine.state().seats[0].strokes).toBe(4);
  });

  it.each([18, 20] as const)("plays %i holes before a winner", (holes) => {
    const engine = new GolfDartsEngine(config(holes));
    for (let hole = 1; hole <= holes; hole += 1) {
      expect(engine.state()).toMatchObject({ status: "IN_PROGRESS" });
      expect(engine.state().seats[0]).toMatchObject({ hole, holes });
      for (const each of [d(hole), STOP, s(hole), STOP]) engine.record(each);
    }
    expect(engine.state()).toMatchObject({
      status: "COMPLETE",
      winningSideKey: "A",
    });
  });
});
