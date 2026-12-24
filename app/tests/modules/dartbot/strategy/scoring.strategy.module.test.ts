import { describe, expect, it } from "vitest";
import { chooseTarget } from "@modules/dartbot/strategy/scoring.strategy.module";

describe("chooseTarget", () => {
  it("always aims at treble 20 — Score Training has no checkout or decision to route on", () => {
    expect(chooseTarget()).toEqual({ targetNumber: 20, zoneKey: "TREBLE" });
  });

  it("is deterministic across repeated calls, since it reads no state", () => {
    expect(chooseTarget()).toEqual(chooseTarget());
  });
});

describe("chooseTarget by variant", () => {
  const T20 = { targetNumber: 20, zoneKey: "TREBLE" };
  const BULL = { targetNumber: 25, zoneKey: "INNER_BULL" };

  it.each([
    ["STANDARD", T20],
    ["MULTIPLE_COUNT_UP", T20],
    ["STREAK", T20],
    ["BIG_BULL", BULL],
    ["EAGLES_EYE", BULL],
  ] as const)("%s keeps one aim on every visit", (variant, target) => {
    expect(chooseTarget(variant, 0)).toEqual(target);
    expect(chooseTarget(variant, 1)).toEqual(target);
  });

  it("aims low on the visits Up Down subtracts", () => {
    expect(chooseTarget("UP_DOWN", 0)).toEqual(T20);
    expect(chooseTarget("UP_DOWN", 1)).toEqual({
      targetNumber: 1,
      zoneKey: "OUTER_SINGLE",
    });
    expect(chooseTarget("UP_DOWN", 2)).toEqual(T20);
  });
});
