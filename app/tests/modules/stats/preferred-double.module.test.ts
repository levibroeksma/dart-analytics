import { describe, expect, it } from "vitest";
import { preferredDoubles } from "@modules/stats/preferred-double.module";
import type { CheckoutAttempt } from "@modules/types";

/** An attempt from `[opening score, dart scores]` visits. */
function attempt(
  visits: [number, number[]][],
  bullFinish = true,
): CheckoutAttempt {
  return {
    bullFinish,
    visits: visits.map(([startingRemaining, scores]) => ({
      startingRemaining,
      darts: scores.map((score) => ({ score })),
    })),
  };
}

function finishes(...attempts: CheckoutAttempt[]): number[] {
  return preferredDoubles(attempts).doubles.map((double) => double.finish);
}

describe("preferredDoubles", () => {
  it("takes the first double the player left and threw from", () => {
    expect(finishes(attempt([[60, [20, 20, 10]]]))).toEqual([40]);
  });

  it("leaves out an attempt that starts on a double", () => {
    expect(finishes(attempt([[40, [20, 10, 10]]]))).toEqual([]);
  });

  it("leaves out a double nothing was thrown from", () => {
    expect(finishes(attempt([[61, [0, 1, 20]]]))).toEqual([]);
  });

  it("counts that double on the attempt's next visit", () => {
    expect(
      finishes(
        attempt([
          [121, [60, 20, 1]],
          [40, [20]],
        ]),
      ),
    ).toEqual([40]);
  });

  it("starts the next visit from its own score after a bust", () => {
    expect(
      finishes(
        attempt([
          [61, [60]],
          [61, [25, 4]],
        ]),
      ),
    ).toEqual([36]);
  });

  it("reads 50 as the bull only when the bull may finish", () => {
    expect(finishes(attempt([[70, [20, 10, 20]]]))).toEqual([50]);
    expect(finishes(attempt([[70, [20, 10, 20]]], false))).toEqual([40]);
  });

  it("counts attempts, most first and then the lower finish", () => {
    const d16 = attempt([[52, [20, 0]]]);
    const d20 = attempt([[60, [20, 0]]]);
    const d10 = attempt([[40 + 20 + 1, [41, 0]]]);
    expect(preferredDoubles([d20, d16, d10, d16])).toEqual({
      attempts: 4,
      doubles: [
        { finish: 32, attempts: 2 },
        { finish: 20, attempts: 1 },
        { finish: 40, attempts: 1 },
      ],
    });
  });
});
