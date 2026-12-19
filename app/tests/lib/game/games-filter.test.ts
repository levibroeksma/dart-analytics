import { describe, expect, it } from "vitest";
import {
  FILTER_SHEET_GROUPS,
  activeFilterCount,
  bindOption,
  copyFilter,
  emptyFilter,
  filterChips,
  matchesFilter,
  orderRanks,
  toggled,
  withoutChip,
} from "@lib/game/games-filter";
import type { GameCardFacts, GamesFilter } from "@lib/types";

const facts = (overrides: Partial<GameCardFacts> = {}): GameCardFacts => ({
  title: "501",
  range: { min: 1, max: 4, dartbot: true },
  level: 3,
  skills: ["SCORING", "DOUBLES"],
  ...overrides,
});

const filter = (overrides: Partial<GamesFilter> = {}): GamesFilter => ({
  ...emptyFilter(),
  ...overrides,
});

describe("matchesFilter", () => {
  it("keeps every card under the empty filter, tags loaded or not", () => {
    expect(matchesFilter(facts(), emptyFilter())).toBe(true);
    expect(
      matchesFilter(facts({ level: null, skills: [] }), emptyFilter()),
    ).toBe(true);
  });

  it("keeps a card only when it seats exactly the chosen number of players", () => {
    const killer = facts({ range: { min: 2, max: 2, dartbot: false } });
    expect(matchesFilter(killer, filter({ players: 1 }))).toBe(false);
    expect(matchesFilter(killer, filter({ players: 2 }))).toBe(true);
    expect(matchesFilter(killer, filter({ players: 3 }))).toBe(false);
  });

  it("needs every chosen opponent: a guest needs a second seat, DartBot a bot seat", () => {
    const solo = facts({ range: { min: 1, max: 1, dartbot: false } });
    const tactics = facts({ range: { min: 1, max: 2, dartbot: false } });
    expect(matchesFilter(solo, filter({ opponents: ["GUEST"] }))).toBe(false);
    expect(matchesFilter(tactics, filter({ opponents: ["GUEST"] }))).toBe(true);
    expect(matchesFilter(tactics, filter({ opponents: ["DARTBOT"] }))).toBe(
      false,
    );
    expect(
      matchesFilter(facts(), filter({ opponents: ["GUEST", "DARTBOT"] })),
    ).toBe(true);
  });

  it("keeps a card on any chosen difficulty, and drops one whose level is unknown", () => {
    expect(matchesFilter(facts(), filter({ levels: [1, 3] }))).toBe(true);
    expect(matchesFilter(facts(), filter({ levels: [1] }))).toBe(false);
    expect(matchesFilter(facts({ level: null }), filter({ levels: [3] }))).toBe(
      false,
    );
  });

  it("keeps a card with any chosen skill", () => {
    expect(
      matchesFilter(facts(), filter({ skills: ["BULL", "DOUBLES"] })),
    ).toBe(true);
    expect(matchesFilter(facts(), filter({ skills: ["BULL"] }))).toBe(false);
  });
});

describe("activeFilterCount", () => {
  it("counts each set value and never the order", () => {
    expect(activeFilterCount(filter({ order: "A_Z" }))).toBe(0);
    expect(
      activeFilterCount(
        filter({
          players: 2,
          opponents: ["DARTBOT"],
          levels: [1, 2],
          skills: ["BULL"],
        }),
      ),
    ).toBe(5);
  });
});

describe("filterChips and withoutChip", () => {
  const applied = filter({
    players: 2,
    opponents: ["DARTBOT"],
    levels: [4],
    skills: ["DOUBLES"],
  });

  it("names one chip per set value in sheet order", () => {
    expect(filterChips(applied)).toEqual([
      { key: "players", label: "2 players" },
      { key: "opponent:DARTBOT", label: "DartBot" },
      { key: "level:4", label: "Expert" },
      { key: "skill:DOUBLES", label: "Doubles" },
    ]);
    expect(filterChips(filter({ players: 1 }))).toEqual([
      { key: "players", label: "1 player" },
    ]);
  });

  it("removes only the value a chip names", () => {
    expect(withoutChip(applied, "players").players).toBeNull();
    expect(withoutChip(applied, "opponent:DARTBOT").opponents).toEqual([]);
    expect(withoutChip(applied, "level:4").levels).toEqual([]);
    expect(withoutChip(applied, "skill:DOUBLES")).toEqual({
      ...applied,
      skills: [],
    });
    expect(applied.skills).toEqual(["DOUBLES"]);
  });
});

describe("copyFilter and toggled", () => {
  it("copies without aliasing the lists", () => {
    const original = filter({ skills: ["BULL"] });
    const copy = copyFilter(original);
    copy.skills.push("DOUBLES");
    expect(original.skills).toEqual(["BULL"]);
  });

  it("adds a missing value and removes a present one", () => {
    expect(toggled([1, 2], 3)).toEqual([1, 2, 3]);
    expect(toggled([1, 2], 1)).toEqual([2]);
  });
});

describe("orderRanks", () => {
  const cards = [
    facts({ title: "Cricket", level: 3 }),
    facts({ title: "Around the Clock", level: 1 }),
    facts({ title: "Bull 500", level: null }),
    facts({ title: "Ace", level: 1 }),
  ];
  const ranks = (order: GamesFilter["order"]) =>
    [
      ...orderRanks(
        cards,
        order,
        (c) => c,
        (c) => c.title,
      ).entries(),
    ]
      .sort((a, b) => a[1] - b[1])
      .map(([title]) => title);

  it("keeps the input order when suggested", () => {
    expect(ranks("SUGGESTED")).toEqual([
      "Cricket",
      "Around the Clock",
      "Bull 500",
      "Ace",
    ]);
  });

  it("sorts by title for A–Z", () => {
    expect(ranks("A_Z")).toEqual([
      "Ace",
      "Around the Clock",
      "Bull 500",
      "Cricket",
    ]);
  });

  it("sorts easiest first, then by title, untagged last", () => {
    expect(ranks("EASIEST")).toEqual([
      "Ace",
      "Around the Clock",
      "Cricket",
      "Bull 500",
    ]);
  });
});

describe("FILTER_SHEET_GROUPS and bindOption", () => {
  it("lists the sheet's facets in order with their option names", () => {
    expect(
      FILTER_SHEET_GROUPS.map((group) => [
        group.label,
        group.layout,
        group.options.map((option) => option.name),
      ]),
    ).toEqual([
      ["Players", "track", ["Any", "1", "2", "3", "4"]],
      ["Opponent", "chips", ["Guest", "DartBot"]],
      [
        "Difficulty",
        "chips",
        ["Beginner", "Intermediate", "Advanced", "Expert"],
      ],
      [
        "Skill",
        "chips",
        ["Scoring", "Doubles", "Checkout", "Accuracy", "Bull", "Control"],
      ],
      ["Order", "track", ["Suggested", "A–Z", "Easiest"]],
    ]);
  });

  it("names each player count for screen readers, and Any by its text", () => {
    expect(
      FILTER_SHEET_GROUPS[0]!.options.map((option) => option.ariaLabel),
    ).toEqual([undefined, "1 player", "2 players", "3 players", "4 players"]);
  });

  it("binds each option's literal into its facet's expressions", () => {
    const [players, opponent] = FILTER_SHEET_GROUPS;
    expect(bindOption(players!.selectExpr, players!.options[0]!.value)).toBe(
      "setDraftPlayers(null)",
    );
    expect(
      bindOption(opponent!.selectedExpr, opponent!.options[1]!.value),
    ).toBe("draft.opponents.includes('DARTBOT')");
  });
});
