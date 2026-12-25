import { describe, expect, it } from "vitest";
import {
  composeSeatFacts,
  rejectSeatRequest,
  rejectTimedSeats,
} from "@services/session-seats.service";
import { SEAT_CAPS, SEAT_FLOORS } from "@lib/game/rulesets/seat-limits";

const player = { participantTypeKey: "PLAYER" as const, sideKey: "A" };
const guest = {
  participantTypeKey: "GUEST" as const,
  displayName: "Dad",
  sideKey: "B",
};
const bot = {
  participantTypeKey: "DARTBOT" as const,
  sideKey: "B",
};

describe("rejectSeatRequest", () => {
  it("enforces the shared seat limits the games page reads its Players pill from", () => {
    const guests = (count: number) =>
      Array.from({ length: count }, (_, index) => ({
        ...guest,
        sideKey: `G${index}`,
      }));
    for (const [key, cap] of Object.entries(SEAT_CAPS)) {
      const floor = SEAT_FLOORS[key] ?? 1;
      expect([
        key,
        rejectSeatRequest([player, ...guests(floor - 1)], key),
      ]).toEqual([key, null]);
      if (cap < 4) {
        expect(rejectSeatRequest([player, ...guests(cap)], key)).toBe(
          `${key} supports at most ${cap} seat${cap === 1 ? "" : "s"}.`,
        );
      }
    }
  });

  it("refuses an omitted seat list for a ruleset with a two-seat floor", () => {
    expect(rejectSeatRequest(undefined, "KILLER_V1")).toBe(
      "KILLER_V1 needs at least 2 seats.",
    );
  });

  it("refuses a lone PLAYER seat for KILLER_V1", () => {
    expect(rejectSeatRequest([player], "KILLER_V1")).toBe(
      "KILLER_V1 needs at least 2 seats.",
    );
  });

  it("refuses an omitted seat list for FOLLOW_THE_LEADER_V1", () => {
    expect(rejectSeatRequest(undefined, "FOLLOW_THE_LEADER_V1")).toBe(
      "FOLLOW_THE_LEADER_V1 needs at least 2 seats.",
    );
  });

  it("refuses a lone PLAYER seat for FOLLOW_THE_LEADER_V1", () => {
    expect(rejectSeatRequest([player], "FOLLOW_THE_LEADER_V1")).toBe(
      "FOLLOW_THE_LEADER_V1 needs at least 2 seats.",
    );
  });

  it("accepts PLAYER + GUEST for FOLLOW_THE_LEADER_V1", () => {
    expect(
      rejectSeatRequest([player, guest], "FOLLOW_THE_LEADER_V1"),
    ).toBeNull();
  });

  it("refuses three seats for FOLLOW_THE_LEADER_V1", () => {
    expect(
      rejectSeatRequest(
        [player, guest, { ...guest, sideKey: "C" }],
        "FOLLOW_THE_LEADER_V1",
      ),
    ).toBe("FOLLOW_THE_LEADER_V1 supports at most 2 seats.");
  });

  it("refuses an omitted seat list for PRISONER_V1", () => {
    expect(rejectSeatRequest(undefined, "PRISONER_V1")).toBe(
      "PRISONER_V1 needs at least 2 seats.",
    );
  });

  it("refuses a lone PLAYER seat for PRISONER_V1", () => {
    expect(rejectSeatRequest([player], "PRISONER_V1")).toBe(
      "PRISONER_V1 needs at least 2 seats.",
    );
  });

  it("accepts PLAYER + GUEST for PRISONER_V1", () => {
    expect(rejectSeatRequest([player, guest], "PRISONER_V1")).toBeNull();
  });

  it("refuses three seats for PRISONER_V1", () => {
    expect(
      rejectSeatRequest(
        [player, guest, { ...guest, sideKey: "C" }],
        "PRISONER_V1",
      ),
    ).toBe("PRISONER_V1 supports at most 2 seats.");
  });

  it("refuses a DARTBOT seat for PRISONER_V1", () => {
    expect(rejectSeatRequest([player, bot], "PRISONER_V1")).toMatch(
      /does not support a DartBot opponent/,
    );
  });

  it("accepts PLAYER + GUEST for KILLER_V1", () => {
    expect(rejectSeatRequest([player, guest], "KILLER_V1")).toBeNull();
  });

  it("accepts an omitted participants field", () => {
    expect(rejectSeatRequest(undefined, "501_V1")).toBeNull();
  });

  it("accepts one player plus one named guest for 501", () => {
    expect(rejectSeatRequest([player, guest], "501_V1")).toBeNull();
  });

  it("accepts four seats for 501", () => {
    expect(
      rejectSeatRequest(
        [
          player,
          { ...guest, displayName: "B", sideKey: "B" },
          { ...guest, displayName: "C", sideKey: "C" },
          { ...guest, displayName: "D", sideKey: "D" },
        ],
        "501_V1",
      ),
    ).toBeNull();
  });

  it("rejects zero PLAYER entries", () => {
    expect(rejectSeatRequest([guest], "501_V1")).toMatch(/exactly one PLAYER/);
  });

  it("rejects two PLAYER entries", () => {
    expect(
      rejectSeatRequest([player, { ...player, sideKey: "B" }], "501_V1"),
    ).toMatch(/exactly one PLAYER/);
  });

  it("rejects a guest with a blank display name", () => {
    expect(
      rejectSeatRequest([player, { ...guest, displayName: "   " }], "501_V1"),
    ).toMatch(/name/i);
  });

  it("allows two guests with the same display name", () => {
    expect(
      rejectSeatRequest([player, guest, { ...guest, sideKey: "C" }], "501_V1"),
    ).toBeNull();
  });

  it("rejects an empty seat list", () => {
    expect(rejectSeatRequest([], "501_V1")).toMatch(/between 1 and 4/);
  });

  it("rejects more than four seats", () => {
    expect(
      rejectSeatRequest(
        [
          player,
          { ...guest, sideKey: "B" },
          { ...guest, sideKey: "C" },
          { ...guest, sideKey: "D" },
          { ...guest, sideKey: "E" },
        ],
        "501_V1",
      ),
    ).toMatch(/between 1 and 4/);
  });

  it("rejects two seats sharing one side, because 2v2 is not implemented", () => {
    expect(
      rejectSeatRequest([player, { ...guest, sideKey: "A" }], "501_V1"),
    ).toMatch(/one seat per side/);
  });

  it("rejects a second seat for a ruleset other than 501_V1", () => {
    expect(rejectSeatRequest([player, guest], "SOME_OTHER_RULESET_V1")).toMatch(
      /supports at most 1 seat/,
    );
  });

  it("accepts a lone PLAYER for a ruleset without a seat floor", () => {
    expect(rejectSeatRequest([player], "501_V1")).toBeNull();
  });

  it("accepts a lone player seat for any ruleset", () => {
    expect(rejectSeatRequest([player], "BOBS27_V1")).toBeNull();
  });
});

describe("rejectSeatRequest with the seven new rulesets", () => {
  const twoPlayers = [
    { participantTypeKey: "PLAYER" as const, sideKey: "A", displayName: "Me" },
    {
      participantTypeKey: "GUEST" as const,
      sideKey: "B",
      displayName: "Guest",
    },
  ];
  const threePlayers = [
    ...twoPlayers,
    {
      participantTypeKey: "GUEST" as const,
      sideKey: "C",
      displayName: "Guest 2",
    },
  ];

  it.each([
    "BOBS27_V1",
    "121_V1",
    "AROUND_THE_CLOCK_V1",
    "AROUND_THE_CLOCK_V2",
    "AROUND_THE_CLOCK_V5",
    "TUOD_V1",
    "SHANGHAI_V1",
    "SHANGHAI_V2",
    "SHANGHAI_V3",
    "SHANGHAI_V4",
    "SCORE_TRAINING_V1",
    "SCORE_TRAINING_V2",
    "SINGLES_V1",
    "SINGLES_V3",
    "SINGLES_V4",
    "DOUBLES_TRAINING_V1",
  ])("accepts exactly 2 seats for %s", (rulesetVersionKey) => {
    expect(rejectSeatRequest(twoPlayers, rulesetVersionKey)).toBeNull();
  });

  it.each([
    "BOBS27_V1",
    "121_V1",
    "AROUND_THE_CLOCK_V1",
    "AROUND_THE_CLOCK_V2",
    "AROUND_THE_CLOCK_V5",
    "TUOD_V1",
    "SHANGHAI_V1",
    "SHANGHAI_V2",
    "SHANGHAI_V3",
    "SHANGHAI_V4",
    "SCORE_TRAINING_V1",
    "SCORE_TRAINING_V2",
    "SINGLES_V1",
    "SINGLES_V3",
    "SINGLES_V4",
    "DOUBLES_TRAINING_V1",
  ])("rejects a 3rd seat for %s", (rulesetVersionKey) => {
    expect(rejectSeatRequest(threePlayers, rulesetVersionKey)).toContain(
      "supports at most 2 seat",
    );
  });

  it("still rejects a 2nd seat for a ruleset not in SEAT_CAPS", () => {
    expect(rejectSeatRequest(twoPlayers, "SOME_FUTURE_RULESET_V1")).toContain(
      "supports at most 1 seat",
    );
  });

  it("still accepts 4 seats for 501", () => {
    const four = [
      ...twoPlayers,
      {
        participantTypeKey: "GUEST" as const,
        sideKey: "C",
        displayName: "Guest 2",
      },
      {
        participantTypeKey: "GUEST" as const,
        sideKey: "D",
        displayName: "Guest 3",
      },
    ];
    expect(rejectSeatRequest(four, "501_V1")).toBeNull();
  });

  it("admits four seats on 501_V2, matching 501_V1", () => {
    const four = [
      player,
      { participantTypeKey: "GUEST" as const, sideKey: "B", displayName: "G1" },
      { participantTypeKey: "GUEST" as const, sideKey: "C", displayName: "G2" },
      { participantTypeKey: "GUEST" as const, sideKey: "D", displayName: "G3" },
    ];
    expect(rejectSeatRequest(four, "501_V2")).toBeNull();
  });
});

describe("rejectSeatRequest for 121_V2", () => {
  it("rejects a second seat, so ROUNDS/MINUTES never run as a duel", () => {
    expect(rejectSeatRequest([player, guest], "121_V2")).toBe(
      "121_V2 supports at most 1 seat.",
    );
  });

  it("seats a 121_V3 duel against a guest or a DartBot, but no third seat", () => {
    expect(rejectSeatRequest([player, guest], "121_V3")).toBeNull();
    expect(rejectSeatRequest([player, bot], "121_V3")).toBeNull();
    const third = { ...guest, sideKey: "C" };
    expect(rejectSeatRequest([player, guest, third], "121_V3")).toBe(
      "121_V3 supports at most 2 seats.",
    );
  });

  it("still seats a 121_V1 duel", () => {
    expect(rejectSeatRequest([player, guest], "121_V1")).toBeNull();
  });
});

describe("rejectSeatRequest with a DARTBOT seat", () => {
  it("accepts a DARTBOT seat for a ruleset RULESET_DARTBOT admits", () => {
    expect(rejectSeatRequest([player, bot], "BOBS27_V1")).toBeNull();
  });

  it("rejects a DARTBOT seat for a ruleset RULESET_DARTBOT does not admit", () => {
    expect(rejectSeatRequest([player, bot], "121_V2")).toMatch(
      /does not support a DartBot opponent/,
    );
  });

  it.each(["SHANGHAI_V2", "SHANGHAI_V3", "SHANGHAI_V4"])(
    "accepts a DARTBOT seat for %s, now that it's wired (D259)",
    (rulesetVersionKey) => {
      expect(rejectSeatRequest([player, bot], rulesetVersionKey)).toBeNull();
    },
  );

  it("accepts a DARTBOT seat for Singles Training V3, now that it's wired (#290)", () => {
    expect(rejectSeatRequest([player, bot], "SINGLES_V3")).toBeNull();
  });

  it("accepts a DARTBOT seat for Singles Training V4", () => {
    expect(rejectSeatRequest([player, bot], "SINGLES_V4")).toBeNull();
  });

  it("keeps Singles Training V5 solo", () => {
    expect(rejectSeatRequest([player], "SINGLES_V5")).toBeNull();
    expect(rejectSeatRequest([player, guest], "SINGLES_V5")).toContain(
      "supports at most 1 seat",
    );
  });

  it("counts a DARTBOT seat toward the ruleset's own SEAT_CAPS entry", () => {
    const threeSeats = [player, bot, { ...guest, sideKey: "C" }];
    expect(rejectSeatRequest(threeSeats, "BOBS27_V1")).toContain(
      "supports at most 2 seat",
    );
  });
});

describe("rejectSeatRequest for Bob's 27 V2", () => {
  it("accepts two seats", () => {
    expect(rejectSeatRequest([player, guest], "BOBS27_V2")).toBeNull();
  });

  it("refuses a third seat", () => {
    expect(
      rejectSeatRequest(
        [player, guest, { ...guest, sideKey: "C" }],
        "BOBS27_V2",
      ),
    ).toContain("supports at most 2 seats");
  });
});

describe("rejectSeatRequest for Bob's 27 V3", () => {
  it("is solo: one seat passes, a guest or DartBot does not", () => {
    expect(rejectSeatRequest([player], "BOBS27_V3")).toBeNull();
    expect(rejectSeatRequest([player, guest], "BOBS27_V3")).toContain(
      "supports at most 1 seat",
    );
    expect(rejectSeatRequest([player, bot], "BOBS27_V3")).toContain(
      "does not support a DartBot",
    );
  });
});

describe("rejectSeatRequest for Tactics", () => {
  it("accepts two seats under V2", () => {
    expect(rejectSeatRequest([player, guest], "TACTICS_V2")).toBeNull();
  });

  it("refuses a third seat under V2", () => {
    expect(
      rejectSeatRequest(
        [player, guest, { ...guest, sideKey: "C" }],
        "TACTICS_V2",
      ),
    ).toContain("supports at most 2 seats");
  });

  it("still refuses a second seat under V1", () => {
    expect(rejectSeatRequest([player, guest], "TACTICS_V1")).toContain(
      "supports at most 1 seat",
    );
  });
});

describe("rejectSeatRequest for Cricket", () => {
  it("accepts two seats under V2", () => {
    expect(rejectSeatRequest([player, guest], "CRICKET_V2")).toBeNull();
  });

  it("refuses a third seat under V2", () => {
    expect(
      rejectSeatRequest(
        [player, guest, { ...guest, sideKey: "C" }],
        "CRICKET_V2",
      ),
    ).toContain("supports at most 2 seats");
  });

  it("still refuses a second seat under V1", () => {
    expect(rejectSeatRequest([player, guest], "CRICKET_V1")).toContain(
      "supports at most 1 seat",
    );
  });

  it.each(["CRICKET_V3", "TACTICS_V3"] as const)(
    "refuses a second seat against the clock (%s)",
    (key) => {
      expect(rejectSeatRequest([player], key)).toBeNull();
      expect(rejectSeatRequest([player, guest], key)).toContain(
        "supports at most 1 seat",
      );
    },
  );
});

describe("composeSeatFacts", () => {
  it("projects the persisted seat plan into snapshot seats, in order", () => {
    expect(
      composeSeatFacts([
        {
          participantId: "id-a",
          participantTypeId: 1,
          playerId: "player-1",
          displayName: "Levi",
          sideKey: "A",
        },
        {
          participantId: "id-b",
          participantTypeId: 2,
          playerId: null,
          displayName: "Dad",
          sideKey: "B",
        },
      ]),
    ).toEqual([
      {
        participantRef: "id-a",
        displayName: "Levi",
        sideKey: "A",
        participantTypeKey: "PLAYER",
      },
      {
        participantRef: "id-b",
        displayName: "Dad",
        sideKey: "B",
        participantTypeKey: "GUEST",
      },
    ]);
  });

  it("projects a DARTBOT seat's level/seed/levelSource into the snapshot seat", () => {
    expect(
      composeSeatFacts([
        {
          participantId: "id-a",
          participantTypeId: 1,
          playerId: "player-1",
          displayName: "Levi",
          sideKey: "A",
        },
        {
          participantId: "id-b",
          participantTypeId: 3,
          playerId: null,
          displayName: "DartBot",
          sideKey: "B",
          dartbot: { level: 8, seed: 424242, levelSource: "MANUAL" },
        },
      ]),
    ).toEqual([
      {
        participantRef: "id-a",
        displayName: "Levi",
        sideKey: "A",
        participantTypeKey: "PLAYER",
      },
      {
        participantRef: "id-b",
        displayName: "DartBot",
        sideKey: "B",
        participantTypeKey: "DARTBOT",
        dartbot: { level: 8, seed: 424242, levelSource: "MANUAL" },
      },
    ]);
  });

  it("throws when a DARTBOT-typed seat's dartbot payload is unexpectedly absent", () => {
    expect(() =>
      composeSeatFacts([
        {
          participantId: "id-b",
          participantTypeId: 3,
          playerId: null,
          displayName: "DartBot",
          sideKey: "B",
        },
      ]),
    ).toThrow();
  });
});

describe("rejectSeatRequest for Around the Clock V3", () => {
  const solo = {
    participantTypeKey: "PLAYER" as const,
    sideKey: "A",
    displayName: "Me",
  };
  const guest = {
    participantTypeKey: "GUEST" as const,
    sideKey: "B",
    displayName: "Guest",
  };

  it("accepts one seat", () => {
    expect(rejectSeatRequest([solo], "AROUND_THE_CLOCK_V3")).toBeNull();
  });

  it("accepts a second seat", () => {
    expect(rejectSeatRequest([solo, guest], "AROUND_THE_CLOCK_V3")).toBeNull();
  });

  it("refuses a third seat", () => {
    const third = { ...guest, sideKey: "C" };
    expect(
      rejectSeatRequest([solo, guest, third], "AROUND_THE_CLOCK_V3"),
    ).toContain("supports at most 2 seats");
  });
});

describe("rejectSeatRequest for Baseball", () => {
  const solo = {
    participantTypeKey: "PLAYER" as const,
    sideKey: "A",
    displayName: "Levi",
  };
  const guest = {
    participantTypeKey: "GUEST" as const,
    sideKey: "B",
    displayName: "Guest",
  };

  it("accepts one or two seats", () => {
    expect(rejectSeatRequest([solo], "BASEBALL_V1")).toBeNull();
    expect(rejectSeatRequest([solo, guest], "BASEBALL_V1")).toBeNull();
  });

  it("refuses a third seat", () => {
    expect(
      rejectSeatRequest(
        [solo, guest, { ...guest, sideKey: "C" }],
        "BASEBALL_V1",
      ),
    ).toContain("supports at most 2 seats");
  });
});

describe("rejectSeatRequest — BASEBALL_V2", () => {
  it("seats one player: the timed session is solo", () => {
    const seat = (sideKey: string) => ({
      participantTypeKey: "PLAYER" as const,
      sideKey,
      displayName: `Seat ${sideKey}`,
    });
    expect(rejectSeatRequest([seat("A")], "BASEBALL_V2")).toBeNull();
    expect(
      rejectSeatRequest(
        [seat("A"), { ...seat("B"), participantTypeKey: "GUEST" }],
        "BASEBALL_V2",
      ),
    ).toContain("supports at most 1 seat");
  });
});

describe("rejectSeatRequest — KILLER_V1", () => {
  const seat = (sideKey: string) => ({
    participantTypeKey: "GUEST" as const,
    sideKey,
    displayName: `Seat ${sideKey}`,
  });

  it("accepts two seats and refuses a third", () => {
    const owner = { ...seat("A"), participantTypeKey: "PLAYER" as const };
    expect(rejectSeatRequest([owner, seat("B")], "KILLER_V1")).toBeNull();
    expect(
      rejectSeatRequest([owner, seat("B"), seat("C")], "KILLER_V1"),
    ).toContain("supports at most 2 seats");
  });
});

describe("rejectSeatRequest — ACE_V1", () => {
  const seat = (sideKey: string) => ({
    participantTypeKey: "GUEST" as const,
    sideKey,
    displayName: `Seat ${sideKey}`,
  });
  const owner = { ...seat("A"), participantTypeKey: "PLAYER" as const };

  it("needs at least two seats", () => {
    expect(rejectSeatRequest([owner], "ACE_V1")).toBe(
      "ACE_V1 needs at least 2 seats.",
    );
  });

  it("accepts two to four seats", () => {
    expect(rejectSeatRequest([owner, seat("B")], "ACE_V1")).toBeNull();
    expect(
      rejectSeatRequest([owner, seat("B"), seat("C"), seat("D")], "ACE_V1"),
    ).toBeNull();
  });
});

describe("rejectSeatRequest — FIVES_V1", () => {
  const seat = (sideKey: string) => ({
    participantTypeKey: "GUEST" as const,
    sideKey,
    displayName: `Seat ${sideKey}`,
  });
  const owner = { ...seat("A"), participantTypeKey: "PLAYER" as const };

  it("needs at least two seats", () => {
    expect(rejectSeatRequest(undefined, "FIVES_V1")).toBe(
      "FIVES_V1 needs at least 2 seats.",
    );
    expect(rejectSeatRequest([owner], "FIVES_V1")).toBe(
      "FIVES_V1 needs at least 2 seats.",
    );
  });

  it("accepts two to four seats; a fifth is over the session maximum", () => {
    expect(rejectSeatRequest([owner, seat("B")], "FIVES_V1")).toBeNull();
    expect(
      rejectSeatRequest([owner, seat("B"), seat("C"), seat("D")], "FIVES_V1"),
    ).toBeNull();
    expect(
      rejectSeatRequest(
        [owner, seat("B"), seat("C"), seat("D"), seat("E")],
        "FIVES_V1",
      ),
    ).toBe("A session needs between 1 and 4 seats.");
  });
});

describe("rejectSeatRequest — GOTCHA_V1", () => {
  const seat = (sideKey: string) => ({
    participantTypeKey: "GUEST" as const,
    sideKey,
    displayName: `Seat ${sideKey}`,
  });
  const owner = { ...seat("A"), participantTypeKey: "PLAYER" as const };

  it("needs at least two seats and takes up to four", () => {
    expect(rejectSeatRequest([owner], "GOTCHA_V1")).toBe(
      "GOTCHA_V1 needs at least 2 seats.",
    );
    expect(rejectSeatRequest([owner, seat("B")], "GOTCHA_V1")).toBeNull();
    expect(
      rejectSeatRequest([owner, seat("B"), seat("C"), seat("D")], "GOTCHA_V1"),
    ).toBeNull();
  });
});

describe("rejectSeatRequest — OVERS_V1", () => {
  const seat = (sideKey: string) => ({
    participantTypeKey: "GUEST" as const,
    sideKey,
    displayName: `Seat ${sideKey}`,
  });
  const owner = { ...seat("A"), participantTypeKey: "PLAYER" as const };

  it("needs at least two seats and takes up to four", () => {
    expect(rejectSeatRequest([owner], "OVERS_V1")).toBe(
      "OVERS_V1 needs at least 2 seats.",
    );
    expect(rejectSeatRequest([owner, seat("B")], "OVERS_V1")).toBeNull();
    expect(
      rejectSeatRequest([owner, seat("B"), seat("C"), seat("D")], "OVERS_V1"),
    ).toBeNull();
  });
});

describe("rejectSeatRequest — KNOCKOUT_V1", () => {
  const seat = (sideKey: string) => ({
    participantTypeKey: "GUEST" as const,
    sideKey,
    displayName: `Seat ${sideKey}`,
  });
  const owner = { ...seat("A"), participantTypeKey: "PLAYER" as const };

  it("needs at least three seats and takes up to four", () => {
    expect(rejectSeatRequest([owner, seat("B")], "KNOCKOUT_V1")).toBe(
      "KNOCKOUT_V1 needs at least 3 seats.",
    );
    expect(
      rejectSeatRequest([owner, seat("B"), seat("C")], "KNOCKOUT_V1"),
    ).toBeNull();
    expect(
      rejectSeatRequest(
        [owner, seat("B"), seat("C"), seat("D")],
        "KNOCKOUT_V1",
      ),
    ).toBeNull();
  });
});

describe("rejectSeatRequest — HIGH_AND_LOW_V1", () => {
  const seat = (sideKey: string) => ({
    participantTypeKey: "GUEST" as const,
    sideKey,
    displayName: `Seat ${sideKey}`,
  });
  const owner = { ...seat("A"), participantTypeKey: "PLAYER" as const };

  it("needs at least two seats and takes up to four", () => {
    expect(rejectSeatRequest([owner], "HIGH_AND_LOW_V1")).toBe(
      "HIGH_AND_LOW_V1 needs at least 2 seats.",
    );
    expect(rejectSeatRequest([owner, seat("B")], "HIGH_AND_LOW_V1")).toBeNull();
    expect(
      rejectSeatRequest(
        [owner, seat("B"), seat("C"), seat("D")],
        "HIGH_AND_LOW_V1",
      ),
    ).toBeNull();
  });
});

describe("rejectSeatRequest — SHOOT_OUT_V1", () => {
  const seat = (sideKey: string) => ({
    participantTypeKey: "GUEST" as const,
    sideKey,
    displayName: `Seat ${sideKey}`,
  });
  const owner = { ...seat("A"), participantTypeKey: "PLAYER" as const };

  it("needs at least two seats and takes up to four", () => {
    expect(rejectSeatRequest([owner], "SHOOT_OUT_V1")).toBe(
      "SHOOT_OUT_V1 needs at least 2 seats.",
    );
    expect(rejectSeatRequest([owner, seat("B")], "SHOOT_OUT_V1")).toBeNull();
    expect(
      rejectSeatRequest(
        [owner, seat("B"), seat("C"), seat("D")],
        "SHOOT_OUT_V1",
      ),
    ).toBeNull();
  });
});

describe("rejectSeatRequest — SCRAM_V1", () => {
  const seat = (sideKey: string) => ({
    participantTypeKey: "GUEST" as const,
    sideKey,
    displayName: `Seat ${sideKey}`,
  });
  const owner = { ...seat("A"), participantTypeKey: "PLAYER" as const };

  it("takes exactly two seats", () => {
    expect(rejectSeatRequest([owner], "SCRAM_V1")).toBe(
      "SCRAM_V1 needs at least 2 seats.",
    );
    expect(rejectSeatRequest([owner, seat("B")], "SCRAM_V1")).toBeNull();
    expect(
      rejectSeatRequest([owner, seat("B"), seat("C")], "SCRAM_V1"),
    ).not.toBeNull();
  });
});

describe("rejectSeatRequest — STEEPLECHASE_V1", () => {
  const seat = (sideKey: string) => ({
    participantTypeKey: "GUEST" as const,
    sideKey,
    displayName: `Seat ${sideKey}`,
  });
  const owner = { ...seat("A"), participantTypeKey: "PLAYER" as const };

  it("needs at least two seats and takes up to four", () => {
    expect(rejectSeatRequest([owner], "STEEPLECHASE_V1")).toBe(
      "STEEPLECHASE_V1 needs at least 2 seats.",
    );
    expect(rejectSeatRequest([owner, seat("B")], "STEEPLECHASE_V1")).toBeNull();
    expect(
      rejectSeatRequest(
        [owner, seat("B"), seat("C"), seat("D")],
        "STEEPLECHASE_V1",
      ),
    ).toBeNull();
  });
});

describe("rejectSeatRequest — MULLIGAN_V1", () => {
  const seat = (sideKey: string) => ({
    participantTypeKey: "GUEST" as const,
    sideKey,
    displayName: `Seat ${sideKey}`,
  });
  const owner = { ...seat("A"), participantTypeKey: "PLAYER" as const };

  it("needs at least two seats and takes up to four", () => {
    expect(rejectSeatRequest([owner], "MULLIGAN_V1")).toBe(
      "MULLIGAN_V1 needs at least 2 seats.",
    );
    expect(rejectSeatRequest([owner, seat("B")], "MULLIGAN_V1")).toBeNull();
    expect(
      rejectSeatRequest(
        [owner, seat("B"), seat("C"), seat("D")],
        "MULLIGAN_V1",
      ),
    ).toBeNull();
  });
});

describe("rejectSeatRequest — BINGO_DARTS_V1", () => {
  const seat = (sideKey: string) => ({
    participantTypeKey: "GUEST" as const,
    sideKey,
    displayName: `Seat ${sideKey}`,
  });
  const owner = { ...seat("A"), participantTypeKey: "PLAYER" as const };

  it("needs at least two seats and takes up to four", () => {
    expect(rejectSeatRequest([owner], "BINGO_DARTS_V1")).toBe(
      "BINGO_DARTS_V1 needs at least 2 seats.",
    );
    expect(rejectSeatRequest([owner, seat("B")], "BINGO_DARTS_V1")).toBeNull();
    expect(
      rejectSeatRequest(
        [owner, seat("B"), seat("C"), seat("D")],
        "BINGO_DARTS_V1",
      ),
    ).toBeNull();
  });
});

describe("rejectSeatRequest — SHOVE_HAPENNY_V1", () => {
  const seat = (sideKey: string) => ({
    participantTypeKey: "GUEST" as const,
    sideKey,
    displayName: `Seat ${sideKey}`,
  });
  const owner = { ...seat("A"), participantTypeKey: "PLAYER" as const };

  it("needs exactly two seats", () => {
    expect(rejectSeatRequest([owner], "SHOVE_HAPENNY_V1")).toBe(
      "SHOVE_HAPENNY_V1 needs at least 2 seats.",
    );
    expect(
      rejectSeatRequest([owner, seat("B")], "SHOVE_HAPENNY_V1"),
    ).toBeNull();
    expect(
      rejectSeatRequest([owner, seat("B"), seat("C")], "SHOVE_HAPENNY_V1"),
    ).toBe("SHOVE_HAPENNY_V1 supports at most 2 seats.");
  });
});

describe("rejectSeatRequest — NOUGHTS_AND_CROSSES_V1", () => {
  const seat = (sideKey: string) => ({
    participantTypeKey: "GUEST" as const,
    sideKey,
    displayName: `Seat ${sideKey}`,
  });
  const owner = { ...seat("A"), participantTypeKey: "PLAYER" as const };

  it("needs exactly two seats", () => {
    expect(rejectSeatRequest([owner], "NOUGHTS_AND_CROSSES_V1")).toBe(
      "NOUGHTS_AND_CROSSES_V1 needs at least 2 seats.",
    );
    expect(
      rejectSeatRequest([owner, seat("B")], "NOUGHTS_AND_CROSSES_V1"),
    ).toBeNull();
    expect(
      rejectSeatRequest(
        [owner, seat("B"), seat("C")],
        "NOUGHTS_AND_CROSSES_V1",
      ),
    ).toBe("NOUGHTS_AND_CROSSES_V1 supports at most 2 seats.");
  });
});

describe("rejectSeatRequest — BOWLS_DARTS_V1", () => {
  const seat = (sideKey: string) => ({
    participantTypeKey: "GUEST" as const,
    sideKey,
    displayName: `Seat ${sideKey}`,
  });
  const owner = { ...seat("A"), participantTypeKey: "PLAYER" as const };

  it("needs exactly two seats", () => {
    expect(rejectSeatRequest([owner], "BOWLS_DARTS_V1")).toBe(
      "BOWLS_DARTS_V1 needs at least 2 seats.",
    );
    expect(rejectSeatRequest([owner, seat("B")], "BOWLS_DARTS_V1")).toBeNull();
    expect(
      rejectSeatRequest([owner, seat("B"), seat("C")], "BOWLS_DARTS_V1"),
    ).toBe("BOWLS_DARTS_V1 supports at most 2 seats.");
  });
});

describe("rejectSeatRequest — LAWN_DARTS_V1", () => {
  const seat = (sideKey: string) => ({
    participantTypeKey: "GUEST" as const,
    sideKey,
    displayName: `Seat ${sideKey}`,
  });
  const owner = { ...seat("A"), participantTypeKey: "PLAYER" as const };

  it("needs exactly two seats", () => {
    expect(rejectSeatRequest([owner], "LAWN_DARTS_V1")).toBe(
      "LAWN_DARTS_V1 needs at least 2 seats.",
    );
    expect(rejectSeatRequest([owner, seat("B")], "LAWN_DARTS_V1")).toBeNull();
    expect(
      rejectSeatRequest([owner, seat("B"), seat("C")], "LAWN_DARTS_V1"),
    ).toBe("LAWN_DARTS_V1 supports at most 2 seats.");
  });
});

describe("rejectSeatRequest — SNOOKER_DARTS_V1", () => {
  const seat = (sideKey: string) => ({
    participantTypeKey: "GUEST" as const,
    sideKey,
    displayName: `Seat ${sideKey}`,
  });
  const owner = { ...seat("A"), participantTypeKey: "PLAYER" as const };

  it("needs exactly two seats", () => {
    expect(rejectSeatRequest([owner], "SNOOKER_DARTS_V1")).toBe(
      "SNOOKER_DARTS_V1 needs at least 2 seats.",
    );
    expect(
      rejectSeatRequest([owner, seat("B")], "SNOOKER_DARTS_V1"),
    ).toBeNull();
    expect(
      rejectSeatRequest([owner, seat("B"), seat("C")], "SNOOKER_DARTS_V1"),
    ).toBe("SNOOKER_DARTS_V1 supports at most 2 seats.");
  });
});

describe("rejectSeatRequest — BATTLESHIP_DARTS_V1", () => {
  const seat = (sideKey: string) => ({
    participantTypeKey: "GUEST" as const,
    sideKey,
    displayName: `Seat ${sideKey}`,
  });
  const owner = { ...seat("A"), participantTypeKey: "PLAYER" as const };

  it("needs exactly two seats", () => {
    expect(rejectSeatRequest([owner], "BATTLESHIP_DARTS_V1")).toBe(
      "BATTLESHIP_DARTS_V1 needs at least 2 seats.",
    );
    expect(
      rejectSeatRequest([owner, seat("B")], "BATTLESHIP_DARTS_V1"),
    ).toBeNull();
    expect(
      rejectSeatRequest([owner, seat("B"), seat("C")], "BATTLESHIP_DARTS_V1"),
    ).toBe("BATTLESHIP_DARTS_V1 supports at most 2 seats.");
  });
});

describe("rejectSeatRequest — NEIGHBOURS_V1", () => {
  const seat = (sideKey: string) => ({
    participantTypeKey: "GUEST" as const,
    sideKey,
    displayName: `Seat ${sideKey}`,
  });
  const owner = { ...seat("A"), participantTypeKey: "PLAYER" as const };

  it("seats one to four", () => {
    expect(rejectSeatRequest([owner], "NEIGHBOURS_V1")).toBeNull();
    const four = [owner, seat("B"), seat("C"), seat("D")];
    expect(rejectSeatRequest(four, "NEIGHBOURS_V1")).toBeNull();
    expect(rejectSeatRequest([...four, seat("E")], "NEIGHBOURS_V1")).toBe(
      "A session needs between 1 and 4 seats.",
    );
  });
});

describe("rejectSeatRequest — TENNIS_DARTS_V1", () => {
  const seat = (sideKey: string) => ({
    participantTypeKey: "GUEST" as const,
    sideKey,
    displayName: `Seat ${sideKey}`,
  });
  const owner = { ...seat("A"), participantTypeKey: "PLAYER" as const };

  it("needs exactly two seats", () => {
    expect(rejectSeatRequest([owner], "TENNIS_DARTS_V1")).toBe(
      "TENNIS_DARTS_V1 needs at least 2 seats.",
    );
    expect(rejectSeatRequest([owner, seat("B")], "TENNIS_DARTS_V1")).toBeNull();
    expect(
      rejectSeatRequest([owner, seat("B"), seat("C")], "TENNIS_DARTS_V1"),
    ).toBe("TENNIS_DARTS_V1 supports at most 2 seats.");
  });
});

describe("rejectSeatRequest — ACES_V1", () => {
  const seat = (sideKey: string) => ({
    participantTypeKey: "GUEST" as const,
    sideKey,
    displayName: `Seat ${sideKey}`,
  });
  const owner = { ...seat("A"), participantTypeKey: "PLAYER" as const };

  it("needs exactly two seats", () => {
    expect(rejectSeatRequest([owner], "ACES_V1")).toBe(
      "ACES_V1 needs at least 2 seats.",
    );
    expect(rejectSeatRequest([owner, seat("B")], "ACES_V1")).toBeNull();
    expect(rejectSeatRequest([owner, seat("B"), seat("C")], "ACES_V1")).toBe(
      "ACES_V1 supports at most 2 seats.",
    );
  });
});

describe("rejectSeatRequest — BLACKJACK_DARTS_V1", () => {
  const seat = (sideKey: string) => ({
    participantTypeKey: "GUEST" as const,
    sideKey,
    displayName: `Seat ${sideKey}`,
  });
  const owner = { ...seat("A"), participantTypeKey: "PLAYER" as const };

  it("needs at least two seats and takes up to four", () => {
    expect(rejectSeatRequest([owner], "BLACKJACK_DARTS_V1")).toBe(
      "BLACKJACK_DARTS_V1 needs at least 2 seats.",
    );
    expect(
      rejectSeatRequest([owner, seat("B")], "BLACKJACK_DARTS_V1"),
    ).toBeNull();
    expect(
      rejectSeatRequest(
        [owner, seat("B"), seat("C"), seat("D")],
        "BLACKJACK_DARTS_V1",
      ),
    ).toBeNull();
  });
});

describe("rejectSeatRequest — POKER_DARTS_V1", () => {
  const seat = (sideKey: string) => ({
    participantTypeKey: "GUEST" as const,
    sideKey,
    displayName: `Seat ${sideKey}`,
  });
  const owner = { ...seat("A"), participantTypeKey: "PLAYER" as const };

  it("needs at least two seats and takes up to four", () => {
    expect(rejectSeatRequest([owner], "POKER_DARTS_V1")).toBe(
      "POKER_DARTS_V1 needs at least 2 seats.",
    );
    expect(rejectSeatRequest([owner, seat("B")], "POKER_DARTS_V1")).toBeNull();
    expect(
      rejectSeatRequest(
        [owner, seat("B"), seat("C"), seat("D")],
        "POKER_DARTS_V1",
      ),
    ).toBeNull();
  });
});

describe("rejectSeatRequest — INDY_500_V1", () => {
  const seat = (sideKey: string) => ({
    participantTypeKey: "GUEST" as const,
    sideKey,
    displayName: `Seat ${sideKey}`,
  });
  const owner = { ...seat("A"), participantTypeKey: "PLAYER" as const };

  it("needs at least two seats and takes up to four", () => {
    expect(rejectSeatRequest([owner], "INDY_500_V1")).toBe(
      "INDY_500_V1 needs at least 2 seats.",
    );
    expect(
      rejectSeatRequest(
        [owner, seat("B"), seat("C"), seat("D")],
        "INDY_500_V1",
      ),
    ).toBeNull();
  });
});

describe("rejectSeatRequest — CASTLE_V1", () => {
  const seat = (sideKey: string) => ({
    participantTypeKey: "GUEST" as const,
    sideKey,
    displayName: `Seat ${sideKey}`,
  });
  const owner = { ...seat("A"), participantTypeKey: "PLAYER" as const };

  it("needs at least two seats and takes up to four", () => {
    expect(rejectSeatRequest([owner], "CASTLE_V1")).toBe(
      "CASTLE_V1 needs at least 2 seats.",
    );
    expect(
      rejectSeatRequest([owner, seat("B"), seat("C"), seat("D")], "CASTLE_V1"),
    ).toBeNull();
  });
});

describe("rejectSeatRequest — ENGLISH_CRICKET_V1", () => {
  const seat = (sideKey: string) => ({
    participantTypeKey: "GUEST" as const,
    sideKey,
    displayName: `Seat ${sideKey}`,
  });
  const owner = { ...seat("A"), participantTypeKey: "PLAYER" as const };

  it("takes exactly two seats", () => {
    expect(rejectSeatRequest([owner], "ENGLISH_CRICKET_V1")).toBe(
      "ENGLISH_CRICKET_V1 needs at least 2 seats.",
    );
    expect(
      rejectSeatRequest([owner, seat("B")], "ENGLISH_CRICKET_V1"),
    ).toBeNull();
    expect(
      rejectSeatRequest([owner, seat("B"), seat("C")], "ENGLISH_CRICKET_V1"),
    ).not.toBeNull();
  });
});

describe("rejectSeatRequest — HARE_AND_HOUNDS_V1", () => {
  const seat = (sideKey: string) => ({
    participantTypeKey: "GUEST" as const,
    sideKey,
    displayName: `Seat ${sideKey}`,
  });
  const owner = { ...seat("A"), participantTypeKey: "PLAYER" as const };

  it("takes exactly two seats", () => {
    expect(rejectSeatRequest([owner], "HARE_AND_HOUNDS_V1")).toBe(
      "HARE_AND_HOUNDS_V1 needs at least 2 seats.",
    );
    expect(
      rejectSeatRequest([owner, seat("B")], "HARE_AND_HOUNDS_V1"),
    ).toBeNull();
    expect(
      rejectSeatRequest([owner, seat("B"), seat("C")], "HARE_AND_HOUNDS_V1"),
    ).not.toBeNull();
  });
});

describe("rejectSeatRequest — FOOTBALL_DARTS_V1", () => {
  const seat = (sideKey: string) => ({
    participantTypeKey: "GUEST" as const,
    sideKey,
    displayName: `Seat ${sideKey}`,
  });
  const owner = { ...seat("A"), participantTypeKey: "PLAYER" as const };

  it("takes exactly two seats", () => {
    expect(rejectSeatRequest([owner], "FOOTBALL_DARTS_V1")).toBe(
      "FOOTBALL_DARTS_V1 needs at least 2 seats.",
    );
    expect(
      rejectSeatRequest([owner, seat("B")], "FOOTBALL_DARTS_V1"),
    ).toBeNull();
    expect(
      rejectSeatRequest([owner, seat("B"), seat("C")], "FOOTBALL_DARTS_V1"),
    ).not.toBeNull();
  });
});

describe("rejectSeatRequest — WARFARE_V1", () => {
  const seat = (sideKey: string) => ({
    participantTypeKey: "GUEST" as const,
    sideKey,
    displayName: `Seat ${sideKey}`,
  });
  const owner = { ...seat("A"), participantTypeKey: "PLAYER" as const };

  it("takes exactly two seats", () => {
    expect(rejectSeatRequest([owner], "WARFARE_V1")).toBe(
      "WARFARE_V1 needs at least 2 seats.",
    );
    expect(rejectSeatRequest([owner, seat("B")], "WARFARE_V1")).toBeNull();
    expect(
      rejectSeatRequest([owner, seat("B"), seat("C")], "WARFARE_V1"),
    ).not.toBeNull();
  });
});

describe("rejectSeatRequest — GOLD_HUNT_V1", () => {
  const seat = (sideKey: string) => ({
    participantTypeKey: "GUEST" as const,
    sideKey,
    displayName: `Seat ${sideKey}`,
  });
  const owner = { ...seat("A"), participantTypeKey: "PLAYER" as const };

  it("takes exactly two seats", () => {
    expect(rejectSeatRequest([owner], "GOLD_HUNT_V1")).toBe(
      "GOLD_HUNT_V1 needs at least 2 seats.",
    );
    expect(rejectSeatRequest([owner, seat("B")], "GOLD_HUNT_V1")).toBeNull();
    expect(
      rejectSeatRequest([owner, seat("B"), seat("C")], "GOLD_HUNT_V1"),
    ).not.toBeNull();
  });
});

describe("rejectSeatRequest — GOLF_DARTS_V1", () => {
  const seat = (sideKey: string) => ({
    participantTypeKey: "GUEST" as const,
    sideKey,
    displayName: `Seat ${sideKey}`,
  });
  const owner = { ...seat("A"), participantTypeKey: "PLAYER" as const };

  it("takes exactly two seats", () => {
    expect(rejectSeatRequest([owner], "GOLF_DARTS_V1")).toBe(
      "GOLF_DARTS_V1 needs at least 2 seats.",
    );
    expect(rejectSeatRequest([owner, seat("B")], "GOLF_DARTS_V1")).toBeNull();
    expect(
      rejectSeatRequest([owner, seat("B"), seat("C")], "GOLF_DARTS_V1"),
    ).not.toBeNull();
  });
});

describe("rejectSeatRequest — BOWLING_DARTS_V1", () => {
  const seat = (sideKey: string) => ({
    participantTypeKey: "GUEST" as const,
    sideKey,
    displayName: `Seat ${sideKey}`,
  });
  const owner = { ...seat("A"), participantTypeKey: "PLAYER" as const };

  it("takes exactly two seats", () => {
    expect(rejectSeatRequest([owner], "BOWLING_DARTS_V1")).toBe(
      "BOWLING_DARTS_V1 needs at least 2 seats.",
    );
    expect(
      rejectSeatRequest([owner, seat("B")], "BOWLING_DARTS_V1"),
    ).toBeNull();
    expect(
      rejectSeatRequest([owner, seat("B"), seat("C")], "BOWLING_DARTS_V1"),
    ).not.toBeNull();
  });
});

describe("rejectSeatRequest — DOLF_V1", () => {
  const seat = (sideKey: string) => ({
    participantTypeKey: "GUEST" as const,
    sideKey,
    displayName: `Seat ${sideKey}`,
  });
  const owner = { ...seat("A"), participantTypeKey: "PLAYER" as const };

  it("takes exactly two seats", () => {
    expect(rejectSeatRequest([owner], "DOLF_V1")).toBe(
      "DOLF_V1 needs at least 2 seats.",
    );
    expect(rejectSeatRequest([owner, seat("B")], "DOLF_V1")).toBeNull();
    expect(
      rejectSeatRequest([owner, seat("B"), seat("C")], "DOLF_V1"),
    ).not.toBeNull();
  });
});

describe("rejectTimedSeats", () => {
  const speed = { duration_type: "MINUTES", duration_value: 10 };

  it("refuses a second seat in Speed 501", () => {
    expect(rejectTimedSeats("501_V3", speed, [player, guest])).toBe(
      "Speed 501 is a solo game.",
    );
    expect(rejectTimedSeats("501_V3", speed, [player, bot])).not.toBeNull();
  });

  it("admits a solo Speed 501, with or without a seat list", () => {
    expect(rejectTimedSeats("501_V3", speed, [player])).toBeNull();
    expect(rejectTimedSeats("501_V3", speed, undefined)).toBeNull();
  });

  it("refuses a second seat in timed Shanghai, and admits it untimed", () => {
    const untimed = { duration_type: "UNTIMED", duration_value: null };
    expect(rejectTimedSeats("SHANGHAI_V4", speed, [player, guest])).toBe(
      "Timed Shanghai is a solo game.",
    );
    expect(rejectTimedSeats("SHANGHAI_V4", speed, [player])).toBeNull();
    expect(
      rejectTimedSeats("SHANGHAI_V4", untimed, [player, guest]),
    ).toBeNull();
  });

  it("leaves match play and other rulesets alone", () => {
    expect(
      rejectTimedSeats("501_V3", { duration_type: "MATCH" }, [player, guest]),
    ).toBeNull();
    expect(rejectTimedSeats("121_V1", speed, [player, guest])).toBeNull();
  });
});

describe("rejectSeatRequest for Doubles Training V3", () => {
  it("refuses a second seat", () => {
    expect(rejectSeatRequest([player], "DOUBLES_TRAINING_V3")).toBeNull();
    expect(rejectSeatRequest([player, guest], "DOUBLES_TRAINING_V3")).toContain(
      "supports at most 1 seat",
    );
  });
});

describe("rejectSeatRequest for Doubles Training V2", () => {
  it("accepts two seats and refuses a third", () => {
    expect(
      rejectSeatRequest([player, guest], "DOUBLES_TRAINING_V2"),
    ).toBeNull();
    expect(
      rejectSeatRequest(
        [player, guest, { ...guest, sideKey: "C" }],
        "DOUBLES_TRAINING_V2",
      ),
    ).toContain("supports at most 2 seats");
  });
});
