import { describe, expect, it } from "vitest";
import { FiveOhOneV3Config } from "@lib/types";
import { toSnapshot } from "@lib/game/rulesets/config-codec";

const base = {
  starting_score: 501,
  check_in: "STRAIGHT_IN",
  check_out: "DOUBLE_OUT",
  max_darts_per_turn: 3,
  max_visit_score: 180,
  duration_type: "MATCH",
  duration_value: null,
  legs: { mode: "FIRST_TO", count: 3 },
  sets: null,
  win_by_two: null,
};

const speed = {
  ...base,
  duration_type: "MINUTES",
  duration_value: 10,
  legs: null,
};

const accepts = (config: unknown) =>
  FiveOhOneV3Config.safeParse(config).success;

describe("FiveOhOneV3Config", () => {
  for (const check_in of ["STRAIGHT_IN", "DOUBLE_IN", "MASTER_IN"]) {
    for (const check_out of ["DOUBLE_OUT", "MASTER_OUT", "STRAIGHT_OUT"]) {
      it(`accepts ${check_in} with ${check_out}, as a match and with a clock`, () => {
        expect(accepts({ ...base, check_in, check_out })).toBe(true);
        expect(accepts({ ...speed, check_in, check_out })).toBe(true);
      });
    }
  }

  it.each([3, 30])("accepts a clock of %i minutes", (duration_value) => {
    expect(accepts({ ...speed, duration_value })).toBe(true);
  });

  it.each([
    [
      "a start of 3 nobody can finish",
      { ...base, starting_score: 3, check_in: "DOUBLE_IN" },
    ],
    ["an unknown in rule", { ...base, check_in: "TRIPLE_IN" }],
    ["a match with minutes", { ...base, duration_value: 10 }],
    ["a match without legs", { ...base, legs: null }],
    ["a clock without minutes", { ...speed, duration_value: null }],
    ["a clock of 2 minutes", { ...speed, duration_value: 2 }],
    ["a clock of 31 minutes", { ...speed, duration_value: 31 }],
    ["a clock with legs", { ...speed, legs: base.legs }],
    ["a clock with sets", { ...speed, sets: base.legs }],
    [
      "a clock with a margin",
      { ...speed, win_by_two: { cap: 5, scope: "EVERY_SET" } },
    ],
    ["even best-of legs", { ...base, legs: { mode: "BEST_OF", count: 4 } }],
    ["even best-of sets", { ...base, sets: { mode: "BEST_OF", count: 2 } }],
    [
      "a cap below the leg target",
      { ...base, win_by_two: { cap: 2, scope: "EVERY_SET" } },
    ],
    [
      "deciding set without sets",
      { ...base, win_by_two: { cap: 5, scope: "DECIDING_SET" } },
    ],
  ])("rejects %s", (_label, config) => {
    expect(accepts(config)).toBe(false);
  });

  it("decodes to a camelCase snapshot", () => {
    expect(toSnapshot("501_V3", speed)).toMatchObject({
      checkIn: "STRAIGHT_IN",
      checkOut: "DOUBLE_OUT",
      durationType: "MINUTES",
      durationValue: 10,
      legs: null,
    });
  });
});
