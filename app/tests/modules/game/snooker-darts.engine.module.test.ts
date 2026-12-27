import { describe, expect, it } from "vitest";
import {
  SNOOKER_COLOURS,
  SnookerDartsEngine,
  calledColour,
  colourValue,
  endFrame,
  foldSnookerDartsState,
  lands,
  snookerDartsEngineFactory,
  snookerIntent,
  snookerTableLabel,
} from "@modules/game/snooker-darts.engine.module";
import type { DartObservation, DartZoneKey } from "@modules/types";

const seat = (n: number) => ({
  participantRef: `p${n}`,
  displayName: `P${n}`,
  sideKey: "AB"[n - 1],
  participantTypeKey: n === 1 ? ("PLAYER" as const) : ("GUEST" as const),
});
const CONFIG = { seats: [seat(1), seat(2)] };

const dart = (
  number: number | null,
  zone: DartZoneKey = "INNER_SINGLE",
  call?: number,
): DartObservation => ({
  hitTargetNumber: number,
  hitZoneKey: zone,
  locationX: null,
  locationY: null,
  ...(call !== undefined && {
    intent: { intendedTargetNumber: call, intendedZoneKey: null },
  }),
});
const miss = dart(null, "MISS");
const bull = dart(25, "OUTER_BULL");
/** A colour dart called at `number` that pots it. */
const colour = (number: number) =>
  number === 25 ? { ...bull, ...callOf(25) } : dart(number, "TREBLE", number);
const callOf = (number: number) => ({
  intent: { intendedTargetNumber: number, intendedZoneKey: null },
});

function play(darts: DartObservation[]) {
  const engine = new SnookerDartsEngine(CONFIG);
  for (const each of darts) engine.record(each);
  return engine;
}

/** Every red potted by seat 1, each followed by a potted black: 15 × 8 = 120. */
const maximumReds = (): DartObservation[] =>
  Array.from({ length: 15 }, (_, index) => [
    dart(index + 1),
    colour(25),
  ]).flat();

describe("lands and colourValue", () => {
  it("pots a number in any ring, and the black in either bull", () => {
    expect(lands(dart(16, "DOUBLE"), 16)).toBe(true);
    expect(lands(dart(16, "TREBLE"), 17)).toBe(false);
    expect(lands(dart(25, "INNER_BULL"), 25)).toBe(true);
    expect(lands(bull, 25)).toBe(true);
    expect(lands(miss, 16)).toBe(false);
  });

  it("values yellow 2 up to black 7", () => {
    expect(SNOOKER_COLOURS.map(colourValue)).toEqual([2, 3, 4, 5, 6, 7]);
  });

  it("reads a call off the live dart or the stored fact", () => {
    expect(calledColour(colour(19))).toBe(19);
    expect(
      calledColour({ ...miss, intendedTargetNumber: 20 } as DartObservation),
    ).toBe(20);
    expect(calledColour(miss)).toBeNull();
  });
});

describe("SnookerDartsEngine", () => {
  it("pots a red for 1, then the called colour, and keeps the break open", () => {
    const engine = play([dart(7, "DOUBLE"), colour(20)]);
    const state = engine.state();
    expect(state).toMatchObject({ phase: "RED", thrower: 0, visitDarts: 1 });
    expect(state.redsLeft).not.toContain(7);
    expect(state.seats[0]).toMatchObject({
      score: 7,
      reds: 1,
      colours: 1,
      breakPoints: 7,
    });
    expect(engine.facts().turns).toHaveLength(1);
  });

  it("stores the call as a number with no ring, and a red as no intent", () => {
    const darts = play([dart(7), colour(20)]).facts().turns[0].darts;
    expect(darts[0]).toMatchObject({
      intendedTargetNumber: null,
      intendedZoneKey: null,
    });
    expect(darts[1]).toMatchObject({
      intendedTargetNumber: 20,
      intendedZoneKey: null,
    });
  });

  it("fouls a miss on a red for 4 to the opponent and passes the table", () => {
    const state = play([miss]).state();
    expect(state.seats[1].score).toBe(4);
    expect(state.seats[0]).toMatchObject({ fouls: 1, breakPoints: 0 });
    expect(state).toMatchObject({ thrower: 1, phase: "RED", visitDarts: 0 });
  });

  it("fouls a potted red, a colour on a red, and the wrong colour", () => {
    expect(play([dart(7), colour(16), dart(7)]).state().seats[1].score).toBe(4);
    expect(play([dart(16)]).state().seats[1].score).toBe(4);
    const wrong = play([dart(7), { ...dart(19), ...callOf(20) }]).state();
    expect(wrong.seats[1].score).toBe(6);
    expect(wrong).toMatchObject({ thrower: 1, phase: "RED" });
  });

  it("pays the higher of 4 or the called colour", () => {
    expect(
      play([dart(3), { ...miss, ...callOf(16) }]).state().seats[1].score,
    ).toBe(4);
    expect(
      play([dart(3), { ...miss, ...callOf(25) }]).state().seats[1].score,
    ).toBe(7);
    // Potting the wrong colour pays the ball aimed at: pink called, green hit.
    const wrong = play([dart(3), dart(17, "TREBLE", 20)]);
    expect(wrong.state().seats[1].score).toBe(6);
  });

  it("moves to the final colours after the colour that follows the last red", () => {
    const state = play(maximumReds()).state();
    expect(state).toMatchObject({ phase: "FINAL", finalIndex: 0 });
    expect(state.seats[0].score).toBe(120);
    expect(snookerIntent(state)).toEqual({
      intendedTargetNumber: 16,
      intendedZoneKey: null,
    });
  });

  it("starts the opponent at yellow when the last red's colour is missed", () => {
    const darts = maximumReds();
    darts[29] = { ...miss, ...callOf(25) };
    const state = play(darts).state();
    expect(state).toMatchObject({ phase: "FINAL", finalIndex: 0, thrower: 1 });
    expect(state.seats[1].score).toBe(7);
  });

  it("clears the colours in order and ends on the black, higher total winning", () => {
    const engine = play([
      ...maximumReds(),
      ...SNOOKER_COLOURS.map((number) => (number === 25 ? bull : dart(number))),
    ]);
    const state = engine.state();
    expect(state).toMatchObject({ status: "COMPLETE", winningSideKey: "A" });
    expect(state.seats[0]).toMatchObject({ score: 147, bestBreak: 147 });
    expect(() => engine.record(miss)).toThrow();
  });

  it("passes the table on a missed final colour, which the opponent then aims at", () => {
    const state = play([...maximumReds(), dart(16), miss]).state();
    expect(state).toMatchObject({ finalIndex: 1, thrower: 1 });
    expect(state.seats[1].score).toBe(4);
  });

  it("reports a tie on equal totals", () => {
    const state = play([]).state();
    state.seats[0].score = 60;
    state.seats[1].score = 60;
    endFrame(state);
    expect(state).toMatchObject({ status: "COMPLETE", winningSideKey: null });
    expect(state.seats.map((each) => each.won)).toEqual([false, false]);
  });

  it("refolds the stored facts to the same state", () => {
    const engine = play([dart(7), colour(20), miss, dart(3), colour(25)]);
    expect(foldSnookerDartsState(engine.facts(), CONFIG)).toEqual(
      engine.state(),
    );
  });

  it("labels the table: reds left, one red in the singular, then the final colours", () => {
    expect(snookerTableLabel(play([]).state())).toBe("15 reds left");
    const lastRed = play(maximumReds().slice(0, 28)).state();
    expect(snookerTableLabel(lastRed)).toBe("1 red left");
    expect(snookerTableLabel(play(maximumReds()).state())).toBe(
      "Final colours",
    );
  });

  it("registers its factory for SNOOKER_DARTS_V1", () => {
    expect(snookerDartsEngineFactory.rulesetVersionKey).toBe(
      "SNOOKER_DARTS_V1",
    );
  });
});

describe("SNOOKER_DARTS_V2", () => {
  it("racks 6 reds in the short frame, then goes to the colours", () => {
    const engine = new SnookerDartsEngine({ ...CONFIG, reds: 6 });
    expect(engine.state().redsLeft).toEqual([1, 2, 3, 4, 5, 6]);
    for (let red = 1; red <= 6; red += 1) {
      engine.record(dart(red));
      engine.record(colour(25));
    }
    expect(engine.state().redsLeft).toEqual([]);
    expect(engine.state().phase).toBe("FINAL");
  });

  it("misses on a number the short frame doesn't rack", () => {
    const engine = new SnookerDartsEngine({ ...CONFIG, reds: 6 });
    engine.record(dart(7));
    expect(engine.state().seats[0]).toMatchObject({ score: 0, reds: 0 });
  });
});
