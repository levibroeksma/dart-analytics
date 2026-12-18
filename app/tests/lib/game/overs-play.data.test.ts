import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@client/api/sessions", () => ({
  appendBatch: vi.fn(),
  completeSession: vi.fn(),
  fetchActiveSessions: vi.fn(),
  createSession: vi.fn(),
}));

import {
  appendBatch,
  completeSession,
  createSession,
  fetchActiveSessions,
} from "@client/api/sessions";
import {
  registerEngineFactory,
  resetEngineRegistry,
} from "@modules/game/engine.registry";
import { oversEngineFactory } from "@modules/game/overs.engine.module";
import { oversPlay } from "@lib/game/overs-play.data";
import type { OversPlayContext, OversSnapshot, Seated } from "@lib/types";
import type {
  DartObservation,
  DartZoneKey,
  StageFact,
  TurnFact,
} from "@modules/types";
import { shapeOf, sharedStateKeys } from "../../support/factory-shape";
import { located } from "../../modules/game/support/checkout-observations";
import { singleSlotRecords } from "../../support/single-slot-records";

const SEATS = [
  {
    participantRef: "p1",
    displayName: "You",
    sideKey: "A",
    participantTypeKey: "PLAYER" as const,
  },
  {
    participantRef: "p2",
    displayName: "Guest",
    sideKey: "B",
    participantTypeKey: "GUEST" as const,
  },
];

const SNAPSHOT: Seated<OversSnapshot> = { lives: 3, seats: SEATS };

const ACTIVE_SESSION = {
  sessionId: "s1",
  gameTypeKey: "OVERS",
  gameTypeName: "Overs",
  captureModeKey: "RECREATIONAL",
  inputModeKey: "QUICK_SCORE",
  rulesetVersionKey: "OVERS_V1",
  isRoutineStep: false,
  progress: null,
  startedAt: "now",
} as const;

const STAGE: StageFact = {
  clientKey: "block-1",
  stageTypeKey: "EXERCISE_BLOCK",
  parentClientKey: null,
  sequence: 1,
};

type GameStub = OversPlayContext["$store"]["game"];

function gameStub(overrides: Partial<GameStub> = {}): GameStub {
  return {
    ...singleSlotRecords(),
    get seats() {
      return this.configSnapshot?.seats ?? [];
    },
    rulesetVersionKey: "OVERS_V1",
    sessionId: "s1",
    templateRef: "tpl-1",
    configSnapshot: SNAPSHOT,
    captureModeKey: "RECREATIONAL",
    inputModeKey: "QUICK_SCORE",
    stages: [STAGE],
    turns: [] as TurnFact[],
    idempotencyKey: null,
    loading: false,
    setSessionModes: vi.fn(),
    recordFacts: vi.fn(function (this: GameStub, facts) {
      this.stages = [...facts.stages];
      this.turns = [...facts.turns];
    }),
    reset: vi.fn(function (this: GameStub) {
      this.loading = false;
    }),
    ...overrides,
  };
}

function makeContext(gameOverrides: Partial<GameStub> = {}) {
  return {
    ...oversPlay(),
    $store: {
      game: gameStub(gameOverrides),
      settings: {
        captureModeKey: "RECREATIONAL",
        inputModeKey: "QUICK_SCORE",
      },
    },
  } as OversPlayContext;
}

async function started(gameOverrides: Partial<GameStub> = {}) {
  const ctx = makeContext(gameOverrides);
  await ctx.init.call(ctx);
  return ctx;
}

function dart(
  hitTargetNumber: number | null,
  hitZoneKey: DartZoneKey,
): DartObservation {
  return located({
    hitTargetNumber,
    hitZoneKey,
    locationX: null,
    locationY: null,
  });
}

const t = (n: number) => dart(n, "TREBLE");

beforeEach(() => {
  vi.clearAllMocks();
  resetEngineRegistry();
  registerEngineFactory(oversEngineFactory);
  vi.mocked(fetchActiveSessions).mockResolvedValue([{ ...ACTIVE_SESSION }]);
  vi.mocked(appendBatch).mockResolvedValue({
    created: { stages: 1, turns: 1, darts: 1 },
  });
  vi.mocked(completeSession).mockResolvedValue({
    sessionId: "s1",
    statusKey: "COMPLETED",
    completedAt: "now",
  });
});

async function visits(ctx: OversPlayContext, totals: number[]) {
  for (const total of totals) {
    ctx.scoreInput.setValue(String(total));
    await ctx.submitVisit();
  }
}

describe("oversPlay", () => {
  it("subtitles the round; blank before config loads", async () => {
    const ctx = await started();
    expect(ctx.subtitle()).toBe("Round 1 · Beat your last visit");
    expect(makeContext({ configSnapshot: null }).subtitle()).toBe("");
  });

  it("records a keypad total as one visit and clears the keypad", async () => {
    const ctx = await started();
    await visits(ctx, [60]);
    expect(ctx.$store.game.turns[0]).toMatchObject({
      totalScore: 60,
      darts: [],
    });
    expect(ctx.scoreInput.value).toBe("");
    expect(ctx.targetLabelFor("p1")).toBe("60");
    expect(ctx.state()?.activeParticipantRef).toBe("p2");
  });

  it("shows the engine's refusal and keeps the typed total", async () => {
    const ctx = await started();
    await visits(ctx, [181]);
    expect(ctx.error).toMatch(/between 0 and 180/);
    expect(ctx.scoreInput.value).toBe("181");
    expect(ctx.$store.game.turns).toHaveLength(0);
  });

  it("reads lives, target and how the last visit went", async () => {
    const ctx = await started();
    expect(ctx.lastLabelFor("p1")).toBe("—");
    expect(ctx.targetLabelFor("p1")).toBe("—");
    await visits(ctx, [85, 40, 42, 41]);
    expect(ctx.lastLabelFor("p1")).toBe("Fail");
    expect(ctx.livesLabelFor("p1")).toBe("2/3");
    expect(ctx.targetLabelFor("p1")).toBe("42");
    expect(ctx.lastLabelFor("p2")).toBe("Beat");
  });

  it("shows an open board visit's sum", async () => {
    const ctx = await started({ inputModeKey: "VISUAL_BOARD" });
    expect(ctx.visitLabel()).toBe("—");
    await ctx.recordDart(t(20));
    expect(ctx.visitLabel()).toBe("60");
  });

  it("ends with the last seat holding a life and stores the results", async () => {
    const ctx = await started();
    await visits(ctx, [50, 50, 40, 60, 30, 70, 20, 80]);
    expect(ctx.finished).toBe(true);
    expect(completeSession).toHaveBeenCalledWith("s1", "COMPLETED");
    expect(ctx.resultsSnapshot).toMatchObject({
      status: "COMPLETE",
      winningSideKey: "B",
      seats: [
        { lives: 0, out: "Round 4", visits: 4, average: "35.0", highest: 50 },
        { lives: 3, out: "—", visits: 4, average: "65.0", highest: 80 },
      ],
    });
    expect(ctx.resultsTitle()).toBe("Guest wins!");
    expect(ctx.livesLabelFor("p1")).toBe("Out");
  });

  it("titles an unfinished session generically", () => {
    expect(makeContext().resultsTitle()).toBe("Session complete");
  });

  it("ignores an empty keypad", async () => {
    const ctx = await started();
    await ctx.submitVisit();
    expect(ctx.$store.game.turns).toHaveLength(0);
  });
});

describe("oversPlay play again", () => {
  it("seats the guest first when the guest starts", async () => {
    const player = { ...SEATS[0], sideKey: "A" };
    const guest = { ...SEATS[1], sideKey: "B" };
    vi.mocked(createSession).mockResolvedValue({
      sessionId: "s2",
      participants: [guest, player],
    } as never);
    const ctx = await started();
    ctx.scoreInput.setValue("12");
    ctx.playAgainStarter = 1;
    await ctx.playAgain();
    const call = vi.mocked(createSession).mock.calls[0][0] as never as {
      rulesetVersionKey: string;
      participants: { participantTypeKey: string }[];
    };
    expect(call.rulesetVersionKey).toBe("OVERS_V1");
    expect(call.participants.map((p) => p.participantTypeKey)).toEqual([
      "GUEST",
      "PLAYER",
    ]);
  });
});

describe("overs active-seat accessors", () => {
  const pairs = [
    ["livesLabel", "livesLabelFor"],
    ["targetLabel", "targetLabelFor"],
    ["lastLabel", "lastLabelFor"],
    ["visitLabel", "visitLabelFor"],
  ] as const;

  it.each(pairs)("%s() reads %s for the active seat", (name, forName) => {
    const play = makeContext();
    vi.spyOn(play, "state").mockReturnValue({
      activeParticipantRef: "seat-active",
    } as never);
    const read = vi.spyOn(play, forName).mockReturnValue("from-seat");
    expect(play[name]()).toBe("from-seat");
    expect(read).toHaveBeenCalledWith("seat-active");
  });

  it.each(pairs.map(([, forName]) => forName))(
    "%s is blank for an unknown seat",
    async (name) => {
      const play = await started();
      expect(play[name]("nobody")).toBe("");
    },
  );
});

describe("oversPlay shape", () => {
  it("keeps its keys, in order", () => {
    expect(shapeOf(oversPlay())).toMatchSnapshot();
  });

  it("shares no per-instance state between two instances", () => {
    expect(sharedStateKeys(oversPlay(), oversPlay())).toMatchInlineSnapshot(
      `[]`,
    );
  });
});
