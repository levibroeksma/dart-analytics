import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  GAME_CARDS,
  GAME_GROUPS,
  THREE_TAG_CARDS,
  cardForRuleset,
  cardPlayers,
  groupedGames,
  playersLabel,
  primaryCards,
  sectionOf,
  sectionedGames,
  visibleGames,
} from "@lib/game/rulesets/games-visibility";

// Every card in GAME_CARDS is a ruleset that has a real setup route, so a key
// asserted here is a card that can actually render. Visibility is keyed on
// capture mode alone, not the exact declared pair (see `visibleGames`'s own
// doc comment for why). Every carded ruleset declares an ANALYTICS pair; all
// but `PRISONER_V1` also declare a RECREATIONAL one. Descriptions are meant to be short, so they stay
// on a single line in the ui

describe("visibleGames", () => {
  it("shows every carded game under recreational", () => {
    const keys = visibleGames("RECREATIONAL", null).map(
      (game) => game.rulesetVersionKey,
    );
    expect(keys).toEqual([
      "501_V3",
      "CRICKET_V1",
      "TACTICS_V1",
      "121_V1",
      "MICKEY_MOUSE_V1",
      "BULL_500_V1",
      "SCORE_TRAINING_V1",
      "SINGLES_V1",
      "DOUBLES_TRAINING_V1",
      "BOBS27_V1",
      "TUOD_V1",
      "AROUND_THE_CLOCK_V1",
      "AROUND_THE_CLOCK_V3",
      "NEIGHBOURS_V1",
      "SHANGHAI_V1",
      "BASEBALL_V1",
      "ACE_V1",
      "FIVES_V1",
      "GOTCHA_V1",
      "GOLD_HUNT_V1",
      "BLACKJACK_DARTS_V1",
      "POKER_DARTS_V1",
      "INDY_500_V1",
      "OVERS_V1",
      "HIGH_AND_LOW_V1",
      "KNOCKOUT_V1",
      "KILLER_V1",
      "FOLLOW_THE_LEADER_V1",
      "SHOOT_OUT_V1",
      "BINGO_DARTS_V1",
      "CASTLE_V1",
      "SCRAM_V1",
      "SHOVE_HAPENNY_V1",
      "WARFARE_V1",
      "MULLIGAN_V1",
      "ENGLISH_CRICKET_V1",
      "HARE_AND_HOUNDS_V1",
      "GOLF_DARTS_V1",
      "DOLF_V1",
      "FOOTBALL_DARTS_V1",
      "TENNIS_DARTS_V1",
      "ACES_V1",
      "BOWLS_DARTS_V1",
      "LAWN_DARTS_V1",
      "SNOOKER_DARTS_V1",
    ]);
  });

  it("shows every ANALYTICS-capable carded game under analytics", () => {
    const keys = visibleGames("ANALYTICS", null)
      .map((game) => game.rulesetVersionKey)
      .sort();
    expect(keys).toEqual(
      [
        "SCORE_TRAINING_V1",
        "501_V3",
        "BOBS27_V1",
        "SINGLES_V1",
        "DOUBLES_TRAINING_V1",
        "SHANGHAI_V1",
        "121_V1",
        "AROUND_THE_CLOCK_V1",
        "AROUND_THE_CLOCK_V3",
        "BASEBALL_V1",
        "KILLER_V1",
        "FOLLOW_THE_LEADER_V1",
        "PRISONER_V1",
        "CASTLE_V1",
        "ENGLISH_CRICKET_V1",
        "HARE_AND_HOUNDS_V1",
        "FOOTBALL_DARTS_V1",
        "WARFARE_V1",
        "GOLD_HUNT_V1",
        "GOLF_DARTS_V1",
        "BOWLING_DARTS_V1",
        "DOLF_V1",
        "CRICKET_V1",
        "TACTICS_V1",
        "MICKEY_MOUSE_V1",
        "FIVES_V1",
        "BULL_500_V1",
        "GOTCHA_V1",
        "OVERS_V1",
        "KNOCKOUT_V1",
        "HIGH_AND_LOW_V1",
        "SHOOT_OUT_V1",
        "SCRAM_V1",
        "STEEPLECHASE_V1",
        "MULLIGAN_V1",
        "BATTLESHIP_DARTS_V1",
        "NEIGHBOURS_V1",
        "BINGO_DARTS_V1",
        "SHOVE_HAPENNY_V1",
        "NOUGHTS_AND_CROSSES_V1",
        "TENNIS_DARTS_V1",
        "ACES_V1",
        "BOWLS_DARTS_V1",
        "LAWN_DARTS_V1",
        "SNOOKER_DARTS_V1",
        "BLACKJACK_DARTS_V1",
        "POKER_DARTS_V1",
        "INDY_500_V1",
        "ACE_V1",
        "TUOD_V1",
      ].sort(),
    );
  });

  it("hides every game under a capture mode no carded ruleset supports", () => {
    expect(visibleGames("UNKNOWN_CAPTURE_MODE", null)).toEqual([]);
  });

  it("never hides a game with an active session", () => {
    const keys = visibleGames("UNKNOWN_CAPTURE_MODE", "501_V3").map(
      (game) => game.rulesetVersionKey,
    );
    expect(keys).toEqual(["501_V3"]);
  });

  it("does not duplicate a capable game that is also active", () => {
    const keys = visibleGames("ANALYTICS", "501_V3").map(
      (game) => game.rulesetVersionKey,
    );
    expect(keys.filter((key) => key === "501_V3")).toHaveLength(1);
  });

  it("keeps the declared card order rather than the filter order", () => {
    const keys = visibleGames("RECREATIONAL", null).map(
      (game) => game.rulesetVersionKey,
    );
    expect(keys).toEqual(
      GAME_CARDS.map((game) => game.rulesetVersionKey).filter(
        (key) =>
          key !== "PRISONER_V1" &&
          key !== "NOUGHTS_AND_CROSSES_V1" &&
          key !== "BOWLING_DARTS_V1" &&
          key !== "STEEPLECHASE_V1" &&
          key !== "BATTLESHIP_DARTS_V1",
      ),
    );
    const analytics = visibleGames("ANALYTICS", null).map(
      (game) => game.rulesetVersionKey,
    );
    expect(analytics).toEqual(GAME_CARDS.map((game) => game.rulesetVersionKey));
  });

  it("gives every card a setup href and copy", () => {
    for (const game of GAME_CARDS) {
      expect(game.href).toMatch(/^\/games\/[^/?]+\/setup(\?[^?]+)?$/);
      expect(game.title.length).toBeGreaterThan(0);
      expect(game.caption.length).toBeGreaterThan(0);
      expect(game.caption).not.toMatch(/\n/);
    }
  });
});

describe("Prisoner card", () => {
  it("is a Claim the board card for the setup route", () => {
    expect(
      GAME_CARDS.find((game) => game.rulesetVersionKey === "PRISONER_V1"),
    ).toMatchObject({
      rulesetVersionKey: "PRISONER_V1",
      group: "CLAIM_THE_BOARD",
      href: "/games/prisoner/setup",
      title: "Prisoner",
      caption: "Hit your number. Lose darts to the prison.",
    });
  });

  it("is absent under Recreational, which has no ANALYTICS pair for it", () => {
    expect(
      visibleGames("RECREATIONAL", null).map((g) => g.rulesetVersionKey),
    ).not.toContain("PRISONER_V1");
  });

  it("is shown under Recreational only while it has an active session", () => {
    expect(
      visibleGames("RECREATIONAL", "PRISONER_V1").map(
        (g) => g.rulesetVersionKey,
      ),
    ).toContain("PRISONER_V1");
  });
});

/** Every carded game, grouped as the games list shows them. */
const DESIGN_ORDER = [
  [
    "MATCH",
    [
      "501_V3",
      "CRICKET_V1",
      "TACTICS_V1",
      "121_V1",
      "MICKEY_MOUSE_V1",
      "BULL_500_V1",
    ],
  ],
  [
    "PRACTICE",
    [
      "SCORE_TRAINING_V1",
      "SINGLES_V1",
      "DOUBLES_TRAINING_V1",
      "BOBS27_V1",
      "TUOD_V1",
    ],
  ],
  [
    "CLASSICS",
    [
      "AROUND_THE_CLOCK_V1",
      "AROUND_THE_CLOCK_V3",
      "NEIGHBOURS_V1",
      "SHANGHAI_V1",
      "BASEBALL_V1",
    ],
  ],
  [
    "SCORE RACES",
    [
      "ACE_V1",
      "FIVES_V1",
      "GOTCHA_V1",
      "GOLD_HUNT_V1",
      "BLACKJACK_DARTS_V1",
      "POKER_DARTS_V1",
      "INDY_500_V1",
    ],
  ],
  [
    "LAST ONE STANDING",
    [
      "OVERS_V1",
      "HIGH_AND_LOW_V1",
      "KNOCKOUT_V1",
      "KILLER_V1",
      "FOLLOW_THE_LEADER_V1",
      "STEEPLECHASE_V1",
    ],
  ],
  [
    "CLAIM THE BOARD",
    [
      "SHOOT_OUT_V1",
      "BINGO_DARTS_V1",
      "CASTLE_V1",
      "SCRAM_V1",
      "SHOVE_HAPENNY_V1",
      "NOUGHTS_AND_CROSSES_V1",
      "WARFARE_V1",
      "PRISONER_V1",
      "MULLIGAN_V1",
      "BATTLESHIP_DARTS_V1",
    ],
  ],
  [
    "SPORTS NIGHT",
    [
      "ENGLISH_CRICKET_V1",
      "HARE_AND_HOUNDS_V1",
      "GOLF_DARTS_V1",
      "DOLF_V1",
      "BOWLING_DARTS_V1",
      "FOOTBALL_DARTS_V1",
      "TENNIS_DARTS_V1",
      "ACES_V1",
      "BOWLS_DARTS_V1",
      "LAWN_DARTS_V1",
      "SNOOKER_DARTS_V1",
    ],
  ],
];

describe("groupedGames", () => {
  it("groups every card in design order", () => {
    expect(
      groupedGames().map((group) => [
        group.title,
        group.games.map((game) => game.rulesetVersionKey),
      ]),
    ).toEqual(DESIGN_ORDER);
  });

  it("drops a group with no cards", () => {
    const only501 = GAME_CARDS.filter(
      (game) => game.rulesetVersionKey === "501_V3",
    );
    expect(groupedGames(only501).map((group) => group.key)).toEqual(["MATCH"]);
  });

  it("puts every card in a known group", () => {
    const keys = GAME_GROUPS.map((group) => group.key);
    for (const card of GAME_CARDS) expect(keys).toContain(card.group);
  });
});

describe("cardForRuleset", () => {
  it("maps every 501 ruleset version to the single 501 card", () => {
    expect(cardForRuleset(GAME_CARDS, "501_V1")?.rulesetVersionKey).toBe(
      "501_V3",
    );
    expect(cardForRuleset(GAME_CARDS, "501_V2")?.rulesetVersionKey).toBe(
      "501_V3",
    );
    expect(cardForRuleset(GAME_CARDS, "501_V3")?.rulesetVersionKey).toBe(
      "501_V3",
    );
  });

  it("maps Bull 500 V2 to the Bull 500 card", () => {
    expect(cardForRuleset(GAME_CARDS, "BULL_500_V2")?.rulesetVersionKey).toBe(
      "BULL_500_V1",
    );
  });

  it("resolves a ruleset with no card of its own to its game type's primary card", () => {
    expect(
      cardForRuleset(GAME_CARDS, "AROUND_THE_CLOCK_V2")?.rulesetVersionKey,
    ).toBe("AROUND_THE_CLOCK_V1");
    expect(
      cardForRuleset(GAME_CARDS, "AROUND_THE_CLOCK_V5")?.rulesetVersionKey,
    ).toBe("AROUND_THE_CLOCK_V1");
    expect(cardForRuleset(GAME_CARDS, "SHANGHAI_V2")?.rulesetVersionKey).toBe(
      "SHANGHAI_V1",
    );
    expect(cardForRuleset(GAME_CARDS, "SHANGHAI_V3")?.rulesetVersionKey).toBe(
      "SHANGHAI_V1",
    );
    expect(cardForRuleset(GAME_CARDS, "121_V2")?.rulesetVersionKey).toBe(
      "121_V1",
    );
    expect(cardForRuleset(GAME_CARDS, "121_V3")?.rulesetVersionKey).toBe(
      "121_V1",
    );
    expect(cardForRuleset(GAME_CARDS, "SINGLES_V3")?.rulesetVersionKey).toBe(
      "SINGLES_V1",
    );
    expect(cardForRuleset(GAME_CARDS, "SINGLES_V4")?.rulesetVersionKey).toBe(
      "SINGLES_V1",
    );
  });

  it("keeps a ruleset's own card over the primary one", () => {
    expect(
      cardForRuleset(GAME_CARDS, "AROUND_THE_CLOCK_V3")?.rulesetVersionKey,
    ).toBe("AROUND_THE_CLOCK_V3");
  });

  it("returns undefined for null or an uncarded key", () => {
    expect(cardForRuleset(GAME_CARDS, null)).toBeUndefined();
    expect(cardForRuleset(GAME_CARDS, "NOPE")).toBeUndefined();
  });
});

describe("GAME_CARDS gameTypeKey parity", () => {
  it("equals the Game type header of a ruleset doc, for every card", () => {
    const dir = join(process.cwd(), "..", "docs", "game-rules", "rulesets");
    const docKeys = readdirSync(dir)
      .map((file) =>
        /^Game type: `([^`]+)`/m.exec(readFileSync(join(dir, file), "utf8")),
      )
      .flatMap((match) => (match ? [match[1]] : []));

    for (const card of GAME_CARDS) {
      expect(docKeys, card.rulesetVersionKey).toContain(card.gameTypeKey);
    }
  });
});

describe("the Nine Lives card", () => {
  const card = GAME_CARDS.find(
    (game) => game.rulesetVersionKey === "AROUND_THE_CLOCK_V3",
  );

  it("is in CLASSICS with the lives href and the V3 key", () => {
    expect(card).toMatchObject({
      gameTypeKey: "AROUND_THE_CLOCK",
      group: "CLASSICS",
      href: "/games/around-the-clock/setup?lives=3",
      title: "Nine Lives",
    });
  });

  it("shows under both canonical capture modes", () => {
    for (const mode of ["RECREATIONAL", "ANALYTICS"]) {
      expect(
        visibleGames(mode, null).map((game) => game.rulesetVersionKey),
      ).toContain("AROUND_THE_CLOCK_V3");
    }
  });

  it("leaves the Around the Clock card unchanged", () => {
    expect(
      GAME_CARDS.find(
        (game) => game.rulesetVersionKey === "AROUND_THE_CLOCK_V1",
      ),
    ).toMatchObject({
      href: "/games/around-the-clock/setup",
      title: "Around the Clock",
    });
  });
});

describe("the Follow the Leader card", () => {
  it("is in LAST_ONE_STANDING with its title, caption and setup href", () => {
    expect(
      GAME_CARDS.find(
        (game) => game.rulesetVersionKey === "FOLLOW_THE_LEADER_V1",
      ),
    ).toMatchObject({
      gameTypeKey: "FOLLOW_THE_LEADER",
      group: "LAST_ONE_STANDING",
      title: "Follow the Leader",
      caption: "Hit the bed they set, or lose a life.",
      href: "/games/follow-the-leader/setup",
    });
  });
});

describe("primaryCards", () => {
  it("keeps the first card of each game type, dropping a preset card", () => {
    const keys = primaryCards().map((card) => card.rulesetVersionKey);
    expect(keys).toContain("AROUND_THE_CLOCK_V1");
    expect(keys).not.toContain("AROUND_THE_CLOCK_V3");
  });

  it("has one card per game type", () => {
    const types = primaryCards().map((card) => card.gameTypeKey);
    expect(new Set(types).size).toBe(types.length);
  });
});

describe("cardForRuleset — Bob's 27 Easy", () => {
  it("keeps a BOBS27_V2 session on the Bob's 27 card", () => {
    const card = cardForRuleset(GAME_CARDS, "BOBS27_V2");
    expect(card?.gameTypeKey).toBe("BOBS27");
    expect(card?.rulesetVersionKey).toBe("BOBS27_V1");
  });
});

describe("cardForRuleset — Cricket 1v1", () => {
  it("keeps a CRICKET_V2 session on the Cricket card", () => {
    const card = cardForRuleset(GAME_CARDS, "CRICKET_V2");
    expect(card?.gameTypeKey).toBe("CRICKET");
    expect(card?.rulesetVersionKey).toBe("CRICKET_V1");
  });
});

describe("cardForRuleset — Tactics 1v1", () => {
  it("keeps a TACTICS_V2 session on the Tactics card", () => {
    const card = cardForRuleset(GAME_CARDS, "TACTICS_V2");
    expect(card?.gameTypeKey).toBe("TACTICS");
    expect(card?.rulesetVersionKey).toBe("TACTICS_V1");
  });
});

/** Each card's seat range as the session seat limits allow it: [label, DartBot]. */
const PLAYERS: Record<string, [string, boolean]> = {
  "501_V3": ["1–4 players", true],
  CRICKET_V1: ["1–2 players", true],
  TACTICS_V1: ["1–2 players", false],
  "121_V1": ["1–2 players", true],
  MICKEY_MOUSE_V1: ["Solo only", false],
  BULL_500_V1: ["Solo only", false],
  SCORE_TRAINING_V1: ["1–2 players", true],
  SINGLES_V1: ["1–2 players", true],
  DOUBLES_TRAINING_V1: ["1–2 players", true],
  BOBS27_V1: ["1–2 players", true],
  TUOD_V1: ["1–2 players", true],
  AROUND_THE_CLOCK_V1: ["1–2 players", true],
  AROUND_THE_CLOCK_V3: ["1–2 players", false],
  SHANGHAI_V1: ["1–2 players", true],
  BASEBALL_V1: ["1–2 players", false],
  ACE_V1: ["2–4 players", false],
  FIVES_V1: ["2–4 players", false],
  GOTCHA_V1: ["2–4 players", false],
  GOLD_HUNT_V1: ["2 players", false],
  BLACKJACK_DARTS_V1: ["2–4 players", false],
  POKER_DARTS_V1: ["2–4 players", false],
  INDY_500_V1: ["2–4 players", false],
  OVERS_V1: ["2–4 players", false],
  HIGH_AND_LOW_V1: ["2–4 players", false],
  KNOCKOUT_V1: ["3–4 players", false],
  KILLER_V1: ["2 players", false],
  FOLLOW_THE_LEADER_V1: ["2 players", false],
  STEEPLECHASE_V1: ["2–4 players", false],
  SHOOT_OUT_V1: ["2–4 players", false],
  BINGO_DARTS_V1: ["2–4 players", false],
  CASTLE_V1: ["2–4 players", false],
  SCRAM_V1: ["2 players", false],
  SHOVE_HAPENNY_V1: ["2 players", false],
  NOUGHTS_AND_CROSSES_V1: ["2 players", false],
  WARFARE_V1: ["2 players", false],
  PRISONER_V1: ["2 players", false],
  MULLIGAN_V1: ["2–4 players", false],
  ENGLISH_CRICKET_V1: ["2 players", false],
  HARE_AND_HOUNDS_V1: ["2 players", false],
  GOLF_DARTS_V1: ["2 players", false],
  DOLF_V1: ["2 players", false],
  BOWLING_DARTS_V1: ["2 players", false],
  FOOTBALL_DARTS_V1: ["2 players", false],
  TENNIS_DARTS_V1: ["2 players", false],
  ACES_V1: ["2 players", false],
  BOWLS_DARTS_V1: ["2 players", false],
  LAWN_DARTS_V1: ["2 players", false],
  SNOOKER_DARTS_V1: ["2 players", false],
  BATTLESHIP_DARTS_V1: ["2 players", false],
  NEIGHBOURS_V1: ["1–4 players", false],
};

describe("cardPlayers", () => {
  it("gives every card the seat range its setup can create", () => {
    const actual = Object.fromEntries(
      GAME_CARDS.map((card) => {
        const range = cardPlayers(card);
        return [card.rulesetVersionKey, [playersLabel(range), range.dartbot]];
      }),
    );
    expect(actual).toEqual(PLAYERS);
  });

  it("widens a card to an unclaimed version of its game type (Cricket's guest version)", () => {
    const cricket = GAME_CARDS.find(
      (card) => card.rulesetVersionKey === "CRICKET_V1",
    )!;
    expect(cardPlayers(cricket)).toEqual({ min: 1, max: 2, dartbot: true });
    expect(cardPlayers(cricket, [cricket])).toEqual({
      min: 1,
      max: 2,
      dartbot: true,
    });
  });

  it("keeps a preset card to its own version (Nine Lives has no DartBot)", () => {
    const nineLives = GAME_CARDS.find(
      (card) => card.rulesetVersionKey === "AROUND_THE_CLOCK_V3",
    )!;
    expect(cardPlayers(nineLives).dartbot).toBe(false);
  });
});

describe("playersLabel", () => {
  it("names one seat, a fixed count and a range", () => {
    expect(playersLabel({ min: 1, max: 1, dartbot: false })).toBe("Solo only");
    expect(playersLabel({ min: 2, max: 2, dartbot: false })).toBe("2 players");
    expect(playersLabel({ min: 1, max: 4, dartbot: true })).toBe("1–4 players");
  });
});

describe("sections", () => {
  it("files every card under the section its seat floor puts it in", () => {
    for (const card of GAME_CARDS) {
      const group = GAME_GROUPS.find((g) => g.key === card.group)!;
      expect([card.rulesetVersionKey, group.section]).toEqual([
        card.rulesetVersionKey,
        sectionOf(cardPlayers(card)),
      ]);
    }
  });

  it("lists solo-or-versus before 2+ players, each with its groups", () => {
    expect(
      sectionedGames().map((section) => [
        section.title,
        section.groups.map((group) => group.title),
      ]),
    ).toEqual([
      ["Solo or versus", ["MATCH", "PRACTICE", "CLASSICS"]],
      [
        "2+ players",
        ["SCORE RACES", "LAST ONE STANDING", "CLAIM THE BOARD", "SPORTS NIGHT"],
      ],
    ]);
  });

  it("drops a section with no cards", () => {
    const onlyKiller = GAME_CARDS.filter(
      (card) => card.rulesetVersionKey === "KILLER_V1",
    );
    expect(sectionedGames(onlyKiller).map((section) => section.key)).toEqual([
      "GROUP",
    ]);
  });
});

describe("cardForRuleset — Doubles Training Hard and Challenge", () => {
  it("keeps a DOUBLES_TRAINING_V3 session on the Doubles Training card", () => {
    expect(cardForRuleset(GAME_CARDS, "DOUBLES_TRAINING_V3")?.gameTypeKey).toBe(
      "DOUBLES_TRAINING",
    );
  });

  it("keeps a DOUBLES_TRAINING_V2 session on the Doubles Training card", () => {
    const card = cardForRuleset(GAME_CARDS, "DOUBLES_TRAINING_V2");
    expect(card?.gameTypeKey).toBe("DOUBLES_TRAINING");
    expect(card?.rulesetVersionKey).toBe("DOUBLES_TRAINING_V1");
  });
});

describe("GAME_CARDS captions", () => {
  it("shares a caption only between 121 and Ten Up One Down, both checkout ladders", () => {
    const gamesByCaption = new Map<string, Set<string>>();
    for (const { caption, gameTypeKey } of GAME_CARDS) {
      const games = gamesByCaption.get(caption) ?? new Set<string>();
      gamesByCaption.set(caption, games.add(gameTypeKey));
    }
    const shared = [...gamesByCaption.values()].filter((g) => g.size > 1);
    expect(shared.map((games) => [...games])).toEqual([
      ["ONE_TWENTY_ONE", "TUOD"],
    ]);
  });

  it.each([
    [
      "BINGO_DARTS",
      "Close the five numbers on your dealt card before anyone else.",
    ],
    [
      "POKER_DARTS",
      "Three darts make your poker hand; the best hand takes the round.",
    ],
  ])("%s describes its own game", (gameTypeKey, caption) => {
    const card = GAME_CARDS.find((each) => each.gameTypeKey === gameTypeKey);
    expect(card?.caption).toBe(caption);
  });
});

describe("THREE_TAG_CARDS", () => {
  const seed = readFileSync(
    join(__dirname, "../../../../../database/seeds/0042_catalog_tags.sql"),
    "utf8",
  );
  const rows = (pattern: RegExp) => [...seed.matchAll(pattern)];
  const shown = (tagId: number, primary: string) =>
    (tagId <= 7 && primary === "TRUE") || (tagId >= 33 && tagId <= 40);
  const countBy = (pattern: RegExp) => {
    const counts = new Map<string, number>();
    for (const [, key, tagId, primary] of rows(pattern))
      if (shown(Number(tagId), primary))
        counts.set(key, (counts.get(key) ?? 0) + 1);
    return counts;
  };

  it("lists the cards without DartBot whose seed shows three tags or more", () => {
    const byGame = countBy(
      /game_types WHERE implementation_key = '(\w+)'\), \(SELECT id FROM tag_contexts WHERE implementation_key = 'STANDALONE'\), (\d+), (TRUE|FALSE)/g,
    );
    const byRuleset = countBy(
      /ruleset_versions WHERE implementation_key = '(\w+)'\), (\d+), (TRUE|FALSE)/g,
    );
    const expected = GAME_CARDS.filter(
      (card) =>
        !cardPlayers(card).dartbot &&
        (byRuleset.get(card.rulesetVersionKey) ??
          byGame.get(card.gameTypeKey) ??
          0) >= 3,
    ).map((card) => card.rulesetVersionKey);
    expect(expected.length).toBeGreaterThan(0);
    expect([...THREE_TAG_CARDS].sort()).toEqual(expected.sort());
  });
});
