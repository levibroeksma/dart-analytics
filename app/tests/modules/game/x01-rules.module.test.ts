import { describe, expect, it } from "vitest";
import { checkoutPathWithin } from "@modules/game/checkout-path.module";
import {
  canFinishVisit,
  canOpenWith,
  fewestFinishDarts,
  finishesLeg,
  opensLeg,
  resolveX01Attempt,
  x01OpeningDart,
  x01Route,
} from "@modules/game/x01-rules.module";

describe("opensLeg and finishesLeg", () => {
  it.each([
    ["DOUBLE", true, true],
    ["INNER_BULL", true, true],
    ["TREBLE", false, true],
    ["OUTER_BULL", false, false],
    ["SINGLE", false, false],
    ["MISS", false, false],
  ] as const)("%s: double %s, master %s", (zone, double, master) => {
    expect(opensLeg("DOUBLE_IN", zone)).toBe(double);
    expect(opensLeg("MASTER_IN", zone)).toBe(master);
    expect(finishesLeg("DOUBLE_OUT", zone)).toBe(double);
    expect(finishesLeg("MASTER_OUT", zone)).toBe(master);
  });

  it("lets every dart open and finish under the straight rules", () => {
    expect(opensLeg("STRAIGHT_IN", "MISS")).toBe(true);
    expect(finishesLeg("STRAIGHT_OUT", "SINGLE")).toBe(true);
  });
});

describe("resolveX01Attempt", () => {
  it.each([
    ["DOUBLE_OUT", true],
    ["MASTER_OUT", true],
    ["STRAIGHT_OUT", false],
  ] as const)("a rest of 1 under %s busts: %s", (rule, busted) => {
    expect(resolveX01Attempt(20, 19, false, rule).busted).toBe(busted);
  });

  it("busts a zero that was not finished legally, except straight out", () => {
    expect(resolveX01Attempt(20, 20, false, "DOUBLE_OUT").busted).toBe(true);
    expect(resolveX01Attempt(20, 20, false, "MASTER_OUT").busted).toBe(true);
    expect(resolveX01Attempt(20, 20, false, "STRAIGHT_OUT")).toEqual({
      remainingAfter: 0,
      checkedOut: true,
      busted: false,
    });
  });

  it("busts an overshoot under every rule", () => {
    expect(resolveX01Attempt(20, 21, true, "STRAIGHT_OUT").busted).toBe(true);
  });
});

describe("canOpenWith", () => {
  it.each([
    [0, "DOUBLE_IN", true],
    [1, "DOUBLE_IN", false],
    [2, "DOUBLE_IN", true],
    [170, "DOUBLE_IN", true],
    [171, "DOUBLE_IN", false],
    [3, "MASTER_IN", true],
    [179, "MASTER_IN", false],
    [180, "MASTER_IN", true],
    [180, "STRAIGHT_IN", true],
  ] as const)("%i under %s: %s", (total, rule, expected) => {
    expect(canOpenWith(total, rule)).toBe(expected);
  });
});

describe("canFinishVisit", () => {
  it.each([
    [180, "STRAIGHT_IN", "DOUBLE_OUT", 3, false],
    [180, "STRAIGHT_IN", "MASTER_OUT", 3, true],
    [180, "STRAIGHT_IN", "STRAIGHT_OUT", 3, true],
    [179, "STRAIGHT_IN", "MASTER_OUT", 3, false],
    [1, "STRAIGHT_IN", "STRAIGHT_OUT", 3, true],
    [1, "STRAIGHT_IN", "MASTER_OUT", 3, false],
    [40, "DOUBLE_IN", "DOUBLE_OUT", 1, true],
    [170, "DOUBLE_IN", "DOUBLE_OUT", 3, false],
    [160, "DOUBLE_IN", "DOUBLE_OUT", 3, true],
    [169, "STRAIGHT_IN", "DOUBLE_OUT", 3, false],
  ] as const)("%i, %s, %s in %i: %s", (rest, inRule, outRule, darts, ok) => {
    expect(canFinishVisit(rest, inRule, outRule, darts)).toBe(ok);
  });
});

describe("x01Route", () => {
  it("keeps the double-out chart for every score and dart count", () => {
    for (let rest = 0; rest <= 180; rest += 1) {
      for (const darts of [1, 2, 3]) {
        expect(x01Route(rest, darts, "DOUBLE_OUT")).toEqual(
          checkoutPathWithin(rest, darts),
        );
      }
    }
  });

  it.each([
    [180, "MASTER_OUT", 3, ["T20", "T20", "T20"]],
    [60, "MASTER_OUT", 1, ["T20"]],
    [50, "MASTER_OUT", 1, ["BULL"]],
    [20, "STRAIGHT_OUT", 1, ["20"]],
    [25, "STRAIGHT_OUT", 1, ["25"]],
    [1, "STRAIGHT_OUT", 3, ["1"]],
    [1, "MASTER_OUT", 3, null],
    [180, "MASTER_OUT", 2, null],
    [179, "STRAIGHT_OUT", 3, null],
  ] as const)("%i under %s in %i", (rest, rule, darts, route) => {
    expect(x01Route(rest, darts, rule)).toEqual(route);
  });

  it.each(["MASTER_OUT", "STRAIGHT_OUT"] as const)(
    "%s routes sum to the score",
    (rule) => {
      const value = (label: string) =>
        label === "BULL"
          ? 50
          : label.startsWith("T")
            ? 3 * Number(label.slice(1))
            : label.startsWith("D")
              ? 2 * Number(label.slice(1))
              : Number(label);
      for (let rest = 1; rest <= 180; rest += 1) {
        const route = x01Route(rest, 3, rule);
        if (route === null) continue;
        expect(route.reduce((sum, dart) => sum + value(dart), 0)).toBe(rest);
        if (rule === "MASTER_OUT") expect(route.at(-1)).toMatch(/^(T|D|BULL)/);
      }
    },
  );
});

describe("fewestFinishDarts", () => {
  it.each([
    [101, "STRAIGHT_IN", "DOUBLE_OUT", 2],
    [101, "DOUBLE_IN", "DOUBLE_OUT", 3],
    [40, "DOUBLE_IN", "DOUBLE_OUT", 1],
    [60, "MASTER_IN", "MASTER_OUT", 1],
    [171, "DOUBLE_IN", "DOUBLE_OUT", null],
  ] as const)(
    "%i under %s and %s takes %s",
    (score, inRule, outRule, darts) => {
      expect(fewestFinishDarts(score, inRule, outRule, 3)).toBe(darts);
    },
  );
});

describe("x01OpeningDart", () => {
  it("needs no opening dart under straight in", () => {
    expect(
      x01OpeningDart(501, { inRule: "STRAIGHT_IN", outRule: "DOUBLE_OUT" }),
    ).toBeNull();
  });

  it.each([
    ["DOUBLE_IN", "DOUBLE_OUT", [3]],
    ["DOUBLE_IN", "MASTER_OUT", [3]],
    ["DOUBLE_IN", "STRAIGHT_OUT", []],
    ["MASTER_IN", "DOUBLE_OUT", [3]],
    ["MASTER_IN", "MASTER_OUT", []],
    ["MASTER_IN", "STRAIGHT_OUT", []],
  ] as const)(
    "never busts under %s and %s, and has no dart only from %j",
    (inRule, outRule, unwinnable) => {
      const withoutDart: number[] = [];
      for (let start = 2; start <= 999; start += 1) {
        const dart = x01OpeningDart(start, { inRule, outRule });
        if (!dart) {
          withoutDart.push(start);
          continue;
        }
        const scored = dart.targetNumber * (dart.zoneKey === "TREBLE" ? 3 : 2);
        const legal = finishesLeg(outRule, dart.zoneKey);
        expect(resolveX01Attempt(start, scored, legal, outRule).busted).toBe(
          false,
        );
      }
      expect(withoutDart).toEqual(unwinnable);
    },
  );
});
