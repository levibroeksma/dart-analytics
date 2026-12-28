import { describe, expect, it } from "vitest";
import {
  bedOutcome,
  clockOutcome,
  isRoundClosed,
} from "@modules/game/around-the-clock-outcome.module";
import { rulesOf } from "@modules/game/around-the-clock-rules.module";
import type { AroundTheClockEngineConfig } from "@lib/types";
import type { AroundTheClockSeatState, TurnFact } from "@modules/types";

const turn = (participantRef: string, darts = 3, closed = true) =>
  ({
    participantRef,
    darts: Array.from({ length: darts }, () => ({})),
    completedAt: closed ? "2026-12-28T10:00:00.000Z" : null,
  }) as unknown as TurnFact;

const seat = (sideKey: string, over: object = {}) =>
  ({
    participantRef: `p${sideKey}`,
    sideKey,
    status: "IN_PROGRESS",
    ...over,
  }) as unknown as AroundTheClockSeatState;

const cleared = (sideKey: string, tiebreak: number | null = null) =>
  seat(sideKey, { status: "COMPLETE", bed: { tiebreak } });

describe("isRoundClosed", () => {
  it("needs a closed visit from every seat", () => {
    expect(isRoundClosed([], 2)).toBe(false);
    expect(isRoundClosed([turn("pA")], 2)).toBe(false);
    expect(isRoundClosed([turn("pA"), turn("pB", 1, false)], 2)).toBe(false);
    expect(isRoundClosed([turn("pA"), turn("pB")], 2)).toBe(true);
  });
});

describe("bedOutcome", () => {
  it("waits for the round to close", () => {
    expect(bedOutcome([cleared("A"), seat("B")], false).status).toBe(
      "IN_PROGRESS",
    );
  });

  it("gives the bed to the lone seat that cleared, then to the tiebreak", () => {
    expect(bedOutcome([cleared("A"), seat("B")], true)).toEqual({
      status: "COMPLETE",
      winningSideKey: "A",
    });
    expect(
      bedOutcome([cleared("A", 1), cleared("B", 2)], true).winningSideKey,
    ).toBe("B");
    expect(bedOutcome([cleared("A", 2), cleared("B", 2)], true).status).toBe(
      "TIE",
    );
  });
});

describe("clockOutcome", () => {
  const rules = rulesOf({ seats: [] } as unknown as AroundTheClockEngineConfig);

  it("gives the match to the seat with the fewest darts", () => {
    const turns = [turn("pA"), turn("pB"), turn("pB")];
    const done = { status: "COMPLETE" };
    expect(
      clockOutcome(rules, [seat("A", done), seat("B", done)], turns)
        .winningSideKey,
    ).toBe("A");
  });

  it("ends a solo run that is out", () => {
    expect(clockOutcome(rules, [seat("A", { status: "OUT" })], []).status).toBe(
      "COMPLETE",
    );
  });
});
