import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@db/client", () => ({ getDb: vi.fn(() => ({})) }));
vi.mock("@repositories/session.repository");

import * as repository from "@repositories/session.repository";
import {
  buildBatchInsertPayload,
  resolveBatchIdMaps,
} from "@services/session/batch-records";
import { resolveBatchStructure } from "@services/session/batch-structure";
import { loadCreateSessionLookups } from "@services/session/create-lookups";
import { resolveCreateSessionRuleset } from "@services/session/create-rules";
import { buildSeatPlan } from "@services/session/seat-plan";
import { validationFailed } from "@services/session/validation-failed";
import type {
  CreateSessionRequestInput,
  EventsBatchRequestInput,
} from "@routes/types";

const DB = {} as never;

const dart = (over: object = {}) => ({
  sequence: 1,
  hitZoneKey: "TREBLE",
  hitTargetNumber: 20,
  score: 60,
  ...over,
});
const turn = (over: object = {}) => ({
  clientKey: "t1",
  participantRef: "p1",
  sequence: 1,
  totalScore: 60,
  darts: [dart()],
  ...over,
});
const batch = (turns: object[], stage: object = {}) =>
  ({
    stages: [
      { clientKey: "s1", stageTypeKey: "LEG", sequence: 1, turns, ...stage },
    ],
  }) as unknown as EventsBatchRequestInput;

const request = (over: object = {}) =>
  ({
    gameTypeKey: "TUOD",
    rulesetVersionKey: "TUOD_V1",
    captureModeKey: "RECREATIONAL",
    inputModeKey: "QUICK_SCORE",
    ...over,
  }) as unknown as CreateSessionRequestInput;

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(repository.findStageTypeIdMap).mockResolvedValue(
    new Map([["LEG", 1]]),
  );
  vi.mocked(repository.findDartZoneIdMap).mockResolvedValue(
    new Map([["TREBLE", 5]]),
  );
});

it("validationFailed carries its reason", () => {
  expect(validationFailed("no")).toEqual({
    ok: false,
    code: "VALIDATION_FAILED",
    details: { reason: "no" },
  });
});

describe("resolveBatchStructure", () => {
  it("gives every stage an id", () => {
    const result = resolveBatchStructure(batch([turn()]), ["p1"]);
    expect(result.ok && [...result.data.keys()]).toEqual(["s1"]);
  });

  it.each([
    ["BATCH_REFERENCE_MISSING", batch([turn({ participantRef: "p9" })])],
    ["BATCH_REFERENCE_MISSING", batch([turn()], { parentClientKey: "gone" })],
    ["BATCH_INCONSISTENT_ORDERING", batch([turn(), turn()])],
    ["BATCH_INCONSISTENT_ORDERING", batch([turn({ sequence: 0 })])],
  ])("refuses with %s (%#)", (code, input) => {
    expect(resolveBatchStructure(input, ["p1"])).toMatchObject({ code });
  });
});

describe("batch records", () => {
  it("resolves the keys a batch names, and reads no lookup it does not need", async () => {
    expect((await resolveBatchIdMaps(DB, batch([turn()]))).ok).toBe(true);
    expect(repository.findDartDeclarationIdMap).not.toHaveBeenCalled();
  });

  it("names the key it does not know", async () => {
    const unknown = batch([turn({ darts: [dart({ hitZoneKey: "MOON" })] })]);
    expect(await resolveBatchIdMaps(DB, unknown)).toMatchObject({
      details: { reason: "unknown dart zone key: MOON" },
    });
  });

  it("numbers a dart's picks from one", () => {
    const { insertStages, insertTurns } = buildBatchInsertPayload(
      batch([turn({ darts: [dart({ picks: [19, 3] })] })]),
      new Map([["s1", "stage-id"]]),
      new Map([["LEG", 1]]),
      new Map([["TREBLE", 5]]),
      new Map(),
    );
    expect(insertStages[0]).toMatchObject({ id: "stage-id", stageTypeId: 1 });
    expect(insertTurns[0].darts[0]).toMatchObject({
      hitZoneId: 5,
      intendedZoneId: null,
      picks: [
        { pickNumber: 1, targetNumber: 19 },
        { pickNumber: 2, targetNumber: 3 },
      ],
    });
  });
});

describe("loadCreateSessionLookups", () => {
  it("blames the request for its own mode, and the server for the rest", async () => {
    expect(
      await loadCreateSessionLookups(DB, "player", request()),
    ).toMatchObject({ details: { reason: "unknown captureModeKey" } });

    vi.mocked(repository.findCaptureModeId).mockResolvedValue(1);
    vi.mocked(repository.findInputModeId).mockResolvedValue(1);
    expect(
      await loadCreateSessionLookups(DB, "player", request()),
    ).toMatchObject({ code: "INTERNAL_ERROR" });
  });
});

describe("resolveCreateSessionRuleset", () => {
  it("refuses a ruleset the game does not have", async () => {
    expect(await resolveCreateSessionRuleset(DB, request())).toMatchObject({
      details: { reason: "unknown gameTypeKey/rulesetVersionKey combination" },
    });
  });
});

describe("buildSeatPlan", () => {
  const lookups = {
    playerParticipantTypeId: 1,
    guestParticipantTypeId: 2,
    dartbotParticipantTypeId: 3,
    displayName: "Levi",
  };

  it("seats the player alone when no one is named", () => {
    expect(buildSeatPlan(request(), "player", lookups)).toMatchObject([
      { playerId: "player", displayName: "Levi", sideKey: "A" },
    ]);
  });

  it("names the player and the bot itself, and trims a guest", () => {
    const participants = [
      { participantTypeKey: "PLAYER", displayName: "Someone else" },
      { participantTypeKey: "DARTBOT", displayName: "HAL" },
      { participantTypeKey: "GUEST", displayName: "  Guest " },
    ];
    const plan = buildSeatPlan(request({ participants }), "player", lookups);
    expect(plan.map(({ displayName }) => displayName)).toEqual([
      "Levi",
      "DartBot",
      "Guest",
    ]);
    expect(plan.map(({ sideKey }) => sideKey)).toEqual(["A", "B", "C"]);
    expect(plan[1].dartbot).toMatchObject({ levelSource: "MANUAL" });
  });
});
