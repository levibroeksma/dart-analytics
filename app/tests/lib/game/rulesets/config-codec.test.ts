import { describe, expect, it } from "vitest";
import { toSnapshot, toWireConfig } from "@lib/game/rulesets/config-codec";

describe("config codec", () => {
  it("maps snake_case wire config onto a camelCase snapshot", () => {
    expect(
      toSnapshot("SCORE_TRAINING_V1", {
        duration_type: "ROUNDS",
        duration_value: 10,
        max_darts_per_turn: 3,
        max_visit_score: 180,
      }),
    ).toEqual({
      durationType: "ROUNDS",
      durationValue: 10,
      maxDartsPerTurn: 3,
      maxVisitScore: 180,
    });
  });

  it("round-trips back to wire shape", () => {
    const wire = {
      duration_type: "MINUTES",
      duration_value: 5,
      max_darts_per_turn: 3,
      max_visit_score: 180,
    };
    expect(
      toWireConfig("SCORE_TRAINING_V1", toSnapshot("SCORE_TRAINING_V1", wire)),
    ).toEqual(wire);
  });

  it("applies schema defaults for omitted optional keys", () => {
    const snapshot = toSnapshot("BOBS27_V1", { start_score: 27 });
    expect(snapshot).toEqual({
      startScore: 27,
      bullHitValue: 50,
      missPenaltyMultiplier: 1,
    });
  });

  it("rejects a config that fails its ruleset schema", () => {
    expect(() =>
      toSnapshot("SCORE_TRAINING_V1", { duration_type: "WEEKS" }),
    ).toThrow();
  });

  it("rejects values no V1 ruleset supports", () => {
    expect(() =>
      toSnapshot("SINGLES_V1", { order_mode: "SIDEWAYS", difficulty: "HARD" }),
    ).toThrow();
  });

  it("carries the 501 leg count and visit cap", () => {
    const snapshot = toSnapshot("501_V1", {
      starting_score: 501,
      legs_to_win: 3,
      check_in: "STRAIGHT_IN",
      check_out: "DOUBLE_OUT",
      max_darts_per_turn: 3,
      max_visit_score: 180,
    });
    expect(snapshot.legsToWin).toBe(3);
    expect(snapshot.maxVisitScore).toBe(180);
  });

  it("carries mode through the BOBS27_V2 snapshot and back", () => {
    const snapshot = toSnapshot("BOBS27_V2", { mode: "EASY" });
    expect(snapshot).toEqual({
      mode: "EASY",
      startScore: 27,
      bullHitValue: 50,
      missPenaltyMultiplier: 1,
    });
    expect(toWireConfig("BOBS27_V2", snapshot)).toEqual({
      mode: "EASY",
      start_score: 27,
      bull_hit_value: 50,
      miss_penalty_multiplier: 1,
    });
  });
});

describe("DOUBLES_TRAINING_V2 codec", () => {
  it("carries mode through the snapshot and back", () => {
    const wire = {
      mode: "CHALLENGE" as const,
      order_mode: "LOW_TO_HIGH" as const,
      target_order: [
        1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20,
        25,
      ],
    };
    const snapshot = toSnapshot("DOUBLES_TRAINING_V2", wire);
    expect(snapshot).toEqual({
      mode: "CHALLENGE",
      orderMode: "LOW_TO_HIGH",
      targetOrder: wire.target_order,
    });
    expect(toWireConfig("DOUBLES_TRAINING_V2", snapshot)).toEqual(wire);
  });
});

describe("DOUBLES_TRAINING_V3 codec", () => {
  it("carries the duration through the snapshot and back", () => {
    const wire = {
      mode: "HARD" as const,
      order_mode: "LOW_TO_HIGH" as const,
      target_order: [...Array.from({ length: 20 }, (_, i) => i + 1), 25],
      duration_type: "MINUTES" as const,
      duration_value: 10,
    };
    const snapshot = toSnapshot("DOUBLES_TRAINING_V3", wire);
    expect(snapshot).toMatchObject({
      durationType: "MINUTES",
      durationValue: 10,
    });
    expect(toWireConfig("DOUBLES_TRAINING_V3", snapshot)).toEqual(wire);
  });
});
