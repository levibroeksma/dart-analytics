import { describe, expect, it } from "vitest";
import {
  marksClockActions,
  marksRunsResult,
  marksTimedConfig,
} from "@lib/game/marks-timed-play";
import {
  applyMarksDart,
  initialMarksSeat,
  nextMarksRun,
  withMarksRuns,
} from "@modules/game/marks-close.module";

const untimed = initialMarksSeat({ participantRef: "p1", sideKey: "A" }, 1);
const fresh = withMarksRuns(untimed);
const TREBLE = { objectiveIndex: 0, marks: 3 };
const play = (...darts: (typeof TREBLE | null)[]) =>
  darts.reduce(
    (seat, hit) => nextMarksRun(applyMarksDart(seat, hit), fresh),
    fresh,
  );

describe("marksTimedConfig", () => {
  it("returns only a snapshot that carries a duration", () => {
    const timed = { seats: [], durationType: "MINUTES", durationValue: 10 };
    expect(marksTimedConfig(timed)).toBe(timed);
    expect(marksTimedConfig({ seats: [] })).toBeNull();
    expect(marksTimedConfig(null)).toBeNull();
  });
});

describe("marksRunsResult", () => {
  it("adds nothing to an untimed seat", () => {
    expect(marksRunsResult(untimed)).toEqual({});
  });

  it("reads the best run, and totals over every run", () => {
    expect(marksRunsResult(play(null, TREBLE, TREBLE, null))).toMatchObject({
      runs: 2,
      bestRun: 1,
      darts: 4,
      dartsToClose: [1],
    });
  });

  it("shows the open run when none was finished", () => {
    expect(marksRunsResult(play(null))).toMatchObject({
      runs: 0,
      bestRun: null,
      darts: 1,
      dartsToClose: [null],
    });
  });
});

describe("marksClockActions", () => {
  it("brings the pause control along with the clock it reads", () => {
    expect(Object.keys(marksClockActions())).toEqual(
      expect.arrayContaining(["timer", "togglePause", "isTimed"]),
    );
  });
});
