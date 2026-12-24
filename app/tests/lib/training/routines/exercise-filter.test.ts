import { describe, expect, it } from "vitest";
import {
  EXERCISE_FILTER_GROUPS,
  activeExerciseFilterCount,
  copyExerciseFilter,
  emptyExerciseFilter,
  exerciseFilterChips,
  filterCatalogGroups,
  withoutExerciseChip,
} from "@lib/training/routines/exercise-filter";
import type {
  AxisKey,
  CatalogGroup,
  DifficultyLevel,
  ExerciseFilter,
} from "@lib/types";

const tag = (axis: AxisKey, key: string) => ({
  axis,
  key,
  name: key,
  primary: false,
});

function group(
  name: string,
  levels: (DifficultyLevel | null)[],
  tags: CatalogGroup["tags"] = [],
): CatalogGroup {
  return {
    key: name,
    name,
    blurb: null,
    tags,
    entries: levels.map((level, index) => ({
      exerciseTemplateId: `${name}-${index}`,
      name: `${name} ${index}`,
      label: `${name} ${index}`,
      description: null,
      exerciseTypeKey: name,
      exerciseTypeName: name,
      exerciseTypeDescription: null,
      gameTypeKey: null,
      gameTypeName: null,
      gameTypeDescription: null,
      gameRulesetVersionKey: null,
      difficultyLevel: level,
      level,
    })),
  };
}

const GROUPS = [
  group(
    "Around",
    [2, 3, 4],
    [
      tag("SKILL", "ACCURACY"),
      tag("SESSION_ROLE", "WARM_UP"),
      tag("SESSION_ROLE", "CORE"),
    ],
  ),
  group("Bull Up", [1], [tag("SKILL", "BULL"), tag("SESSION_ROLE", "WARM_UP")]),
  group(
    "Checkout",
    [3],
    [tag("SKILL", "CHECKOUT"), tag("SESSION_ROLE", "FINISHER")],
  ),
  group("Untagged", [null]),
];

const filter = (overrides: Partial<ExerciseFilter> = {}): ExerciseFilter => ({
  ...emptyExerciseFilter(),
  ...overrides,
});
const names = (overrides: Partial<ExerciseFilter>) =>
  filterCatalogGroups(GROUPS, filter(overrides)).map((entry) => entry.name);

describe("filterCatalogGroups", () => {
  it("keeps every card in its order under the empty filter", () => {
    expect(filterCatalogGroups(GROUPS, emptyExerciseFilter())).toEqual(GROUPS);
  });

  it("matches any chosen value within a facet and every facet together", () => {
    expect(names({ roles: ["WARM_UP"] })).toEqual(["Around", "Bull Up"]);
    expect(names({ roles: ["WARM_UP", "FINISHER"] })).toEqual([
      "Around",
      "Bull Up",
      "Checkout",
    ]);
    expect(names({ roles: ["WARM_UP"], skills: ["BULL"] })).toEqual([
      "Bull Up",
    ]);
  });

  it("matches a tag on its own axis only", () => {
    const odd = [group("Odd", [1], [tag("MECHANIC", "WARM_UP")])];
    expect(filterCatalogGroups(odd, filter({ roles: ["WARM_UP"] }))).toEqual(
      [],
    );
  });

  it("keeps only the rows of a chosen difficulty, and drops a card left without rows", () => {
    const [around, ...others] = filterCatalogGroups(
      GROUPS,
      filter({ levels: [2, 4] }),
    );
    expect(around!.entries.map((entry) => entry.level)).toEqual([2, 4]);
    expect(others).toEqual([]);
    expect(GROUPS[0]!.entries).toHaveLength(3);
  });

  it("orders by a card's easiest or hardest shown row, unknown levels last", () => {
    expect(names({ order: "EASIEST" })).toEqual([
      "Bull Up",
      "Around",
      "Checkout",
      "Untagged",
    ]);
    expect(names({ order: "HARDEST" })).toEqual([
      "Around",
      "Checkout",
      "Bull Up",
      "Untagged",
    ]);
    expect(names({ order: "HARDEST", levels: [2, 3] })).toEqual([
      "Around",
      "Checkout",
    ]);
  });
});

describe("applied chips", () => {
  const applied = filter({
    roles: ["FINISHER"],
    levels: [3],
    skills: ["SWITCHING"],
    order: "EASIEST",
  });

  it("names one chip per value in sheet order and never counts the order", () => {
    expect(exerciseFilterChips(applied)).toEqual([
      { key: "role:FINISHER", label: "Finisher" },
      { key: "level:3", label: "Advanced" },
      { key: "skill:SWITCHING", label: "Switching" },
    ]);
    expect(activeExerciseFilterCount(applied)).toBe(3);
    expect(activeExerciseFilterCount(filter({ order: "HARDEST" }))).toBe(0);
  });

  it("removes only the value a chip names", () => {
    expect(withoutExerciseChip(applied, "role:FINISHER")).toEqual({
      ...applied,
      roles: [],
    });
    expect(withoutExerciseChip(applied, "level:3").levels).toEqual([]);
    expect(withoutExerciseChip(applied, "skill:SWITCHING").skills).toEqual([]);
    expect(applied.roles).toEqual(["FINISHER"]);
  });

  it("copies without aliasing the lists", () => {
    const copy = copyExerciseFilter(applied);
    copy.roles.push("WARM_UP");
    expect(applied.roles).toEqual(["FINISHER"]);
  });
});

describe("EXERCISE_FILTER_GROUPS", () => {
  it("lists the sheet's facets in order with their option names", () => {
    expect(
      EXERCISE_FILTER_GROUPS.map((entry) => [
        entry.label,
        entry.layout,
        entry.options.map((option) => option.name),
      ]),
    ).toEqual([
      ["Good for", "chips", ["Warm-up", "Finisher", "Benchmark"]],
      [
        "Difficulty",
        "chips",
        ["Beginner", "Intermediate", "Advanced", "Expert"],
      ],
      [
        "Skill",
        "chips",
        [
          "Scoring",
          "Switching",
          "Doubles",
          "Checkout",
          "Accuracy",
          "Bull",
          "Control",
        ],
      ],
      ["Order", "track", ["A–Z", "Easiest", "Hardest"]],
    ]);
  });
});
