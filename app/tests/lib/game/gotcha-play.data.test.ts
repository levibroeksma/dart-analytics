import { numberBullMissTapActions } from "@lib/game/marks-play.data";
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
import { gotchaEngineFactory } from "@modules/game/gotcha.engine.module";
import { gotchaPlay } from "@lib/game/gotcha-play.data";
import type { GotchaPlayContext, GotchaSnapshot, Seated } from "@lib/types";
import type {
  DartObservation,
  DartZoneKey,
  StageFact,
  TurnFact,
} from "@modules/types";
import { shapeOf, sharedStateKeys } from "../../support/factory-shape";
import { located } from "../../modules/game/support/checkout-observations";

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

const SNAPSHOT = { target: 301, seats: SEATS } as Seated<GotchaSnapshot>;

const ACTIVE_SESSION = {
  sessionId: "s1",
  gameTypeKey: "GOTCHA",
  gameTypeName: "Gotcha",
  captureModeKey: "RECREATIONAL",
  inputModeKey: "QUICK_SCORE",
  rulesetVersionKey: "GOTCHA_V1",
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

type GameStub = GotchaPlayContext["$store"]["game"];

function gameStub(overrides: Partial<GameStub> = {}): GameStub {
  return {
    get seats() {
      return this.configSnapshot?.seats ?? [];
    },
    rulesetVersionKey: "GOTCHA_V1",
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
    ...gotchaPlay(),
    $store: {
      game: gameStub(gameOverrides),
      settings: {
        captureModeKey: "RECREATIONAL",
        inputModeKey: "QUICK_SCORE",
      },
    },
  } as GotchaPlayContext;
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
const s = (n: number) => dart(n, "OUTER_SINGLE");
const miss = dart(null, "MISS");

async function throwAll(ctx: GotchaPlayContext, darts: DartObservation[]) {
  for (const observation of darts) await ctx.recordDart(observation);
}

beforeEach(() => {
  vi.clearAllMocks();
  resetEngineRegistry();
  registerEngineFactory(gotchaEngineFactory);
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

async function visits(ctx: GotchaPlayContext, totals: number[]) {
  for (const total of totals) {
    ctx.scoreInput.setValue(String(total));
    await ctx.submitVisit();
  }
}

describe("gotchaPlay", () => {
  it("subtitles the exact target; blank before config loads", () => {
    expect(makeContext().subtitle()).toBe("First to exactly 301");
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
    expect(ctx.totalLabelFor("p1")).toBe("60");
    expect(ctx.state()?.activeParticipantRef).toBe("p2");
  });

  it("shows the engine's refusal and keeps the typed total", async () => {
    const ctx = await started();
    await visits(ctx, [181]);
    expect(ctx.error).toMatch(/between 0 and 180/);
    expect(ctx.scoreInput.value).toBe("181");
    expect(ctx.$store.game.turns).toHaveLength(0);
  });

  it("labels the last visit: points, bust, kill", async () => {
    const ctx = await started();
    expect(ctx.lastLabelFor("p1")).toBe("—");
    await visits(ctx, [100, 60]);
    expect(ctx.lastLabelFor("p1")).toBe("+100");
    await visits(ctx, [0, 40]);
    expect(ctx.lastLabelFor("p2")).toBe("Kill");
    expect(ctx.totalLabelFor("p1")).toBe("0");
    expect(ctx.killsLabelFor("p2")).toBe("1");
    await visits(ctx, [180, 0, 100, 0, 60]);
    expect(ctx.lastLabelFor("p1")).toBe("Bust");
    expect(ctx.totalLabelFor("p1")).toBe("280");
  });

  it("shows an open board visit's sum", async () => {
    const ctx = await started({ inputModeKey: "VISUAL_BOARD" });
    expect(ctx.visitLabel()).toBe("—");
    await ctx.recordDart(t(20));
    expect(ctx.visitLabel()).toBe("60");
  });

  it("ends the game on exactly 301 and stores the results", async () => {
    const ctx = await started();
    await visits(ctx, [180, 50, 121]);
    expect(ctx.finished).toBe(true);
    expect(completeSession).toHaveBeenCalledWith("s1", "COMPLETED");
    expect(ctx.resultsSnapshot).toEqual({
      status: "COMPLETE",
      winningSideKey: "A",
      seats: [
        {
          participantRef: "p1",
          sideKey: "A",
          total: 301,
          visits: 2,
          busts: 0,
          killsMade: 0,
          killsSuffered: 0,
        },
        {
          participantRef: "p2",
          sideKey: "B",
          total: 50,
          visits: 1,
          busts: 0,
          killsMade: 0,
          killsSuffered: 0,
        },
      ],
    });
    expect(ctx.resultsTitle()).toBe("You wins!");
  });

  it("ends the game on a board visit landing on 301", async () => {
    const ctx = await started({ inputModeKey: "VISUAL_BOARD" });
    await visits(ctx, [180, 0]);
    for (const observation of [t(20), t(20), s(1)])
      await ctx.recordDart(observation);
    expect(ctx.finished).toBe(true);
  });

  it("titles an unfinished session generically", () => {
    expect(makeContext().resultsTitle()).toBe("Session complete");
  });

  it("undo takes back the whole last keypad visit", async () => {
    const ctx = await started();
    await visits(ctx, [60, 45]);
    await ctx.undoVisit();
    expect(ctx.$store.game.turns).toHaveLength(1);
    expect(ctx.state()?.activeParticipantRef).toBe("p2");
  });

  it("ignores an empty keypad", async () => {
    const ctx = await started();
    await ctx.submitVisit();
    expect(ctx.$store.game.turns).toHaveLength(0);
  });
});

describe("gotchaPlay play again", () => {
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
    expect(call.rulesetVersionKey).toBe("GOTCHA_V1");
    expect(call.participants.map((p) => p.participantTypeKey)).toEqual([
      "GUEST",
      "PLAYER",
    ]);
  });
});

describe("gotcha active-seat accessors", () => {
  const pairs = [
    ["totalLabel", "totalLabelFor"],
    ["visitLabel", "visitLabelFor"],
    ["lastLabel", "lastLabelFor"],
    ["killsLabel", "killsLabelFor"],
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

describe("gotchaPlay shape", () => {
  it("keeps its keys, in order", () => {
    expect(shapeOf(gotchaPlay())).toMatchSnapshot();
  });

  it("shares no per-instance state between two instances", () => {
    expect(sharedStateKeys(gotchaPlay(), gotchaPlay())).toMatchInlineSnapshot(
      `[]`,
    );
  });
});
