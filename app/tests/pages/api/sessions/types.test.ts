import { describe, expect, it } from "vitest";
import {
  CreateSessionRequest,
  ParticipantInput,
  ParticipantRef,
  SessionActive,
  TurnFact,
} from "@routes/sessions/types";

const config = {
  source: "inline" as const,
  config: { starting_score: 501, legs_to_win: 1, max_darts_per_turn: 3 },
};

const request = {
  gameTypeKey: "X01",
  rulesetVersionKey: "501_V1",
  captureModeKey: "RECREATIONAL",
  inputModeKey: "QUICK_SCORE",
  config,
};

describe("ParticipantInput", () => {
  it("accepts a PLAYER seat with no display name", () => {
    expect(
      ParticipantInput.safeParse({ participantTypeKey: "PLAYER", sideKey: "A" })
        .success,
    ).toBe(true);
  });

  it("accepts a GUEST seat carrying a display name", () => {
    expect(
      ParticipantInput.safeParse({
        participantTypeKey: "GUEST",
        displayName: "Dad",
        sideKey: "B",
      }).success,
    ).toBe(true);
  });

  it("accepts a DARTBOT seat with no displayName", () => {
    expect(
      ParticipantInput.safeParse({
        participantTypeKey: "DARTBOT",
        sideKey: "B",
      }).success,
    ).toBe(true);
  });

  it("accepts a DARTBOT seat carrying a level between 1 and 15", () => {
    expect(
      ParticipantInput.safeParse({
        participantTypeKey: "DARTBOT",
        level: 12,
        sideKey: "B",
      }).success,
    ).toBe(true);
  });

  it("rejects a DARTBOT level below 1", () => {
    expect(
      ParticipantInput.safeParse({
        participantTypeKey: "DARTBOT",
        level: 0,
        sideKey: "B",
      }).success,
    ).toBe(false);
  });

  it("rejects a DARTBOT level above 15", () => {
    expect(
      ParticipantInput.safeParse({
        participantTypeKey: "DARTBOT",
        level: 16,
        sideKey: "B",
      }).success,
    ).toBe(false);
  });

  it("rejects a non-integer DARTBOT level", () => {
    expect(
      ParticipantInput.safeParse({
        participantTypeKey: "DARTBOT",
        level: 8.5,
        sideKey: "B",
      }).success,
    ).toBe(false);
  });

  it("still rejects a participant type outside PLAYER, GUEST and DARTBOT", () => {
    expect(
      ParticipantInput.safeParse({
        participantTypeKey: "GHOST",
        sideKey: "A",
      }).success,
    ).toBe(false);
  });

  it("rejects an empty sideKey, because a seat with no side cannot be paired", () => {
    expect(
      ParticipantInput.safeParse({ participantTypeKey: "PLAYER", sideKey: "" })
        .success,
    ).toBe(false);
  });

  it("rejects a missing sideKey", () => {
    expect(
      ParticipantInput.safeParse({ participantTypeKey: "PLAYER" }).success,
    ).toBe(false);
  });
});

describe("CreateSessionRequest inline config", () => {
  it("accepts a string-keyed config object", () => {
    expect(CreateSessionRequest.safeParse(request).success).toBe(true);
  });

  it("rejects an inline config that is not an object", () => {
    expect(
      CreateSessionRequest.safeParse({
        ...request,
        config: { source: "inline", config: [501] },
      }).success,
    ).toBe(false);
  });
});

describe("CreateSessionRequest participants", () => {
  it("accepts a request with no participants field, preserving the solo shape", () => {
    const parsed = CreateSessionRequest.safeParse(request);
    expect(parsed.success).toBe(true);
    expect(parsed.success && parsed.data.participants).toBeUndefined();
  });

  it("keeps the participants array in the order it was sent, because order is seat order", () => {
    const parsed = CreateSessionRequest.safeParse({
      ...request,
      participants: [
        { participantTypeKey: "PLAYER", sideKey: "A" },
        { participantTypeKey: "GUEST", displayName: "Dad", sideKey: "B" },
      ],
    });
    expect(parsed.success).toBe(true);
    expect(
      parsed.success && parsed.data.participants?.map((p) => p.sideKey),
    ).toEqual(["A", "B"]);
  });

  it("accepts an empty participants array here, leaving the seat-count rule to the service", () => {
    expect(
      CreateSessionRequest.safeParse({ ...request, participants: [] }).success,
    ).toBe(true);
  });

  it("rejects a participants entry that is not a participant", () => {
    expect(
      CreateSessionRequest.safeParse({
        ...request,
        participants: [{ sideKey: "A" }],
      }).success,
    ).toBe(false);
  });
});

describe("ParticipantRef", () => {
  it("accepts a PLAYER/GUEST ref with no dartbot payload", () => {
    expect(
      ParticipantRef.safeParse({
        ref: "p1",
        participantTypeKey: "PLAYER",
        displayName: "Levi",
      }).success,
    ).toBe(true);
  });

  it("accepts a DARTBOT ref carrying its level/seed/levelSource", () => {
    expect(
      ParticipantRef.safeParse({
        ref: "p2",
        participantTypeKey: "DARTBOT",
        displayName: "DartBot",
        dartbot: { level: 8, seed: 123456, levelSource: "MANUAL" },
      }).success,
    ).toBe(true);
  });

  it("rejects a levelSource other than MANUAL", () => {
    expect(
      ParticipantRef.safeParse({
        ref: "p2",
        participantTypeKey: "DARTBOT",
        displayName: "DartBot",
        dartbot: { level: 8, seed: 123456, levelSource: "AUTO" },
      }).success,
    ).toBe(false);
  });
});

describe("SessionActive", () => {
  const gameSession = {
    sessionId: "s1",
    gameTypeKey: "X01",
    gameTypeName: "501",
    captureModeKey: "RECREATIONAL",
    inputModeKey: "QUICK_SCORE",
    rulesetVersionKey: "501_V1",
    isRoutineStep: false,
    progress: {
      detail: "vs Dartbot · Leg 1 · First to 3 · 0–0",
      big: { value: "501", label: "TO GO" },
    },
    startedAt: "2026-09-16T10:00:00.000Z",
  };

  it("accepts a game session with every lookup key present", () => {
    expect(SessionActive.safeParse(gameSession).success).toBe(true);
  });

  it("accepts a training exercise session, whose lookup keys are all NULL", () => {
    expect(
      SessionActive.safeParse({
        ...gameSession,
        gameTypeKey: null,
        gameTypeName: null,
        captureModeKey: null,
        inputModeKey: null,
        rulesetVersionKey: null,
      }).success,
    ).toBe(true);
  });

  it("accepts a null progress and a progress with no big figure", () => {
    expect(
      SessionActive.safeParse({ ...gameSession, progress: null }).success,
    ).toBe(true);
    expect(
      SessionActive.safeParse({
        ...gameSession,
        progress: { detail: "Low → High", big: null },
      }).success,
    ).toBe(true);
  });

  it("rejects a session without the routine flag", () => {
    expect(
      SessionActive.safeParse({ ...gameSession, isRoutineStep: undefined })
        .success,
    ).toBe(false);
  });

  it("still rejects a missing sessionId", () => {
    expect(
      SessionActive.safeParse({ ...gameSession, sessionId: undefined }).success,
    ).toBe(false);
  });
});

describe("TurnFact kept", () => {
  const turn = {
    clientKey: "t1",
    participantRef: "p1",
    sequence: 1,
    totalScore: 45,
    completedAt: null,
    darts: [],
  };

  it("parses a turn without kept as false", () => {
    expect(TurnFact.parse(turn).kept).toBe(false);
  });

  it("keeps an explicit kept true", () => {
    expect(TurnFact.parse({ ...turn, kept: true }).kept).toBe(true);
  });

  it("rejects a non-boolean kept", () => {
    expect(TurnFact.safeParse({ ...turn, kept: "yes" }).success).toBe(false);
  });
});

describe("DartFact declared result", () => {
  const dart = {
    sequence: 1,
    intendedTargetNumber: null,
    intendedZoneKey: null,
    hitTargetNumber: 20,
    hitZoneKey: "TREBLE",
    score: 60,
    locationX: null,
    locationY: null,
  };
  const turnWith = (extra: Record<string, unknown>) =>
    TurnFact.safeParse({
      clientKey: "t1",
      participantRef: "p1",
      sequence: 1,
      totalScore: 60,
      completedAt: null,
      darts: [{ ...dart, ...extra }],
    });

  it("is optional, so a dart from any other game parses unchanged", () => {
    expect(turnWith({}).success).toBe(true);
  });

  it("carries a declared key, or null", () => {
    const parsed = turnWith({ declaredResultKey: "HIT_CRUISER" });
    expect(parsed.success && parsed.data.darts[0].declaredResultKey).toBe(
      "HIT_CRUISER",
    );
    expect(turnWith({ declaredResultKey: null }).success).toBe(true);
    expect(turnWith({ declaredResultKey: 6 }).success).toBe(false);
  });

  it("carries one or two picked board numbers, never none, three or off the board", () => {
    const parsed = turnWith({ picks: [5, 1] });
    expect(parsed.success && parsed.data.darts[0].picks).toEqual([5, 1]);
    expect(turnWith({ picks: [] }).success).toBe(false);
    expect(turnWith({ picks: [1, 2, 3] }).success).toBe(false);
    expect(turnWith({ picks: [21] }).success).toBe(false);
  });
});
