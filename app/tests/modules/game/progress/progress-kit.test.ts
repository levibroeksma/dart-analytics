import { describe, expect, it } from "vitest";
import {
  activeOf,
  big,
  countOf,
  labelAt,
  playersLabel,
  seatProgress,
  soloOr,
} from "@modules/game/progress/progress-kit";
import type { EngineFacts } from "@modules/types";

const facts: EngineFacts = { stages: [], turns: [] };
const seat = (participantRef: string, total: number) => ({
  participantRef,
  total,
});
const stateOf = (activeParticipantRef: string | null) =>
  ({
    activeParticipantRef,
    seats: [seat("a", 0), seat("b", 40)],
  }) as unknown as Parameters<typeof activeOf>[0];

describe("progress kit", () => {
  it("finds the seat to throw, and none once the game is over", () => {
    expect(activeOf(stateOf("b"))?.participantRef).toBe("b");
    expect(activeOf(stateOf(null))).toBeUndefined();
  });

  it("keeps a zero headline and drops an unknown one", () => {
    expect(big(0, "POINTS")).toEqual({ value: "0", label: "POINTS" });
    expect(big(null, "POINTS")).toBeNull();
    expect(big(undefined, "POINTS")).toBeNull();
  });

  it("caps a count at its total", () => {
    expect(countOf("Round", 3, 10)).toBe("Round 3 of 10");
    expect(countOf("Round", 11, 10)).toBe("Round 10 of 10");
  });

  it("labels the target at an index, and nothing past the path", () => {
    const path = [{ kind: "BULL" }] as const;
    expect(labelAt(path, 0)).not.toBeNull();
    expect(labelAt(path, 1)).toBeNull();
    expect(labelAt(path, undefined)).toBeNull();
  });

  it("names the seat count", () => {
    expect(playersLabel({ seats: [1, 2, 3] })).toBe("3 players");
    expect(soloOr({ seats: [1] })).toBe("Solo");
    expect(soloOr({ seats: [1, 2] })).toBe("2 players");
    expect(soloOr({ seats: [1, 2] }, "1v1")).toBe("1v1");
  });

  it("builds a summary from the thrower's seat", () => {
    const summarize = seatProgress({
      fold: (_facts: EngineFacts, config: { active: string | null }) =>
        stateOf(config.active) as ReturnType<typeof stateOf> & {
          seats: ReturnType<typeof seat>[];
        },
      value: "total",
      label: "POINTS",
      detail: ({ seat }) => ["1v1", seat ? "throwing" : ""],
    });
    expect(summarize({ active: "b" }, facts)).toEqual({
      detail: "1v1 · throwing",
      big: { value: "40", label: "POINTS" },
    });
    expect(summarize({ active: null }, facts)).toEqual({
      detail: "1v1",
      big: null,
    });
  });
});
