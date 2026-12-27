import { describe, expect, it } from "vitest";
import {
  RULESET_CAPABILITIES,
  capableRulesets,
  supportsMode,
  supportsCaptureMode,
  RULESET_DARTBOT,
  supportsDartbot,
  DEFAULT_BOT_LEVEL,
  STATS_TAGS,
  GAME_TYPE_BY_RULESET,
} from "@lib/game/rulesets/capabilities";

/** Every ruleset version with declared capture pairs, sorted. */
const EVERY_RULESET = [
  "121_V1",
  "121_V2",
  "121_V3",
  "501_V1",
  "501_V2",
  "501_V3",
  "ACES_V1",
  "ACE_V1",
  "ACE_V2",
  "AROUND_THE_CLOCK_V1",
  "AROUND_THE_CLOCK_V2",
  "AROUND_THE_CLOCK_V3",
  "AROUND_THE_CLOCK_V5",
  "BASEBALL_V1",
  "BASEBALL_V2",
  "BATTLESHIP_DARTS_V1",
  "BATTLESHIP_DARTS_V2",
  "BINGO_DARTS_V1",
  "BINGO_DARTS_V2",
  "BLACKJACK_DARTS_V1",
  "BLACKJACK_DARTS_V2",
  "BOBS27_V1",
  "BOBS27_V2",
  "BOBS27_V3",
  "BOWLING_DARTS_V1",
  "BOWLS_DARTS_V1",
  "BOWLS_DARTS_V2",
  "BULL_500_V1",
  "BULL_500_V2",
  "BULL_500_V3",
  "CASTLE_V1",
  "CASTLE_V2",
  "CRICKET_V1",
  "CRICKET_V2",
  "CRICKET_V3",
  "DOLF_V1",
  "DOLF_V2",
  "DOUBLES_TRAINING_V1",
  "DOUBLES_TRAINING_V2",
  "DOUBLES_TRAINING_V3",
  "ENGLISH_CRICKET_V1",
  "ENGLISH_CRICKET_V2",
  "FIVES_V1",
  "FIVES_V2",
  "FOLLOW_THE_LEADER_V1",
  "FOLLOW_THE_LEADER_V2",
  "FOOTBALL_DARTS_V1",
  "FOOTBALL_DARTS_V2",
  "GOLD_HUNT_V1",
  "GOLD_HUNT_V2",
  "GOLF_DARTS_V1",
  "GOLF_DARTS_V2",
  "GOTCHA_V1",
  "GOTCHA_V2",
  "HARE_AND_HOUNDS_V1",
  "HARE_AND_HOUNDS_V2",
  "HIGH_AND_LOW_V1",
  "HIGH_AND_LOW_V2",
  "INDY_500_V1",
  "INDY_500_V2",
  "KILLER_V1",
  "KNOCKOUT_V1",
  "KNOCKOUT_V2",
  "LAWN_DARTS_V1",
  "LAWN_DARTS_V2",
  "MICKEY_MOUSE_V1",
  "MULLIGAN_V1",
  "MULLIGAN_V2",
  "NEIGHBOURS_V1",
  "NEIGHBOURS_V2",
  "NOUGHTS_AND_CROSSES_V1",
  "NOUGHTS_AND_CROSSES_V2",
  "OVERS_V1",
  "OVERS_V2",
  "POKER_DARTS_V1",
  "PRISONER_V1",
  "PRISONER_V2",
  "SCORE_TRAINING_V1",
  "SCORE_TRAINING_V2",
  "SCRAM_V1",
  "SCRAM_V2",
  "SHANGHAI_V1",
  "SHANGHAI_V2",
  "SHANGHAI_V3",
  "SHANGHAI_V4",
  "SHOOT_OUT_V1",
  "SHOOT_OUT_V2",
  "SHOVE_HAPENNY_V1",
  "SHOVE_HAPENNY_V2",
  "SINGLES_V1",
  "SINGLES_V2",
  "SINGLES_V3",
  "SINGLES_V4",
  "SINGLES_V5",
  "SNOOKER_DARTS_V1",
  "SNOOKER_DARTS_V2",
  "STEEPLECHASE_V1",
  "STEEPLECHASE_V2",
  "TACTICS_V1",
  "TACTICS_V2",
  "TACTICS_V3",
  "TENNIS_DARTS_V1",
  "TENNIS_DARTS_V2",
  "TUOD_V1",
  "WARFARE_V1",
  "WARFARE_V2",
];

/** Every ruleset version playable on the visual board, sorted. */
const VISUAL_RULESETS = [
  "121_V1",
  "121_V2",
  "121_V3",
  "501_V1",
  "501_V2",
  "501_V3",
  "ACES_V1",
  "ACE_V1",
  "ACE_V2",
  "AROUND_THE_CLOCK_V1",
  "AROUND_THE_CLOCK_V2",
  "AROUND_THE_CLOCK_V3",
  "AROUND_THE_CLOCK_V5",
  "BASEBALL_V1",
  "BASEBALL_V2",
  "BATTLESHIP_DARTS_V1",
  "BATTLESHIP_DARTS_V2",
  "BINGO_DARTS_V1",
  "BINGO_DARTS_V2",
  "BLACKJACK_DARTS_V1",
  "BLACKJACK_DARTS_V2",
  "BOBS27_V1",
  "BOBS27_V2",
  "BOBS27_V3",
  "BOWLING_DARTS_V1",
  "BOWLS_DARTS_V1",
  "BOWLS_DARTS_V2",
  "BULL_500_V1",
  "BULL_500_V2",
  "BULL_500_V3",
  "CASTLE_V1",
  "CASTLE_V2",
  "CRICKET_V1",
  "CRICKET_V2",
  "CRICKET_V3",
  "DOLF_V1",
  "DOLF_V2",
  "DOUBLES_TRAINING_V1",
  "DOUBLES_TRAINING_V2",
  "DOUBLES_TRAINING_V3",
  "ENGLISH_CRICKET_V1",
  "ENGLISH_CRICKET_V2",
  "FIVES_V1",
  "FIVES_V2",
  "FOLLOW_THE_LEADER_V1",
  "FOLLOW_THE_LEADER_V2",
  "FOOTBALL_DARTS_V1",
  "FOOTBALL_DARTS_V2",
  "GOLD_HUNT_V1",
  "GOLD_HUNT_V2",
  "GOLF_DARTS_V1",
  "GOLF_DARTS_V2",
  "GOTCHA_V1",
  "GOTCHA_V2",
  "HARE_AND_HOUNDS_V1",
  "HARE_AND_HOUNDS_V2",
  "HIGH_AND_LOW_V1",
  "HIGH_AND_LOW_V2",
  "INDY_500_V1",
  "INDY_500_V2",
  "KILLER_V1",
  "KNOCKOUT_V1",
  "KNOCKOUT_V2",
  "LAWN_DARTS_V1",
  "LAWN_DARTS_V2",
  "MICKEY_MOUSE_V1",
  "MULLIGAN_V1",
  "MULLIGAN_V2",
  "NEIGHBOURS_V1",
  "NEIGHBOURS_V2",
  "NOUGHTS_AND_CROSSES_V1",
  "NOUGHTS_AND_CROSSES_V2",
  "OVERS_V1",
  "OVERS_V2",
  "POKER_DARTS_V1",
  "PRISONER_V1",
  "PRISONER_V2",
  "SCORE_TRAINING_V1",
  "SCORE_TRAINING_V2",
  "SCRAM_V1",
  "SCRAM_V2",
  "SHANGHAI_V1",
  "SHANGHAI_V2",
  "SHANGHAI_V3",
  "SHANGHAI_V4",
  "SHOOT_OUT_V1",
  "SHOOT_OUT_V2",
  "SHOVE_HAPENNY_V1",
  "SHOVE_HAPENNY_V2",
  "SINGLES_V1",
  "SINGLES_V2",
  "SINGLES_V3",
  "SINGLES_V4",
  "SINGLES_V5",
  "SNOOKER_DARTS_V1",
  "SNOOKER_DARTS_V2",
  "STEEPLECHASE_V1",
  "STEEPLECHASE_V2",
  "TACTICS_V1",
  "TACTICS_V2",
  "TACTICS_V3",
  "TENNIS_DARTS_V1",
  "TENNIS_DARTS_V2",
  "TUOD_V1",
  "WARFARE_V1",
  "WARFARE_V2",
];

describe("RULESET_CAPABILITIES", () => {
  it("declares a pair for every ruleset version", () => {
    expect(Object.keys(RULESET_CAPABILITIES).sort()).toEqual(EVERY_RULESET);
  });

  it("gives every ruleset at least one supported pair", () => {
    for (const pairs of Object.values(RULESET_CAPABILITIES)) {
      expect(pairs.length).toBeGreaterThan(0);
    }
  });
});

describe("supportsMode", () => {
  it("accepts visual board for 501", () => {
    expect(supportsMode("501_V1", "ANALYTICS", "VISUAL_BOARD")).toBe(true);
  });

  it.each(["SCORE_TRAINING_V1", "SCORE_TRAINING_V2"] as const)(
    "accepts visual board and quick score for %s",
    (key) => {
      expect(supportsMode(key, "ANALYTICS", "VISUAL_BOARD")).toBe(true);
      expect(supportsMode(key, "RECREATIONAL", "QUICK_SCORE")).toBe(true);
    },
  );

  it("accepts visual board for Bob's 27", () => {
    expect(supportsMode("BOBS27_V1", "ANALYTICS", "VISUAL_BOARD")).toBe(true);
  });

  it("keeps Bob's 27's original DETAILED_DARTS pair supported", () => {
    expect(supportsMode("BOBS27_V1", "RECREATIONAL", "DETAILED_DARTS")).toBe(
      true,
    );
  });

  it("accepts visual board for TUOD now that it has a board engine path", () => {
    expect(supportsMode("TUOD_V1", "ANALYTICS", "VISUAL_BOARD")).toBe(true);
  });

  it("keeps every ruleset's original pair supported", () => {
    expect(supportsMode("501_V1", "RECREATIONAL", "QUICK_SCORE")).toBe(true);
    expect(supportsMode("TUOD_V1", "RECREATIONAL", "QUICK_SCORE")).toBe(true);
  });

  it("rejects an unknown pair", () => {
    expect(supportsMode("501_V1", "ANALYTICS", "DETAILED_DARTS")).toBe(false);
  });

  it.each([
    "SINGLES_V1",
    "SINGLES_V2",
    "BOBS27_V1",
    "DOUBLES_TRAINING_V1",
    "DOUBLES_TRAINING_V2",
    "SHANGHAI_V1",
    "SHANGHAI_V2",
    "SHANGHAI_V3",
    "SHANGHAI_V4",
    "AROUND_THE_CLOCK_V1",
    "AROUND_THE_CLOCK_V2",
    "CRICKET_V1",
    "CRICKET_V2",
    "CRICKET_V3",
    "TACTICS_V1",
    "TACTICS_V2",
    "TACTICS_V3",
    "BASEBALL_V1",
    "BASEBALL_V2",
    "KILLER_V1",
    "FOLLOW_THE_LEADER_V1",
    "MICKEY_MOUSE_V1",
    "FIVES_V1",
    "FIVES_V2",
    "ACE_V1",
    "ACE_V2",
    "BULL_500_V1",
    "BULL_500_V2",
    "FOLLOW_THE_LEADER_V2",
    "BULL_500_V3",
  ] as const)(
    "gives %s RECREATIONAL + DETAILED_DARTS, not ANALYTICS + DETAILED_DARTS",
    (rulesetVersionKey) => {
      expect(
        supportsMode(rulesetVersionKey, "RECREATIONAL", "DETAILED_DARTS"),
      ).toBe(true);
      expect(
        supportsMode(rulesetVersionKey, "ANALYTICS", "DETAILED_DARTS"),
      ).toBe(false);
    },
  );

  it.each(["121_V2", "121_V3"] as const)(
    "gives %s the same pairs as 121_V1",
    (key) => {
      expect(supportsMode(key, "RECREATIONAL", "QUICK_SCORE")).toBe(true);
      expect(supportsMode(key, "ANALYTICS", "VISUAL_BOARD")).toBe(true);
    },
  );

  it.each(["SHANGHAI_V2", "SHANGHAI_V3", "SHANGHAI_V4"] as const)(
    "gives %s the same pairs as SHANGHAI_V1",
    (key) => {
      expect(supportsMode(key, "RECREATIONAL", "DETAILED_DARTS")).toBe(true);
      expect(supportsMode(key, "ANALYTICS", "VISUAL_BOARD")).toBe(true);
    },
  );
});

describe("supportsCaptureMode", () => {
  it("accepts Bob's 27 under RECREATIONAL despite no QUICK_SCORE pair", () => {
    expect(supportsCaptureMode("BOBS27_V1", "RECREATIONAL")).toBe(true);
  });

  it("accepts Bob's 27 under ANALYTICS via its VISUAL_BOARD pair", () => {
    expect(supportsCaptureMode("BOBS27_V1", "ANALYTICS")).toBe(true);
  });

  it("rejects an unknown capture mode", () => {
    expect(supportsCaptureMode("BOBS27_V1", "UNKNOWN_CAPTURE_MODE")).toBe(
      false,
    );
  });

  it("rejects an unknown ruleset", () => {
    expect(
      supportsCaptureMode("NOT_A_REAL_RULESET" as never, "RECREATIONAL"),
    ).toBe(false);
  });
});

describe("capableRulesets", () => {
  it("lists every visual-capable ruleset", () => {
    expect([...capableRulesets("ANALYTICS", "VISUAL_BOARD")].sort()).toEqual(
      VISUAL_RULESETS,
    );
  });

  it("lists every quick-score ruleset", () => {
    expect(
      capableRulesets("RECREATIONAL", "QUICK_SCORE").length,
    ).toBeGreaterThan(0);
  });
});

describe("RULESET_DARTBOT", () => {
  it("admits the sixteen rulesets whose bot strategy exists today", () => {
    expect(
      (Object.keys(RULESET_DARTBOT) as (keyof typeof RULESET_DARTBOT)[])
        .filter((key) => RULESET_DARTBOT[key])
        .sort(),
    ).toEqual([
      "121_V1",
      "121_V3",
      "501_V1",
      "501_V2",
      "501_V3",
      "AROUND_THE_CLOCK_V1",
      "BOBS27_V1",
      "BOBS27_V2",
      "CRICKET_V2",
      "DOUBLES_TRAINING_V1",
      "DOUBLES_TRAINING_V2",
      "SCORE_TRAINING_V1",
      "SCORE_TRAINING_V2",
      "SHANGHAI_V1",
      "SHANGHAI_V2",
      "SHANGHAI_V3",
      "SHANGHAI_V4",
      "SINGLES_V1",
      "SINGLES_V3",
      "SINGLES_V4",
      "TUOD_V1",
    ]);
  });
});

describe("supportsDartbot", () => {
  it("accepts Bob's 27", () => {
    expect(supportsDartbot("BOBS27_V1")).toBe(true);
  });

  it("accepts Around the Clock", () => {
    expect(supportsDartbot("AROUND_THE_CLOCK_V1")).toBe(true);
  });

  it("refuses Around the Clock V2 — a bot seat falls back to V1", () => {
    expect(supportsDartbot("AROUND_THE_CLOCK_V2")).toBe(false);
  });

  it("accepts Doubles Training", () => {
    expect(supportsDartbot("DOUBLES_TRAINING_V1")).toBe(true);
  });

  it("accepts 501, now that X01Strategy exists (phase 7)", () => {
    expect(supportsDartbot("501_V1")).toBe(true);
  });

  it("accepts Shanghai", () => {
    expect(supportsDartbot("SHANGHAI_V1")).toBe(true);
  });

  it("accepts Singles Training", () => {
    expect(supportsDartbot("SINGLES_V1")).toBe(true);
  });

  it("accepts 121, on the reused X01Strategy", () => {
    expect(supportsDartbot("121_V1")).toBe(true);
  });

  it("accepts TUOD, on the reused X01Strategy", () => {
    expect(supportsDartbot("TUOD_V1")).toBe(true);
  });

  it("accepts Score Training, now that ScoringStrategy exists (D-G)", () => {
    expect(supportsDartbot("SCORE_TRAINING_V1")).toBe(true);
    expect(supportsDartbot("SCORE_TRAINING_V2")).toBe(true);
  });

  it.each(["SHANGHAI_V2", "SHANGHAI_V3", "SHANGHAI_V4"] as const)(
    "accepts %s, now that its 2-seat admission is wired (D259)",
    (key) => {
      expect(supportsDartbot(key)).toBe(true);
    },
  );

  it("accepts Singles Training V3, now that its 2-seat admission is wired (#290)", () => {
    expect(supportsDartbot("SINGLES_V3")).toBe(true);
  });

  it("accepts Singles Training V4", () => {
    expect(supportsDartbot("SINGLES_V4")).toBe(true);
  });

  it("rejects Singles Training V5, which is solo against the clock", () => {
    expect(supportsDartbot("SINGLES_V5")).toBe(false);
  });

  it("rejects Singles V2, which no setup screen creates a session on", () => {
    expect(supportsDartbot("SINGLES_V2")).toBe(false);
  });

  it("rejects 121_V2, which is solo-only and never gains a bot seat", () => {
    expect(supportsDartbot("121_V2")).toBe(false);
  });

  it("accepts 121_V3, which every new 121 session runs on", () => {
    expect(supportsDartbot("121_V3")).toBe(true);
  });

  it("rejects a ruleset absent from the map", () => {
    expect(supportsDartbot("SOME_FUTURE_RULESET_V1" as never)).toBe(false);
  });
});

describe("DEFAULT_BOT_LEVEL", () => {
  it("is 8, the level curve's own documented default", () => {
    expect(DEFAULT_BOT_LEVEL).toBe(8);
  });
});

describe("BASEBALL_V1", () => {
  it("declares DETAILED_DARTS and VISUAL_BOARD, game type BASEBALL, no Dartbot", () => {
    expect(RULESET_CAPABILITIES.BASEBALL_V1).toEqual([
      { captureModeKey: "RECREATIONAL", inputModeKey: "DETAILED_DARTS" },
      { captureModeKey: "ANALYTICS", inputModeKey: "VISUAL_BOARD" },
    ]);
    expect(GAME_TYPE_BY_RULESET.BASEBALL_V1).toBe("BASEBALL");
    expect(supportsDartbot("BASEBALL_V1")).toBe(false);
  });
});

describe("BASEBALL_V2", () => {
  it("declares V1's pairs, tags and game type", () => {
    expect(RULESET_CAPABILITIES.BASEBALL_V2).toEqual(
      RULESET_CAPABILITIES.BASEBALL_V1,
    );
    expect(STATS_TAGS.BASEBALL_V2).toEqual(STATS_TAGS.BASEBALL_V1);
    expect(GAME_TYPE_BY_RULESET.BASEBALL_V2).toBe("BASEBALL");
    expect(supportsDartbot("BASEBALL_V2")).toBe(false);
  });
});

describe("Around the Clock V3 capabilities", () => {
  it("declares DETAILED_DARTS and VISUAL_BOARD", () => {
    expect(RULESET_CAPABILITIES.AROUND_THE_CLOCK_V3).toEqual(
      RULESET_CAPABILITIES.AROUND_THE_CLOCK_V2,
    );
  });

  it("is not a dartbot ruleset", () => {
    expect(supportsDartbot("AROUND_THE_CLOCK_V3")).toBe(false);
    expect(supportsDartbot("AROUND_THE_CLOCK_V5")).toBe(false);
  });
});

describe("Bob's 27 V2 capabilities", () => {
  it("declares the same pairs as V1", () => {
    expect(RULESET_CAPABILITIES.BOBS27_V2).toEqual(
      RULESET_CAPABILITIES.BOBS27_V1,
    );
  });

  it("is a dartbot ruleset", () => {
    expect(supportsDartbot("BOBS27_V2")).toBe(true);
  });

  it("belongs to the BOBS27 game type", () => {
    expect(GAME_TYPE_BY_RULESET.BOBS27_V2).toBe("BOBS27");
  });

  it("reports the V1 stats tags", () => {
    expect(STATS_TAGS.BOBS27_V2).toEqual(STATS_TAGS.BOBS27_V1);
  });
});

describe("Tactics V2 capabilities", () => {
  it("declares the same pairs as V1", () => {
    expect(RULESET_CAPABILITIES.TACTICS_V2).toEqual(
      RULESET_CAPABILITIES.TACTICS_V1,
    );
  });

  it("belongs to the TACTICS game type", () => {
    expect(GAME_TYPE_BY_RULESET.TACTICS_V2).toBe("TACTICS");
  });

  it("reports the V1 stats tags", () => {
    expect(STATS_TAGS.TACTICS_V2).toEqual(STATS_TAGS.TACTICS_V1);
  });

  it("has no dartbot", () => {
    expect(supportsDartbot("TACTICS_V2")).toBe(false);
  });
});

describe("Cricket V2 capabilities", () => {
  it("declares the same pairs as V1", () => {
    expect(RULESET_CAPABILITIES.CRICKET_V2).toEqual(
      RULESET_CAPABILITIES.CRICKET_V1,
    );
  });

  it("belongs to the CRICKET game type", () => {
    expect(GAME_TYPE_BY_RULESET.CRICKET_V2).toBe("CRICKET");
  });

  it("reports the V1 stats tags", () => {
    expect(STATS_TAGS.CRICKET_V2).toEqual(STATS_TAGS.CRICKET_V1);
  });

  it("admits a dartbot", () => {
    expect(supportsDartbot("CRICKET_V2")).toBe(true);
  });

  it("keeps solo Cricket without a dartbot", () => {
    expect(supportsDartbot("CRICKET_V1")).toBe(false);
  });
});

describe("KILLER_V1", () => {
  it("declares DETAILED_DARTS and VISUAL_BOARD, the board tag, game type KILLER, no Dartbot", () => {
    expect(RULESET_CAPABILITIES.KILLER_V1).toEqual([
      { captureModeKey: "RECREATIONAL", inputModeKey: "DETAILED_DARTS" },
      { captureModeKey: "ANALYTICS", inputModeKey: "VISUAL_BOARD" },
    ]);
    expect(STATS_TAGS.KILLER_V1).toEqual(["board"]);
    expect(GAME_TYPE_BY_RULESET.KILLER_V1).toBe("KILLER");
    expect(supportsDartbot("KILLER_V1")).toBe(false);
  });
});

describe("FOLLOW_THE_LEADER_V1", () => {
  it("declares DETAILED_DARTS and VISUAL_BOARD, the board tag, game type FOLLOW_THE_LEADER, no Dartbot", () => {
    expect(RULESET_CAPABILITIES.FOLLOW_THE_LEADER_V1).toEqual([
      { captureModeKey: "RECREATIONAL", inputModeKey: "DETAILED_DARTS" },
      { captureModeKey: "ANALYTICS", inputModeKey: "VISUAL_BOARD" },
    ]);
    expect(STATS_TAGS.FOLLOW_THE_LEADER_V1).toEqual(["board"]);
    expect(GAME_TYPE_BY_RULESET.FOLLOW_THE_LEADER_V1).toBe("FOLLOW_THE_LEADER");
    expect(supportsDartbot("FOLLOW_THE_LEADER_V1")).toBe(false);
  });
});

describe("MICKEY_MOUSE_V1", () => {
  it("takes the board-read pairs only", () => {
    expect(RULESET_CAPABILITIES.MICKEY_MOUSE_V1).toEqual(
      RULESET_CAPABILITIES.TACTICS_V1,
    );
    expect(supportsMode("MICKEY_MOUSE_V1", "RECREATIONAL", "QUICK_SCORE")).toBe(
      false,
    );
  });

  it("belongs to the MICKEY_MOUSE game type with the board tag", () => {
    expect(GAME_TYPE_BY_RULESET.MICKEY_MOUSE_V1).toBe("MICKEY_MOUSE");
    expect(STATS_TAGS.MICKEY_MOUSE_V1).toEqual(["board"]);
  });

  it("has no dartbot", () => {
    expect(supportsDartbot("MICKEY_MOUSE_V1")).toBe(false);
  });
});

describe("PRISONER_V1", () => {
  it("declares VISUAL_BOARD only, the board tag, game type PRISONER, no Dartbot", () => {
    expect(RULESET_CAPABILITIES.PRISONER_V1).toEqual([
      { captureModeKey: "ANALYTICS", inputModeKey: "VISUAL_BOARD" },
    ]);
    expect(supportsMode("PRISONER_V1", "RECREATIONAL", "DETAILED_DARTS")).toBe(
      false,
    );
    expect(supportsCaptureMode("PRISONER_V1", "RECREATIONAL")).toBe(false);
    expect(STATS_TAGS.PRISONER_V1).toEqual(["board"]);
    expect(GAME_TYPE_BY_RULESET.PRISONER_V1).toBe("PRISONER");
    expect(supportsDartbot("PRISONER_V1")).toBe(false);
  });
});

describe("BASEBALL_V1 stats tags", () => {
  it("derives intent along the inning path, as Shanghai does", () => {
    expect(STATS_TAGS.BASEBALL_V1).toEqual([
      "board",
      "intent-derived",
      "target-sequence",
    ]);
  });
});

describe("ACE_V1", () => {
  it("takes the board-read pairs only", () => {
    expect(RULESET_CAPABILITIES.ACE_V1).toEqual(
      RULESET_CAPABILITIES.TACTICS_V1,
    );
    expect(supportsMode("ACE_V1", "RECREATIONAL", "QUICK_SCORE")).toBe(false);
  });

  it("belongs to the ACE game type with the board and derived-intent tags", () => {
    expect(GAME_TYPE_BY_RULESET.ACE_V1).toBe("ACE");
    expect(STATS_TAGS.ACE_V1).toEqual(["board", "intent-derived"]);
  });

  it("has no dartbot", () => {
    expect(supportsDartbot("ACE_V1")).toBe(false);
  });
});

describe("FIVES_V1", () => {
  it("takes the board-read pairs only", () => {
    expect(RULESET_CAPABILITIES.FIVES_V1).toEqual(
      RULESET_CAPABILITIES.TACTICS_V1,
    );
    expect(supportsMode("FIVES_V1", "RECREATIONAL", "QUICK_SCORE")).toBe(false);
  });

  it("belongs to the FIVES game type with the board tag", () => {
    expect(GAME_TYPE_BY_RULESET.FIVES_V1).toBe("FIVES");
    expect(STATS_TAGS.FIVES_V1).toEqual(["board"]);
  });

  it("has no dartbot", () => {
    expect(supportsDartbot("FIVES_V1")).toBe(false);
  });
});

describe("BULL_500_V1", () => {
  it("takes the board-read pairs only", () => {
    expect(RULESET_CAPABILITIES.BULL_500_V1).toEqual(
      RULESET_CAPABILITIES.TACTICS_V1,
    );
    expect(supportsMode("BULL_500_V1", "RECREATIONAL", "QUICK_SCORE")).toBe(
      false,
    );
  });

  it("belongs to the BULL_500 game type with the board tag", () => {
    expect(GAME_TYPE_BY_RULESET.BULL_500_V1).toBe("BULL_500");
    expect(STATS_TAGS.BULL_500_V1).toEqual(["board"]);
  });

  it("has no dartbot", () => {
    expect(supportsDartbot("BULL_500_V1")).toBe(false);
  });
});

describe("BULL_500_V2", () => {
  it("shares V1's pairs, game type and tag", () => {
    expect(RULESET_CAPABILITIES.BULL_500_V2).toEqual(
      RULESET_CAPABILITIES.BULL_500_V1,
    );
    expect(GAME_TYPE_BY_RULESET.BULL_500_V2).toBe("BULL_500");
    expect(STATS_TAGS.BULL_500_V2).toEqual(["board"]);
    expect(supportsDartbot("BULL_500_V2")).toBe(false);
  });
});

describe("GOTCHA_V1", () => {
  it("takes Score Training's visit-total and board pairs", () => {
    expect(RULESET_CAPABILITIES.GOTCHA_V1).toEqual(
      RULESET_CAPABILITIES.SCORE_TRAINING_V1,
    );
    expect(supportsMode("GOTCHA_V1", "RECREATIONAL", "DETAILED_DARTS")).toBe(
      false,
    );
  });

  it("belongs to the GOTCHA game type with the board and scoring tags", () => {
    expect(GAME_TYPE_BY_RULESET.GOTCHA_V1).toBe("GOTCHA");
    expect(STATS_TAGS.GOTCHA_V1).toEqual(["board", "scoring"]);
  });
});

describe("OVERS_V1", () => {
  it("takes Score Training's visit-total and board pairs", () => {
    expect(RULESET_CAPABILITIES.OVERS_V1).toEqual(
      RULESET_CAPABILITIES.SCORE_TRAINING_V1,
    );
    expect(supportsMode("OVERS_V1", "RECREATIONAL", "DETAILED_DARTS")).toBe(
      false,
    );
    expect(supportsMode("OVERS_V1", "RECREATIONAL", "QUICK_SCORE")).toBe(true);
  });

  it("belongs to the OVERS game type with the board and scoring tags", () => {
    expect(GAME_TYPE_BY_RULESET.OVERS_V1).toBe("OVERS");
    expect(STATS_TAGS.OVERS_V1).toEqual(["board", "scoring"]);
  });
});

describe("KNOCKOUT_V1", () => {
  it("takes Score Training's visit-total and board pairs", () => {
    expect(RULESET_CAPABILITIES.KNOCKOUT_V1).toEqual(
      RULESET_CAPABILITIES.SCORE_TRAINING_V1,
    );
    expect(supportsMode("KNOCKOUT_V1", "RECREATIONAL", "DETAILED_DARTS")).toBe(
      false,
    );
    expect(supportsMode("KNOCKOUT_V1", "RECREATIONAL", "QUICK_SCORE")).toBe(
      true,
    );
  });

  it("belongs to the KNOCKOUT game type with the board and scoring tags", () => {
    expect(GAME_TYPE_BY_RULESET.KNOCKOUT_V1).toBe("KNOCKOUT");
    expect(STATS_TAGS.KNOCKOUT_V1).toEqual(["board", "scoring"]);
  });
});

describe("HIGH_AND_LOW_V1", () => {
  it("takes Score Training's visit-total and board pairs", () => {
    expect(RULESET_CAPABILITIES.HIGH_AND_LOW_V1).toEqual(
      RULESET_CAPABILITIES.SCORE_TRAINING_V1,
    );
    expect(
      supportsMode("HIGH_AND_LOW_V1", "RECREATIONAL", "DETAILED_DARTS"),
    ).toBe(false);
    expect(supportsMode("HIGH_AND_LOW_V1", "RECREATIONAL", "QUICK_SCORE")).toBe(
      true,
    );
  });

  it("belongs to the HIGH_AND_LOW game type with the board and scoring tags", () => {
    expect(GAME_TYPE_BY_RULESET.HIGH_AND_LOW_V1).toBe("HIGH_AND_LOW");
    expect(STATS_TAGS.HIGH_AND_LOW_V1).toEqual(["board", "scoring"]);
  });
});

describe("SHOOT_OUT_V1", () => {
  it("takes the per-dart pairs: tapped darts or the board, never visit totals", () => {
    expect(RULESET_CAPABILITIES.SHOOT_OUT_V1).toEqual(
      RULESET_CAPABILITIES.FIVES_V1,
    );
    expect(supportsMode("SHOOT_OUT_V1", "RECREATIONAL", "QUICK_SCORE")).toBe(
      false,
    );
  });

  it("belongs to the SHOOT_OUT game type with the board tag", () => {
    expect(GAME_TYPE_BY_RULESET.SHOOT_OUT_V1).toBe("SHOOT_OUT");
    expect(STATS_TAGS.SHOOT_OUT_V1).toEqual(["board"]);
  });
});

describe("SCRAM_V1", () => {
  it("takes the per-dart pairs: tapped darts or the board, never visit totals", () => {
    expect(RULESET_CAPABILITIES.SCRAM_V1).toEqual(
      RULESET_CAPABILITIES.FIVES_V1,
    );
    expect(supportsMode("SCRAM_V1", "RECREATIONAL", "QUICK_SCORE")).toBe(false);
  });

  it("belongs to the SCRAM game type with the board tag", () => {
    expect(GAME_TYPE_BY_RULESET.SCRAM_V1).toBe("SCRAM");
    expect(STATS_TAGS.SCRAM_V1).toEqual(["board"]);
  });
});

describe("STEEPLECHASE_V1", () => {
  it("takes Bowling Darts' board-only pair: the inner single band decides a clear", () => {
    expect(RULESET_CAPABILITIES.STEEPLECHASE_V1).toEqual(
      RULESET_CAPABILITIES.BOWLING_DARTS_V1,
    );
    expect(
      supportsMode("STEEPLECHASE_V1", "RECREATIONAL", "DETAILED_DARTS"),
    ).toBe(false);
  });

  it("belongs to the STEEPLECHASE game type with the board tag", () => {
    expect(GAME_TYPE_BY_RULESET.STEEPLECHASE_V1).toBe("STEEPLECHASE");
    expect(STATS_TAGS.STEEPLECHASE_V1).toEqual(["board"]);
  });
});

describe("MULLIGAN_V1", () => {
  it("takes the per-dart pairs: a mark is read off the ring, never a visit total", () => {
    expect(RULESET_CAPABILITIES.MULLIGAN_V1).toEqual(
      RULESET_CAPABILITIES.FIVES_V1,
    );
    expect(supportsMode("MULLIGAN_V1", "RECREATIONAL", "QUICK_SCORE")).toBe(
      false,
    );
  });

  it("belongs to the MULLIGAN game type with the board tag", () => {
    expect(GAME_TYPE_BY_RULESET.MULLIGAN_V1).toBe("MULLIGAN");
    expect(STATS_TAGS.MULLIGAN_V1).toEqual(["board"]);
  });
});

describe("BINGO_DARTS_V1", () => {
  it("takes the per-dart pairs: a mark is read off the ring, never a visit total", () => {
    expect(RULESET_CAPABILITIES.BINGO_DARTS_V1).toEqual(
      RULESET_CAPABILITIES.FIVES_V1,
    );
    expect(supportsMode("BINGO_DARTS_V1", "RECREATIONAL", "QUICK_SCORE")).toBe(
      false,
    );
  });

  it("belongs to the BINGO_DARTS game type with the board tag", () => {
    expect(GAME_TYPE_BY_RULESET.BINGO_DARTS_V1).toBe("BINGO_DARTS");
    expect(STATS_TAGS.BINGO_DARTS_V1).toEqual(["board"]);
  });
});

describe("SHOVE_HAPENNY_V1", () => {
  it("takes the per-dart pairs: a mark is read off the ring, never a visit total", () => {
    expect(RULESET_CAPABILITIES.SHOVE_HAPENNY_V1).toEqual(
      RULESET_CAPABILITIES.FIVES_V1,
    );
    expect(
      supportsMode("SHOVE_HAPENNY_V1", "RECREATIONAL", "QUICK_SCORE"),
    ).toBe(false);
  });

  it("belongs to the SHOVE_HAPENNY game type with the board tag", () => {
    expect(GAME_TYPE_BY_RULESET.SHOVE_HAPENNY_V1).toBe("SHOVE_HAPENNY");
    expect(STATS_TAGS.SHOVE_HAPENNY_V1).toEqual(["board"]);
  });
});

describe("NOUGHTS_AND_CROSSES_V1", () => {
  it("takes the visual board only (Small and Large are the single bands)", () => {
    expect(RULESET_CAPABILITIES.NOUGHTS_AND_CROSSES_V1).toEqual(
      RULESET_CAPABILITIES.PRISONER_V1,
    );
    expect(
      supportsMode("NOUGHTS_AND_CROSSES_V1", "RECREATIONAL", "DETAILED_DARTS"),
    ).toBe(false);
  });

  it("belongs to the NOUGHTS_AND_CROSSES game type with the board tag", () => {
    expect(GAME_TYPE_BY_RULESET.NOUGHTS_AND_CROSSES_V1).toBe(
      "NOUGHTS_AND_CROSSES",
    );
    expect(STATS_TAGS.NOUGHTS_AND_CROSSES_V1).toEqual(["board"]);
  });
});

describe("BOWLS_DARTS_V1", () => {
  it("takes the per-dart pairs: a ringer is read off the dart, never a visit total", () => {
    expect(RULESET_CAPABILITIES.BOWLS_DARTS_V1).toEqual(
      RULESET_CAPABILITIES.POKER_DARTS_V1,
    );
    expect(supportsMode("BOWLS_DARTS_V1", "RECREATIONAL", "QUICK_SCORE")).toBe(
      false,
    );
  });

  it("belongs to the BOWLS_DARTS game type with the board tag", () => {
    expect(GAME_TYPE_BY_RULESET.BOWLS_DARTS_V1).toBe("BOWLS_DARTS");
    expect(STATS_TAGS.BOWLS_DARTS_V1).toEqual(["board"]);
  });
});

describe("LAWN_DARTS_V1", () => {
  it("takes the per-dart pairs: a ringer is read off the dart, never a visit total", () => {
    expect(RULESET_CAPABILITIES.LAWN_DARTS_V1).toEqual(
      RULESET_CAPABILITIES.POKER_DARTS_V1,
    );
    expect(supportsMode("LAWN_DARTS_V1", "RECREATIONAL", "QUICK_SCORE")).toBe(
      false,
    );
  });

  it("belongs to the LAWN_DARTS game type with the board tag", () => {
    expect(GAME_TYPE_BY_RULESET.LAWN_DARTS_V1).toBe("LAWN_DARTS");
    expect(STATS_TAGS.LAWN_DARTS_V1).toEqual(["board"]);
  });
});

describe("TENNIS_DARTS_V1", () => {
  it("takes the per-dart pairs: an Ace and the half are read off each dart, never a visit total", () => {
    expect(RULESET_CAPABILITIES.TENNIS_DARTS_V1).toEqual(
      RULESET_CAPABILITIES.POKER_DARTS_V1,
    );
    expect(supportsMode("TENNIS_DARTS_V1", "RECREATIONAL", "QUICK_SCORE")).toBe(
      false,
    );
  });

  it("belongs to the TENNIS_DARTS game type with the board tag", () => {
    expect(GAME_TYPE_BY_RULESET.TENNIS_DARTS_V1).toBe("TENNIS_DARTS");
    expect(STATS_TAGS.TENNIS_DARTS_V1).toEqual(["board"]);
  });
});

describe("ACES_V1", () => {
  it("takes the per-dart pairs: an Ace and the half are read off each dart, never a visit total", () => {
    expect(RULESET_CAPABILITIES.ACES_V1).toEqual(
      RULESET_CAPABILITIES.POKER_DARTS_V1,
    );
    expect(supportsMode("ACES_V1", "RECREATIONAL", "QUICK_SCORE")).toBe(false);
  });

  it("belongs to the ACES game type with the board tag", () => {
    expect(GAME_TYPE_BY_RULESET.ACES_V1).toBe("ACES");
    expect(STATS_TAGS.ACES_V1).toEqual(["board"]);
  });
});

describe("BLACKJACK_DARTS_V1", () => {
  it("takes the per-dart pairs: a stick is read off the darts thrown, never a visit total", () => {
    expect(RULESET_CAPABILITIES.BLACKJACK_DARTS_V1).toEqual(
      RULESET_CAPABILITIES.FIVES_V1,
    );
    expect(
      supportsMode("BLACKJACK_DARTS_V1", "RECREATIONAL", "QUICK_SCORE"),
    ).toBe(false);
  });

  it("belongs to the BLACKJACK_DARTS game type with the board tag", () => {
    expect(GAME_TYPE_BY_RULESET.BLACKJACK_DARTS_V1).toBe("BLACKJACK_DARTS");
    expect(STATS_TAGS.BLACKJACK_DARTS_V1).toEqual(["board"]);
  });
});

describe("POKER_DARTS_V1", () => {
  it("takes the per-dart pairs: a stick is read off the darts thrown, never a visit total", () => {
    expect(RULESET_CAPABILITIES.POKER_DARTS_V1).toEqual(
      RULESET_CAPABILITIES.FIVES_V1,
    );
    expect(supportsMode("POKER_DARTS_V1", "RECREATIONAL", "QUICK_SCORE")).toBe(
      false,
    );
  });

  it("belongs to the POKER_DARTS game type with the board tag", () => {
    expect(GAME_TYPE_BY_RULESET.POKER_DARTS_V1).toBe("POKER_DARTS");
    expect(STATS_TAGS.POKER_DARTS_V1).toEqual(["board"]);
  });
});

describe("INDY_500_V1", () => {
  it("takes Bull 500's per-dart and board pairs, never visit totals", () => {
    expect(RULESET_CAPABILITIES.INDY_500_V1).toEqual(
      RULESET_CAPABILITIES.BULL_500_V1,
    );
    expect(supportsMode("INDY_500_V1", "RECREATIONAL", "QUICK_SCORE")).toBe(
      false,
    );
  });

  it("belongs to the INDY_500 game type with the board tag", () => {
    expect(GAME_TYPE_BY_RULESET.INDY_500_V1).toBe("INDY_500");
    expect(STATS_TAGS.INDY_500_V1).toEqual(["board"]);
  });
});

describe("CASTLE_V1", () => {
  it("takes Killer's per-dart and board pairs, never visit totals", () => {
    expect(RULESET_CAPABILITIES.CASTLE_V1).toEqual(
      RULESET_CAPABILITIES.KILLER_V1,
    );
    expect(supportsMode("CASTLE_V1", "RECREATIONAL", "QUICK_SCORE")).toBe(
      false,
    );
  });

  it("belongs to the CASTLE game type with the board tag", () => {
    expect(GAME_TYPE_BY_RULESET.CASTLE_V1).toBe("CASTLE");
    expect(STATS_TAGS.CASTLE_V1).toEqual(["board"]);
  });
});

describe("ENGLISH_CRICKET_V1", () => {
  it("takes per-dart and board pairs, never visit totals, under the board tag", () => {
    expect(RULESET_CAPABILITIES.ENGLISH_CRICKET_V1).toEqual(
      RULESET_CAPABILITIES.KILLER_V1,
    );
    expect(GAME_TYPE_BY_RULESET.ENGLISH_CRICKET_V1).toBe("ENGLISH_CRICKET");
    expect(STATS_TAGS.ENGLISH_CRICKET_V1).toEqual(["board"]);
  });
});

describe("HARE_AND_HOUNDS_V1", () => {
  it("takes per-dart and board pairs, never visit totals, under the board tag", () => {
    expect(RULESET_CAPABILITIES.HARE_AND_HOUNDS_V1).toEqual(
      RULESET_CAPABILITIES.KILLER_V1,
    );
    expect(GAME_TYPE_BY_RULESET.HARE_AND_HOUNDS_V1).toBe("HARE_AND_HOUNDS");
    expect(STATS_TAGS.HARE_AND_HOUNDS_V1).toEqual(["board"]);
  });
});

describe("FOOTBALL_DARTS_V1", () => {
  it("takes per-dart and board pairs, never visit totals, under the board tag", () => {
    expect(RULESET_CAPABILITIES.FOOTBALL_DARTS_V1).toEqual(
      RULESET_CAPABILITIES.KILLER_V1,
    );
    expect(GAME_TYPE_BY_RULESET.FOOTBALL_DARTS_V1).toBe("FOOTBALL_DARTS");
    expect(STATS_TAGS.FOOTBALL_DARTS_V1).toEqual(["board"]);
  });
});

describe("WARFARE_V1", () => {
  it("takes per-dart and board pairs, never visit totals, under the board tag", () => {
    expect(RULESET_CAPABILITIES.WARFARE_V1).toEqual(
      RULESET_CAPABILITIES.KILLER_V1,
    );
    expect(GAME_TYPE_BY_RULESET.WARFARE_V1).toBe("WARFARE");
    expect(STATS_TAGS.WARFARE_V1).toEqual(["board"]);
  });
});

describe("GOLD_HUNT_V1", () => {
  it("takes per-dart and board pairs, never visit totals, under the board tag", () => {
    expect(RULESET_CAPABILITIES.GOLD_HUNT_V1).toEqual(
      RULESET_CAPABILITIES.KILLER_V1,
    );
    expect(GAME_TYPE_BY_RULESET.GOLD_HUNT_V1).toBe("GOLD_HUNT");
    expect(STATS_TAGS.GOLD_HUNT_V1).toEqual(["board"]);
  });
});

describe("GOLF_DARTS_V1", () => {
  it("takes per-dart and board pairs, never visit totals, under the board tag", () => {
    expect(RULESET_CAPABILITIES.GOLF_DARTS_V1).toEqual(
      RULESET_CAPABILITIES.KILLER_V1,
    );
    expect(GAME_TYPE_BY_RULESET.GOLF_DARTS_V1).toBe("GOLF_DARTS");
    expect(STATS_TAGS.GOLF_DARTS_V1).toEqual(["board"]);
  });
});

describe("BOWLING_DARTS_V1", () => {
  it("takes the visual board only (the single bands set the pins), under the board tag", () => {
    expect(RULESET_CAPABILITIES.BOWLING_DARTS_V1).toEqual(
      RULESET_CAPABILITIES.PRISONER_V1,
    );
    expect(
      supportsMode("BOWLING_DARTS_V1", "RECREATIONAL", "DETAILED_DARTS"),
    ).toBe(false);
    expect(GAME_TYPE_BY_RULESET.BOWLING_DARTS_V1).toBe("BOWLING_DARTS");
    expect(STATS_TAGS.BOWLING_DARTS_V1).toEqual(["board"]);
  });
});

describe("DOLF_V1", () => {
  it("takes per-dart keypad or board capture, under the board tag", () => {
    expect(RULESET_CAPABILITIES.DOLF_V1).toEqual(
      RULESET_CAPABILITIES.GOLF_DARTS_V1,
    );
    expect(supportsMode("DOLF_V1", "RECREATIONAL", "DETAILED_DARTS")).toBe(
      true,
    );
    expect(supportsMode("DOLF_V1", "RECREATIONAL", "QUICK_SCORE")).toBe(false);
    expect(GAME_TYPE_BY_RULESET.DOLF_V1).toBe("DOLF");
    expect(STATS_TAGS.DOLF_V1).toEqual(["board"]);
  });
});

describe("SNOOKER_DARTS_V1", () => {
  it("takes the per-dart pairs: a pot is read off each dart, never a visit total", () => {
    expect(RULESET_CAPABILITIES.SNOOKER_DARTS_V1).toEqual(
      RULESET_CAPABILITIES.POKER_DARTS_V1,
    );
    expect(
      supportsMode("SNOOKER_DARTS_V1", "RECREATIONAL", "QUICK_SCORE"),
    ).toBe(false);
  });

  it("belongs to the SNOOKER_DARTS game type with the board tag", () => {
    expect(GAME_TYPE_BY_RULESET.SNOOKER_DARTS_V1).toBe("SNOOKER_DARTS");
    expect(STATS_TAGS.SNOOKER_DARTS_V1).toEqual(["board"]);
  });
});

describe("BATTLESHIP_DARTS_V1", () => {
  it("takes board capture only: the fleet needs the single bands", () => {
    expect(RULESET_CAPABILITIES.BATTLESHIP_DARTS_V1).toEqual(
      RULESET_CAPABILITIES.BOWLING_DARTS_V1,
    );
    expect(
      supportsMode("BATTLESHIP_DARTS_V1", "RECREATIONAL", "DETAILED_DARTS"),
    ).toBe(false);
  });

  it("belongs to the BATTLESHIP_DARTS game type with the board tag", () => {
    expect(GAME_TYPE_BY_RULESET.BATTLESHIP_DARTS_V1).toBe("BATTLESHIP_DARTS");
    expect(STATS_TAGS.BATTLESHIP_DARTS_V1).toEqual(["board"]);
  });
});

describe("NEIGHBOURS_V1", () => {
  it("takes the per-dart pairs: a mark and its picks ride on each dart", () => {
    expect(RULESET_CAPABILITIES.NEIGHBOURS_V1).toEqual(
      RULESET_CAPABILITIES.MULLIGAN_V1,
    );
    expect(supportsMode("NEIGHBOURS_V1", "RECREATIONAL", "QUICK_SCORE")).toBe(
      false,
    );
  });

  it("belongs to the NEIGHBOURS game type with the board tag", () => {
    expect(GAME_TYPE_BY_RULESET.NEIGHBOURS_V1).toBe("NEIGHBOURS");
    expect(STATS_TAGS.NEIGHBOURS_V1).toEqual(["board"]);
  });
});

describe("DOUBLES_TRAINING_V2 capabilities", () => {
  it("declares the same pairs and stats tags as V1", () => {
    expect(RULESET_CAPABILITIES.DOUBLES_TRAINING_V2).toEqual(
      RULESET_CAPABILITIES.DOUBLES_TRAINING_V1,
    );
    expect(STATS_TAGS.DOUBLES_TRAINING_V2).toEqual(
      STATS_TAGS.DOUBLES_TRAINING_V1,
    );
  });

  it("is a dartbot ruleset of the DOUBLES_TRAINING game type", () => {
    expect(supportsDartbot("DOUBLES_TRAINING_V2")).toBe(true);
    expect(GAME_TYPE_BY_RULESET.DOUBLES_TRAINING_V2).toBe("DOUBLES_TRAINING");
  });
});

describe("DOUBLES_TRAINING_V3 capabilities", () => {
  it("declares the same pairs and stats tags as V1", () => {
    expect(RULESET_CAPABILITIES.DOUBLES_TRAINING_V3).toEqual(
      RULESET_CAPABILITIES.DOUBLES_TRAINING_V1,
    );
    expect(STATS_TAGS.DOUBLES_TRAINING_V3).toEqual(
      STATS_TAGS.DOUBLES_TRAINING_V1,
    );
  });

  it("is a solo ruleset of the DOUBLES_TRAINING game type, without a DartBot", () => {
    expect(supportsDartbot("DOUBLES_TRAINING_V3")).toBe(false);
    expect(GAME_TYPE_BY_RULESET.DOUBLES_TRAINING_V3).toBe("DOUBLES_TRAINING");
  });
});

describe("the settings versions of the score-race games", () => {
  it.each([
    ["ACE_V1", "ACE_V2"],
    ["BLACKJACK_DARTS_V1", "BLACKJACK_DARTS_V2"],
    ["BULL_500_V1", "BULL_500_V3"],
    ["FIVES_V1", "FIVES_V2"],
    ["GOLD_HUNT_V1", "GOLD_HUNT_V2"],
    ["GOTCHA_V1", "GOTCHA_V2"],
    ["INDY_500_V1", "INDY_500_V2"],
    ["NEIGHBOURS_V1", "NEIGHBOURS_V2"],
  ] as const)(
    "%s and %s share pairs, game type and tags",
    (first, settings) => {
      expect(RULESET_CAPABILITIES[settings]).toEqual(
        RULESET_CAPABILITIES[first],
      );
      expect(GAME_TYPE_BY_RULESET[settings]).toBe(GAME_TYPE_BY_RULESET[first]);
      expect(STATS_TAGS[settings]).toEqual(STATS_TAGS[first]);
    },
  );
});
