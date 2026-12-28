import { describe, expect, it } from "vitest";
import {
  countOfBudget,
  ORDER_MODE_LABELS,
  joinSubtitle,
  orderModeLabel,
  orderModeSentenceLabel,
  seatNumbersSubtitle,
} from "@lib/game/play-subtitle";

describe("joinSubtitle", () => {
  it("joins parts with a middle dot", () => {
    expect(joinSubtitle(["LEG 2", "FIRST TO 3"])).toBe("LEG 2 · FIRST TO 3");
  });

  it("drops empty parts", () => {
    expect(joinSubtitle(["", "ROUND 4", ""])).toBe("ROUND 4");
  });

  it("is empty when every part is", () => {
    expect(joinSubtitle(["", ""])).toBe("");
  });
});

describe("orderModeLabel", () => {
  it.each([
    ["LOW_TO_HIGH", "LOW → HIGH"],
    ["HIGH_TO_LOW", "HIGH → LOW"],
    ["RANDOM", "RANDOM"],
  ] as const)("maps %s to %s", (mode, expected) => {
    expect(orderModeLabel(mode)).toBe(expected);
  });

  it("is blank for a missing mode", () => {
    expect(orderModeLabel(undefined)).toBe("");
  });

  it("is blank for a mode it does not know", () => {
    expect(orderModeLabel("SPIRAL" as never)).toBe("");
  });
});

describe("orderModeSentenceLabel", () => {
  it.each([
    ["LOW_TO_HIGH", "Low → High"],
    ["HIGH_TO_LOW", "High → Low"],
    ["RANDOM", "Random"],
  ] as const)("maps %s to %s", (mode, expected) => {
    expect(orderModeSentenceLabel(mode)).toBe(expected);
  });

  it("is blank for a missing or unknown mode", () => {
    expect(orderModeSentenceLabel(undefined)).toBe("");
    expect(orderModeSentenceLabel("SPIRAL" as never)).toBe("");
  });
});

describe("ORDER_MODE_LABELS", () => {
  it("keeps the setup wording, in setup order", () => {
    expect(Object.entries(ORDER_MODE_LABELS)).toEqual([
      ["LOW_TO_HIGH", "Low → High"],
      ["HIGH_TO_LOW", "High → Low"],
      ["RANDOM", "Random"],
    ]);
  });
});

describe("seatNumbersSubtitle", () => {
  it("pairs each seat's name with its number; blank without a config", () => {
    expect(
      seatNumbersSubtitle({
        seats: [{ displayName: "You" }, { displayName: "Guest" }],
        seatNumbers: [20, 19],
      }),
    ).toBe("YOU: 20 · GUEST: 19");
    expect(seatNumbersSubtitle(null)).toBe("");
  });
});

describe("countOfBudget", () => {
  it("counts against a budget and holds at the last one", () => {
    expect(countOfBudget("ROUND", 3, 10)).toBe("ROUND 3 OF 10");
    expect(countOfBudget("ROUND", 11, 10)).toBe("ROUND 10 OF 10");
  });

  it("counts on without a budget", () => {
    expect(countOfBudget("ATTEMPT", 4, null)).toBe("ATTEMPT 4");
  });
});
