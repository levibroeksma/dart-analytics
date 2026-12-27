import { describe, expect, it } from "vitest";
import {
  classifyCheckoutAnswer,
  NOT_POSSIBLE,
} from "@lib/training/trivia/checkout-trivia-evaluation";
import { buildQuestion } from "@lib/training/trivia/checkout-trivia-options";

const targets = Array.from({ length: 130 }, (_, i) => 41 + i);
const DRAWS = 10;

function tiersOf(target: number): string[] {
  return buildQuestion(target).options.map((option) =>
    classifyCheckoutAnswer(target, option),
  );
}

describe("buildQuestion", () => {
  it("offers four different answers with exactly one best answer, for every target", () => {
    for (const target of targets.flatMap((t) => Array<number>(DRAWS).fill(t))) {
      const { options } = buildQuestion(target);
      const best = options.filter((option) =>
        ["PREFERRED", "NO_FINISH"].includes(
          classifyCheckoutAnswer(target, option),
        ),
      );
      expect([target, new Set(options).size, best.length]).toEqual([
        target,
        4,
        1,
      ]);
    }
  });

  it("offers one other finish and two wrong routes where another finish exists", () => {
    expect(tiersOf(74).sort()).toEqual([
      "ALTERNATE",
      "INCORRECT",
      "INCORRECT",
      "PREFERRED",
    ]);
  });

  it("does not offer the chart's darts in another order", () => {
    expect(tiersOf(170)).not.toContain("ALTERNATE");
  });

  it("offers Not possible at every target from the lowest bogey up, and nowhere below", () => {
    for (const target of targets)
      expect(buildQuestion(target).options.includes(NOT_POSSIBLE)).toBe(
        target >= 159,
      );
  });
});
