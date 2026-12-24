import { describe, expect, it } from "vitest";
import {
  DIFFICULTY_GROUP,
  bindOption,
  levelChips,
  quoted,
  skillGroup,
  tagChips,
  toggled,
} from "@lib/catalog/filter";

const SKILLS = [
  { key: "SCORING", name: "Scoring" },
  { key: "BULL", name: "Bull" },
];

describe("toggled", () => {
  it("adds a missing value and removes a present one", () => {
    expect(toggled([1, 2], 3)).toEqual([1, 2, 3]);
    expect(toggled([1, 2], 1)).toEqual([2]);
  });
});

describe("shared facets", () => {
  it("offers the four levels, each with its meter level", () => {
    expect(
      DIFFICULTY_GROUP.options.map((option) => [option.name, option.level]),
    ).toEqual([
      ["Beginner", 1],
      ["Intermediate", 2],
      ["Advanced", 3],
      ["Expert", 4],
    ]);
  });

  it("binds a skill as a quoted literal", () => {
    const group = skillGroup(SKILLS);
    expect(quoted("BULL")).toBe("'BULL'");
    expect(bindOption(group.selectExpr, group.options[1]!.value)).toBe(
      "toggleDraftSkill('BULL')",
    );
  });
});

describe("chips", () => {
  it("lists chosen values in facet order, whatever order they were picked in", () => {
    expect(levelChips([4, 1])).toEqual([
      { key: "level:1", label: "Beginner" },
      { key: "level:4", label: "Expert" },
    ]);
    expect(tagChips("skill", SKILLS, ["BULL", "SCORING"])).toEqual([
      { key: "skill:SCORING", label: "Scoring" },
      { key: "skill:BULL", label: "Bull" },
    ]);
  });
});
