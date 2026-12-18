import { describe, expect, it } from "vitest";
import {
  EMPTY_SESSION_MAX_AGE_MS,
  isEmptyHere,
  staleEmptySessions,
} from "@lib/game/empty-sessions";
import type { SessionActiveData } from "@client/api/sessions";
import type { LocalGame } from "@lib/types";

function session(
  sessionId: string,
  startedAt = "2026-12-17T07:00:00.000Z",
  isRoutineStep = false,
): SessionActiveData {
  return {
    sessionId,
    gameTypeKey: "501",
    gameTypeName: "501",
    captureModeKey: null,
    inputModeKey: null,
    rulesetVersionKey: null,
    isRoutineStep,
    progress: null,
    startedAt,
  };
}

function record(sessionId: string, turns: number): LocalGame {
  return {
    sessionId,
    rulesetVersionKey: null,
    configSnapshot: null,
    stages: [],
    turns: Array.from(
      { length: turns },
      () => ({}) as LocalGame["turns"][number],
    ),
  };
}

describe("isEmptyHere", () => {
  it("is true when this device holds the record and it has no turns", () => {
    expect(isEmptyHere(session("a"), { a: record("a", 0) })).toBe(true);
  });

  it("is false when the record has a turn", () => {
    expect(isEmptyHere(session("a"), { a: record("a", 1) })).toBe(false);
  });

  it("is false when this device holds no record", () => {
    expect(isEmptyHere(session("a"), {})).toBe(false);
  });

  it("is false for a routine step", () => {
    expect(
      isEmptyHere(session("a", undefined, true), { a: record("a", 0) }),
    ).toBe(false);
  });
});

describe("staleEmptySessions", () => {
  const now = new Date("2026-12-17T20:00:00.000Z");

  it("is twelve hours", () => {
    expect(EMPTY_SESSION_MAX_AGE_MS).toBe(12 * 60 * 60 * 1000);
  });

  it("includes an empty session strictly older than twelve hours", () => {
    const old = session("a", "2026-12-17T07:59:59.000Z");
    expect(staleEmptySessions([old], { a: record("a", 0) }, now)).toEqual([
      old,
    ]);
  });

  it("excludes an empty session exactly twelve hours old", () => {
    const edge = session("a", "2026-12-17T08:00:00.000Z");
    expect(staleEmptySessions([edge], { a: record("a", 0) }, now)).toEqual([]);
  });

  it("excludes a session started in the future", () => {
    const ahead = session("a", "2026-12-18T00:00:00.000Z");
    expect(staleEmptySessions([ahead], { a: record("a", 0) }, now)).toEqual([]);
  });

  it("excludes old sessions that have turns or no record here", () => {
    const played = session("a", "2026-12-16T00:00:00.000Z");
    const elsewhere = session("b", "2026-12-16T00:00:00.000Z");
    expect(
      staleEmptySessions([played, elsewhere], { a: record("a", 2) }, now),
    ).toEqual([]);
  });
});
