import { describe, expect, it } from "vitest";
import {
  applyMarksDart,
  bestMarksRun,
  effectiveMarks,
  initialMarksSeat,
  marksPerRound,
  marksTotals,
  nextMarksRun,
  tallyMarksDart,
  withMarksRuns,
} from "@modules/game/marks-close.module";

const seat = { participantRef: "p1", sideKey: "A" };

describe("initialMarksSeat", () => {
  it("starts n objectives at zero marks and open", () => {
    const state = initialMarksSeat(seat, 4);
    expect(state.marks).toEqual([0, 0, 0, 0]);
    expect(state.closedAtDart).toEqual([null, null, null, null]);
    expect(state.dartsThrown).toBe(0);
    expect(state.dartsThisVisit).toBe(0);
    expect(state.status).toBe("IN_PROGRESS");
  });
});

describe("applyMarksDart", () => {
  it("counts a null hit as a thrown dart only", () => {
    const next = applyMarksDart(initialMarksSeat(seat, 2), null);
    expect(next.marks).toEqual([0, 0]);
    expect(next.dartsThrown).toBe(1);
    expect(next.dartsThisVisit).toBe(1);
  });

  it("adds marks to the hit objective", () => {
    const next = applyMarksDart(initialMarksSeat(seat, 2), {
      objectiveIndex: 1,
      marks: 2,
    });
    expect(next.marks).toEqual([0, 2]);
  });

  it("caps at 3 and stamps closedAtDart on the closing dart", () => {
    let state = applyMarksDart(initialMarksSeat(seat, 2), {
      objectiveIndex: 0,
      marks: 2,
    });
    state = applyMarksDart(state, { objectiveIndex: 0, marks: 2 });
    expect(state.marks[0]).toBe(3);
    expect(state.closedAtDart).toEqual([2, null]);
  });

  it("adds nothing to a closed objective", () => {
    let state = applyMarksDart(initialMarksSeat(seat, 2), {
      objectiveIndex: 0,
      marks: 3,
    });
    state = applyMarksDart(state, { objectiveIndex: 0, marks: 3 });
    expect(state.marks[0]).toBe(3);
    expect(state.closedAtDart[0]).toBe(1);
    expect(state.dartsThrown).toBe(2);
  });

  it("completes on the last close and resets the visit counter", () => {
    let state = applyMarksDart(initialMarksSeat(seat, 2), {
      objectiveIndex: 0,
      marks: 3,
    });
    state = applyMarksDart(state, { objectiveIndex: 1, marks: 3 });
    expect(state.status).toBe("COMPLETE");
    expect(state.dartsThisVisit).toBe(0);
  });

  it("resets the visit counter after 3 darts", () => {
    let state = initialMarksSeat(seat, 2);
    for (let dart = 0; dart < 2; dart += 1) {
      state = applyMarksDart(state, null);
    }
    expect(state.dartsThisVisit).toBe(2);
    state = applyMarksDart(state, null);
    expect(state.dartsThisVisit).toBe(0);
    expect(state.dartsThrown).toBe(3);
  });

  it("throws once the seat is complete", () => {
    const done = applyMarksDart(initialMarksSeat(seat, 1), {
      objectiveIndex: 0,
      marks: 3,
    });
    expect(() => applyMarksDart(done, null)).toThrow(
      "Cannot record a dart once the game has ended; undo first to correct it.",
    );
  });
});

describe("effectiveMarks and marksPerRound", () => {
  it("sums marks after the cap", () => {
    let state = applyMarksDart(initialMarksSeat(seat, 3), {
      objectiveIndex: 0,
      marks: 3,
    });
    state = applyMarksDart(state, { objectiveIndex: 1, marks: 2 });
    expect(effectiveMarks(state)).toBe(5);
  });

  it("is 0 MPR before any dart", () => {
    expect(marksPerRound(initialMarksSeat(seat, 3))).toBe(0);
  });

  it("is marks over darts times 3", () => {
    let state = applyMarksDart(initialMarksSeat(seat, 3), {
      objectiveIndex: 0,
      marks: 3,
    });
    state = applyMarksDart(state, null);
    expect(marksPerRound(state)).toBe(4.5);
  });
});

describe("hit tallies", () => {
  it("start at zero", () => {
    const state = initialMarksSeat(seat, 3);
    expect(state.objectiveHits).toEqual([0, 0, 0]);
    expect(state.trebleHits).toBe(0);
  });

  it("count every hit per objective, even after it closed", () => {
    let state = initialMarksSeat(seat, 2);
    state = applyMarksDart(state, { objectiveIndex: 0, marks: 3 });
    state = applyMarksDart(state, { objectiveIndex: 0, marks: 1 });
    state = applyMarksDart(state, null);
    expect(state.objectiveHits).toEqual([2, 0]);
  });

  it("count 3-mark hits as trebles, even after the target closed", () => {
    let state = initialMarksSeat(seat, 2);
    state = applyMarksDart(state, { objectiveIndex: 0, marks: 3 });
    state = applyMarksDart(state, { objectiveIndex: 0, marks: 3 });
    state = applyMarksDart(state, { objectiveIndex: 1, marks: 2 });
    expect(state.trebleHits).toBe(2);
  });
});

describe("tallyMarksDart", () => {
  const three = (marks: number[]) => ({
    ...initialMarksSeat(seat, 3),
    marks,
  });

  it("reports the marks beyond the third as spare", () => {
    const { fields, spare } = tallyMarksDart(three([2, 0, 0]), {
      objectiveIndex: 0,
      marks: 3,
    });
    expect(fields.marks).toEqual([3, 0, 0]);
    expect(fields.closedAtDart).toEqual([1, null, null]);
    expect(spare).toBe(2);
  });

  it("treats every mark as spare once the objective is closed", () => {
    const { fields, spare } = tallyMarksDart(three([3, 0, 0]), {
      objectiveIndex: 0,
      marks: 2,
    });
    expect(fields.marks).toEqual([3, 0, 0]);
    expect(fields.closedAtDart).toEqual([null, null, null]);
    expect(spare).toBe(2);
  });

  it("counts a miss as a thrown dart with no spare", () => {
    const { fields, spare } = tallyMarksDart(three([1, 0, 0]), null);
    expect(fields.dartsThrown).toBe(1);
    expect(spare).toBe(0);
  });

  it("tallies the hit and the treble count", () => {
    const { fields } = tallyMarksDart(three([0, 0, 0]), {
      objectiveIndex: 1,
      marks: 3,
    });
    expect(fields.objectiveHits).toEqual([0, 1, 0]);
    expect(fields.trebleHits).toBe(1);
  });
});

describe("dip", () => {
  const three = (marks: number[]) => ({
    ...initialMarksSeat(seat, 3),
    marks,
  });

  it("marks a second objective from one dart and counts the dart once", () => {
    const { fields, spare } = tallyMarksDart(
      three([0, 0, 0]),
      { objectiveIndex: 0, marks: 3 },
      { objectiveIndex: 1, marks: 1 },
    );
    expect(fields.marks).toEqual([3, 1, 0]);
    expect(fields.objectiveHits).toEqual([1, 1, 0]);
    expect(fields.trebleHits).toBe(1);
    expect(fields.dartsThrown).toBe(1);
    expect(spare).toBe(0);
  });

  it("stamps closedAtDart for both objectives a dart closes", () => {
    const { fields } = tallyMarksDart(
      three([0, 2, 0]),
      { objectiveIndex: 0, marks: 3 },
      { objectiveIndex: 1, marks: 1 },
    );
    expect(fields.closedAtDart).toEqual([1, 1, null]);
  });

  it("takes spare and treble hits from the primary hit only", () => {
    const { fields, spare } = tallyMarksDart(
      three([2, 0, 0]),
      { objectiveIndex: 0, marks: 2 },
      { objectiveIndex: 1, marks: 3 },
    );
    expect(spare).toBe(1);
    expect(fields.trebleHits).toBe(0);
  });

  it.each([
    null,
    { objectiveIndex: 1, marks: 1 },
    { objectiveIndex: 2, marks: 3 },
  ])("an omitted dip equals a null dip for hit %j", (hit) => {
    expect(tallyMarksDart(three([1, 1, 1]), hit)).toEqual(
      tallyMarksDart(three([1, 1, 1]), hit, null),
    );
  });

  it("completes the seat when the dip closes the last open objective", () => {
    const next = applyMarksDart(
      three([3, 2, 3]),
      { objectiveIndex: 0, marks: 1 },
      { objectiveIndex: 1, marks: 1 },
    );
    expect(next.status).toBe("COMPLETE");
    expect(next.dartsThisVisit).toBe(0);
  });
});

describe("runs against the clock", () => {
  const fresh = withMarksRuns(initialMarksSeat(seat, 1));
  const TREBLE = { objectiveIndex: 0, marks: 3 };
  const SINGLE = { objectiveIndex: 0, marks: 1 };
  /** Plays every list as one run, banking each close-out. */
  const play = (...darts: (typeof SINGLE | null)[]) =>
    darts.reduce(
      (state, hit) => nextMarksRun(applyMarksDart(state, hit), fresh),
      fresh,
    );

  it("returns a seat that is still closing as is", () => {
    const open = applyMarksDart(fresh, SINGLE);
    expect(nextMarksRun(open, fresh)).toBe(open);
  });

  it("totals darts, marks and marks per round over every run", () => {
    const state = play(null, TREBLE, TREBLE, SINGLE);
    expect(state.runs?.finished.map((run) => run.darts)).toEqual([2, 1]);
    expect(marksTotals(state)).toMatchObject({
      darts: 4,
      marks: 7,
      marksPerObjective: [7],
    });
    expect(marksPerRound(state)).toBeCloseTo((7 / 4) * 3);
  });

  it("totals an untimed seat from its one run", () => {
    const state = applyMarksDart(initialMarksSeat(seat, 2), SINGLE);
    expect(marksTotals(state)).toMatchObject({
      darts: 1,
      marks: 1,
      marksPerObjective: [1, 0],
    });
    expect(bestMarksRun(state)).toBeNull();
  });

  it("picks the run with the fewest darts, the earliest on a tie", () => {
    expect(bestMarksRun(fresh)).toBeNull();
    const state = play(null, TREBLE, TREBLE, TREBLE);
    expect(bestMarksRun(state)).toBe(state.runs?.finished[1]);
  });
});
