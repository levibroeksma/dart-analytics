import { describe, it, expect } from "vitest";
import {
  BOWLING_DARTS_FRAMES,
  BowlingDartsEngine,
  bowlingDartsEngineFactory,
  bowlingFrameKind,
  bowlingPins,
  bowlingStanding,
  foldBowlingDartsState,
  scoreBowlingFrames,
  walkBowlingFrame,
} from "@modules/game/bowling-darts.engine.module";
import { getEngineFactory } from "@modules/game/engine.registry";
import { zoneCentroid } from "@lib/game/board/board-geometry.module";
import type { DartObservation, DartZoneKey } from "@modules/types";
import type { Seated, BowlingDartsSnapshot } from "@lib/types";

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

const ALLEY = 17;
const CONFIG: Seated<BowlingDartsSnapshot> = {
  alleyNumber: ALLEY,
  seats: SEATS,
};

function at(n: number, zone: DartZoneKey): DartObservation {
  const point = zoneCentroid(n, zone)!;
  return {
    hitTargetNumber: n,
    hitZoneKey: zone,
    locationX: point.x,
    locationY: point.y,
  };
}

const T = at(ALLEY, "TREBLE");
const D = at(ALLEY, "DOUBLE");
const IN = at(ALLEY, "INNER_SINGLE");
const OUT = at(ALLEY, "OUTER_SINGLE");
const GUTTER = at(3, "TREBLE");
const OFF: DartObservation = {
  hitTargetNumber: null,
  hitZoneKey: "MISS",
  locationX: 0,
  locationY: 2,
};

function engine(): BowlingDartsEngine {
  return new BowlingDartsEngine(CONFIG);
}

/** Records each seat's frames in turn: frame i of `a`, then frame i of `b`. */
function bowl(
  game: BowlingDartsEngine,
  a: DartObservation[][],
  b: DartObservation[][],
) {
  a.forEach((frame, index) => {
    frame.forEach((dart) => game.record(dart));
    b[index]?.forEach((dart) => game.record(dart));
  });
}

const open = (n: number) => Array.from({ length: n }, () => [OUT, GUTTER]);

describe("bowlingPins", () => {
  it("scores the alley number's zones and gutters everything else", () => {
    expect(bowlingPins(T, ALLEY)).toBe(10);
    expect(bowlingPins(D, ALLEY)).toBe(9);
    expect(bowlingPins(IN, ALLEY)).toBe(7);
    expect(bowlingPins(OUT, ALLEY)).toBe(3);
    expect(bowlingPins(GUTTER, ALLEY)).toBe(0);
    expect(bowlingPins(at(25, "INNER_BULL"), ALLEY)).toBe(0);
    expect(bowlingPins(OFF, ALLEY)).toBe(0);
  });
});

describe("walkBowlingFrame", () => {
  it("ends a frame on a strike", () => {
    expect(walkBowlingFrame([T], "REGULAR", ALLEY)).toMatchObject({
      pins: [10],
      marks: ["X"],
      done: true,
    });
  });

  it("caps the second dart at the pins still standing (a spare)", () => {
    expect(walkBowlingFrame([D, IN], "REGULAR", ALLEY)).toMatchObject({
      pins: [9, 1],
      marks: ["9", "/"],
      done: true,
    });
  });

  it("bans a second dart in the first dart's single band", () => {
    expect(walkBowlingFrame([IN, IN], "REGULAR", ALLEY).pins).toEqual([7, 0]);
    expect(walkBowlingFrame([OUT, OUT], "REGULAR", ALLEY).pins).toEqual([3, 0]);
    expect(walkBowlingFrame([IN, OUT], "REGULAR", ALLEY).marks).toEqual([
      "7",
      "/",
    ]);
  });

  it("does not ban a double after a double", () => {
    expect(walkBowlingFrame([D, D], "REGULAR", ALLEY).pins).toEqual([9, 1]);
  });

  it("counts a treble after a gutter as a spare, not a strike", () => {
    expect(walkBowlingFrame([GUTTER, T], "REGULAR", ALLEY).marks).toEqual([
      "-",
      "/",
    ]);
  });

  it("stays open after one non-strike dart, with the pins still standing", () => {
    expect(walkBowlingFrame([OUT], "REGULAR", ALLEY)).toMatchObject({
      done: false,
      standing: 7,
    });
  });

  it("sets fresh racks in the tenth frame after a strike", () => {
    expect(walkBowlingFrame([T, T, T], "TENTH", ALLEY)).toMatchObject({
      pins: [10, 10, 10],
      done: true,
    });
    expect(walkBowlingFrame([T, IN], "TENTH", ALLEY).done).toBe(false);
    expect(walkBowlingFrame([T, IN, IN], "TENTH", ALLEY).pins).toEqual([
      10, 7, 0,
    ]);
    expect(walkBowlingFrame([T, D, D], "TENTH", ALLEY).pins).toEqual([
      10, 9, 1,
    ]);
  });

  it("gives the tenth frame a third dart after a spare, none after an open rack", () => {
    expect(walkBowlingFrame([IN, OUT], "TENTH", ALLEY).done).toBe(false);
    expect(walkBowlingFrame([IN, OUT, T], "TENTH", ALLEY)).toMatchObject({
      pins: [7, 3, 10],
      done: true,
    });
    expect(walkBowlingFrame([IN, GUTTER], "TENTH", ALLEY).done).toBe(true);
  });
});

describe("bowlingFrameKind", () => {
  it("names frames 1-9 regular, the tenth, then tie-break frames", () => {
    expect(bowlingFrameKind(0)).toBe("REGULAR");
    expect(bowlingFrameKind(8)).toBe("REGULAR");
    expect(bowlingFrameKind(9)).toBe("TENTH");
    expect(bowlingFrameKind(10)).toBe("TIE_BREAK");
  });
});

describe("scoreBowlingFrames", () => {
  it("scores the rules' worked example: strike, spare, open = 36", () => {
    const { scores, running } = scoreBowlingFrames([[10], [3, 7], [3, 0]]);
    expect(scores).toEqual([20, 13, 3]);
    expect(running).toBe(36);
  });

  it("holds a strike's score until its two bonus darts are thrown, counting what has landed", () => {
    expect(scoreBowlingFrames([[10], [7]].slice(0, 1))).toEqual({
      scores: [null],
      running: 10,
    });
    expect(scoreBowlingFrames([[10], [10]])).toEqual({
      scores: [null, null],
      running: 30,
    });
  });

  it("bonuses with counted (capped) pins", () => {
    expect(scoreBowlingFrames([[10], [9, 1]]).scores[0]).toBe(20);
  });

  it("scores a perfect game at 300", () => {
    const frames = [...Array(9).fill([10]), [10, 10, 10]];
    expect(scoreBowlingFrames(frames)).toEqual({
      scores: [30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
      running: 300,
    });
  });
});

describe("bowlingStanding", () => {
  const seat = (pins: number[][], tieBreaks: number[] = []) => ({
    visits: pins.length + tieBreaks.length,
    frames: pins.map((p) => ({ pins: p, marks: [], score: null })),
    tieBreaks,
  });

  const pins = (n: number, frame: number[]) =>
    Array.from({ length: n }, () => frame);

  it("waits for every seat's ten frames, then the highest total wins", () => {
    expect(
      bowlingStanding([seat(pins(9, [3, 0])), seat(pins(10, [3, 0]))]).status,
    ).toBe("IN_PROGRESS");
    const high = seat(pins(10, [7, 0]));
    expect(bowlingStanding([seat(pins(10, [3, 0])), high])).toMatchObject({
      status: "COMPLETE",
      winner: 1,
    });
  });

  it("plays tied seats off by tie-break frame pins until one leads", () => {
    const level = pins(10, [3, 0]);
    expect(bowlingStanding([seat(level), seat(level)])).toMatchObject({
      status: "IN_PROGRESS",
      needs: [11, 11],
    });
    expect(bowlingStanding([seat(level, [7]), seat(level, [7])])).toMatchObject(
      { status: "IN_PROGRESS", needs: [12, 12] },
    );
    expect(
      bowlingStanding([seat(level, [7, 3]), seat(level, [7, 10])]),
    ).toMatchObject({ status: "COMPLETE", winner: 1 });
  });
});

describe("BowlingDartsEngine", () => {
  it("is registered for BOWLING_DARTS_V1", () => {
    expect(getEngineFactory("BOWLING_DARTS_V1")).toBe(
      bowlingDartsEngineFactory,
    );
  });

  it("closes a frame on a strike and hands the board to the next seat", () => {
    const game = engine();
    game.record(T);
    const state = game.state();
    expect(state.seats[0]).toMatchObject({ visits: 1, frame: 2, total: 10 });
    expect(state.activeParticipantRef).toBe("p2");
  });

  it("keeps an open frame on the thrower, with the pins standing", () => {
    const game = engine();
    game.record(OUT);
    const state = game.state();
    expect(state.activeParticipantRef).toBe("p1");
    expect(state.seats[0]).toMatchObject({ dartsInVisit: 1, standing: 7 });
  });

  it("scores frames and marks from the fact log", () => {
    const game = engine();
    bowl(game, [[T], [OUT, IN], [OUT, GUTTER]], open(3));
    const seat = game.state().seats[0];
    expect(seat.frames.map((frame) => frame.marks)).toEqual([
      ["X"],
      ["3", "/"],
      ["3", "-"],
    ]);
    expect(seat.frames.map((frame) => frame.score)).toEqual([20, 13, 3]);
    expect(seat.total).toBe(36);
  });

  it("completes after both seats' tenth frames when one total is highest", () => {
    const game = engine();
    const a = [...open(9), [T, T, T]];
    const b = open(10);
    bowl(game, a, b.slice(0, 9));
    b[9].slice(0, 1).forEach((dart) => game.record(dart));
    expect(game.wouldComplete(GUTTER)).toBe(true);
    game.record(GUTTER);
    const state = game.state();
    expect(state.status).toBe("COMPLETE");
    expect(state.winningSideKey).toBe("A");
    expect(state.seats[0].total).toBe(9 * 3 + 30);
  });

  it("throws tie-break frames on a tie and refuses darts once decided", () => {
    const game = engine();
    bowl(game, open(10), open(10));
    let state = game.state();
    expect(state.status).toBe("IN_PROGRESS");
    expect(state.activeParticipantRef).toBe("p1");
    game.record(T);
    expect(game.state().playoff).toBe(true);
    game.record(OUT);
    expect(game.wouldComplete(GUTTER)).toBe(true);
    game.record(GUTTER);
    state = game.state();
    expect(state.status).toBe("COMPLETE");
    expect(state.winningSideKey).toBe("A");
    expect(state.seats[0].tieBreaks).toEqual([10]);
    expect(state.seats[0].total).toBe(30);
    expect(() => game.record(T)).toThrow(/ended/);
  });

  it("keeps both totals unchanged through several tied tie-break frames", () => {
    const game = engine();
    bowl(game, open(14), open(14));
    const state = game.state();
    expect(state.status).toBe("IN_PROGRESS");
    expect(state.seats.map((seat) => seat.total)).toEqual([30, 30]);
    expect(state.seats[0].tieBreaks).toEqual([3, 3, 3, 3]);
    game.record(T);
    expect(game.state().seats[0].total).toBe(30);
  });

  it("undoes a strike back to an open frame", () => {
    const game = engine();
    game.record(T);
    game.undo();
    expect(game.state().seats[0]).toMatchObject({ visits: 0, frame: 1 });
    expect(game.state().activeParticipantRef).toBe("p1");
  });

  it("folds the same state from its own facts", () => {
    const game = engine();
    bowl(game, [[T], [D, IN]], [[OUT, OUT]]);
    expect(foldBowlingDartsState(game.facts(), CONFIG)).toEqual(game.state());
    expect(BOWLING_DARTS_FRAMES).toBe(10);
  });
});
