import { describe, expect, it } from "vitest";
import { choices, factRows } from "@lib/game/setup-options";

describe("setup options", () => {
  it("turns a value map into toggle options in the order written", () => {
    expect(choices({ LISTED: "As listed", ANY: "Any order" })).toEqual([
      { value: "LISTED", label: "As listed" },
      { value: "ANY", label: "Any order" },
    ]);
  });

  it("keeps whole-number values as strings, ascending", () => {
    expect(choices({ 10: "10", 5: "5" })).toEqual([
      { value: "5", label: "5" },
      { value: "10", label: "10" },
    ]);
  });

  it("turns a fact map into label and value rows", () => {
    expect(factRows({ Phases: "2, the roles swap" })).toEqual([
      { label: "Phases", value: "2, the roles swap" },
    ]);
  });
});
