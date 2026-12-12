import { describe, it, expect } from "vitest";
import {
  bowlingDartsSeatResult,
  bowlingFrameLabel,
} from "@lib/game/bowling-darts-seats";

const seat = (tieBreaks: number[]) => ({
  participantRef: "p1",
  sideKey: "A",
  total: 36,
  frames: [
    { pins: [10], marks: ["X"], score: 20 },
    { pins: [3, 7], marks: ["3", "/"], score: 13 },
    { pins: [3, 0], marks: ["3", "-"], score: 3 },
  ],
  tieBreaks,
  visits: 3 + tieBreaks.length,
  dartsInVisit: 0,
  frame: 4,
  standing: 10,
});

describe("bowlingFrameLabel", () => {
  it("reads marks then score, a dash while the score waits on bonus darts", () => {
    expect(bowlingFrameLabel({ pins: [10], marks: ["X"], score: 30 })).toBe(
      "X · 30",
    );
    expect(bowlingFrameLabel({ pins: [10], marks: ["X"], score: null })).toBe(
      "X · —",
    );
  });
});

describe("bowlingDartsSeatResult", () => {
  it("projects each frame's line and marks no tie-break with a dash", () => {
    expect(bowlingDartsSeatResult(seat([]))).toEqual({
      participantRef: "p1",
      sideKey: "A",
      total: 36,
      frames: ["X · 20", "3 / · 13", "3 - · 3"],
      tieBreak: "—",
    });
  });

  it("lists tie-break pins", () => {
    expect(bowlingDartsSeatResult(seat([7, 10])).tieBreak).toBe("7 · 10");
  });
});
