import { describe, expect, it } from "vitest";
import { checkoutPathFor } from "@modules/game/checkout-path.module";
import {
  classifyCheckoutAnswer,
  dartValue,
  NOT_POSSIBLE,
} from "@lib/training/trivia/checkout-trivia-evaluation";

const targets = Array.from({ length: 130 }, (_, i) => 41 + i);

describe("dartValue", () => {
  it.each([
    ["20", 20],
    ["T19", 57],
    ["D8", 16],
    ["25", 25],
    ["BULL", 50],
  ])("%s scores %i", (label, value) => {
    expect(dartValue(label)).toBe(value);
  });
});

describe("classifyCheckoutAnswer", () => {
  it("rates every chart route as preferred and every bogey as no finish", () => {
    for (const target of targets) {
      const route = checkoutPathFor(target);
      expect(
        classifyCheckoutAnswer(target, route?.join(" ") ?? NOT_POSSIBLE),
      ).toBe(route ? "PREFERRED" : "NO_FINISH");
    }
  });

  it.each([
    ["another route", 74, ["T20", "D7"], "ALTERNATE"],
    ["one bull for 50", 50, ["BULL"], "ALTERNATE"],
    ["the chart's darts in another order", 60, ["D20", "20"], "INCORRECT"],
    ["a finish on a single", 41, ["D20", "1"], "INCORRECT"],
    ["a wrong total", 134, ["T20", "T20", "D8"], "INCORRECT"],
    [
      "the bullseye where the outer bull is needed",
      125,
      ["BULL", "T20", "D20"],
      "INCORRECT",
    ],
    ["any darts at a bogey", 159, ["T20", "T20", "D20"], "INCORRECT"],
  ])("rates %s", (_, target, darts, tier) => {
    expect(classifyCheckoutAnswer(target, darts.join(" "))).toBe(tier);
  });

  it("rates Not possible as wrong where a route exists", () => {
    expect(classifyCheckoutAnswer(161, NOT_POSSIBLE)).toBe("INCORRECT");
  });
});
