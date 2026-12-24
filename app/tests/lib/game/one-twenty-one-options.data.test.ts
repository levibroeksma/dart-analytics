import { describe, expect, it } from "vitest";
import {
  ONE_TWENTY_ONE_FORMATS,
  ONE_TWENTY_ONE_LADDER_SETTINGS,
} from "@lib/game/one-twenty-one-options.data";
import { OneTwentyOneV3Config } from "@lib/game/rulesets/types";

const [budgets, failRules] = ONE_TWENTY_ONE_LADDER_SETTINGS.map((setting) =>
  setting.options.map((option) => option.value),
);

describe("121 setup options", () => {
  it("offers 3, 6 and 9 darts and the 3 fail rules", () => {
    expect(budgets).toEqual(["3", "6", "9"]);
    expect(failRules).toEqual(["EASY", "HARD", "EXTREME"]);
  });

  it("offers only combinations 121_V3 accepts", () => {
    const durations = { TARGET: undefined, ROUNDS: 10, MINUTES: 10 };
    for (const { value } of ONE_TWENTY_ONE_FORMATS) {
      const duration = durations[value as keyof typeof durations];
      for (const budget of budgets) {
        for (const failRule of failRules) {
          const parsed = OneTwentyOneV3Config.safeParse({
            duration_type: value,
            ...(duration === undefined ? {} : { duration_value: duration }),
            dart_budget: Number(budget),
            fail_rule: failRule,
            safehouse: failRule !== "EASY",
          });
          expect(parsed.success).toBe(true);
        }
      }
    }
  });
});
