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
import { knockoutEngineFactory } from "@modules/game/knockout.engine.module";
import { knockoutPlay } from "@lib/game/knockout-play.data";
import type { KnockoutPlayContext, KnockoutSnapshot, Seated } from "@lib/types";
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
    displayName: "Sam",
    sideKey: "B",
    participantTypeKey: "GUEST" as const,
  },
  {
    participantRef: "p3",
    displayName: "Jo",
    sideKey: "C",
    participantTypeKey: "GUEST" as const,
  },
];

const SNAPSHOT: Seated<KnockoutSnapshot> = { strikes: 3, seats: SEATS };

const ACTIVE_SESSION = {
  sessionId: "s1",
  gameTypeKey: "KNOCKOUT",
  gameTypeName: "Knockout",
  captureModeKey: "RECREATIONAL",
  inputModeKey: "QUICK_SCORE",
  rulesetVersionKey: "KNOCKOUT_V1",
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

type GameStub = KnockoutPlayContext["$store"]["game"];

function gameStub(overrides: Partial<GameStub> = {}): GameStub {
  return {
    ...singleSlotRecords(),
    get seats() {
      return this.configSnapshot?.seats ?? [];
    },
    rulesetVersionKey: "KNOCKOUT_V1",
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
    ...knockoutPlay(),
    $store: {
      game: gameStub(gameOverrides),
      settings: {
        captureModeKey: "RECREATIONAL",
        inputModeKey: "QUICK_SCORE",
      },
    },
  } as KnockoutPlayContext;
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
  registerEngineFactory(knockoutEngineFactory);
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

async function visits(ctx: KnockoutPlayContext, totals: number[]) {
  for (const total of totals) {
    ctx.scoreInput.setValue(String(total));
    await ctx.submitVisit();
  }
}

describe("knockoutPlay", () => {
  it("subtitles the round and the seats still in; blank before config loads", async () => {
    const ctx = await started();
    expect(ctx.subtitle()).toBe("Round 1 · 3 left");
    expect(makeContext({ configSnapshot: null }).subtitle()).toBe("");
  });

  it("records a keypad total as one visit and sets the shared target", async () => {
    const ctx = await started();
    expect(ctx.targetLabel()).toBe("—");
    expect(ctx.targetCaption()).toBe("Opening visit sets the target");
    await visits(ctx, [60]);
    expect(ctx.$store.game.turns[0]).toMatchObject({
      totalScore: 60,
      darts: [],
    });
    expect(ctx.scoreInput.value).toBe("");
    expect(ctx.targetLabel()).toBe("60");
    expect(ctx.targetCaption()).toBe("Match or beat it");
    expect(ctx.scoreLabelFor("p1")).toBe("60");
    expect(ctx.state()?.activeParticipantRef).toBe("p2");
  });

  it("blanks the target and caption before config loads", () => {
    const ctx = makeContext({ configSnapshot: null });
    expect(ctx.targetLabel()).toBe("—");
    expect(ctx.targetCaption()).toBe("");
  });

  it("shows the engine's refusal and keeps the typed total", async () => {
    const ctx = await started();
    await visits(ctx, [181]);
    expect(ctx.error).toMatch(/between 0 and 180/);
    expect(ctx.scoreInput.value).toBe("181");
    expect(ctx.$store.game.turns).toHaveLength(0);
  });

  it("reads strikes, last visit and how it went", async () => {
    const ctx = await started();
    expect(ctx.lastLabelFor("p1")).toBe("—");
    expect(ctx.scoreLabelFor("p1")).toBe("—");
    await visits(ctx, [85, 40, 90]);
    expect(ctx.lastLabelFor("p1")).toBe("Set");
    expect(ctx.lastLabelFor("p2")).toBe("Strike");
    expect(ctx.strikesLabelFor("p2")).toBe("1/3");
    expect(ctx.lastLabelFor("p3")).toBe("Survived");
    expect(ctx.targetLabel()).toBe("90");
  });

  it("shows an open board visit's sum", async () => {
    const ctx = await started({ inputModeKey: "VISUAL_BOARD" });
    expect(ctx.visitLabel()).toBe("—");
    await ctx.recordDart(t(20));
    expect(ctx.visitLabel()).toBe("60");
  });

  it("ends with the last seat standing and ranks the standings", async () => {
    const ctx = await started();
    await visits(ctx, [100, 10, 10, 100, 10, 10, 100, 10, 99]);
    expect(ctx.finished).toBe(true);
    expect(completeSession).toHaveBeenCalledWith("s1", "COMPLETED");
    expect(ctx.resultsSnapshot).toMatchObject({
      status: "COMPLETE",
      winningSideKey: "A",
      seats: [
        { place: "1st", strikes: 0, visits: 3, average: "100.0" },
        { place: "3rd", strikes: 3, visits: 3, average: "10.0" },
        { place: "2nd", strikes: 3, visits: 3, average: "39.7" },
      ],
    });
    expect(ctx.resultsTitle()).toBe("You wins!");
    expect(ctx.strikesLabelFor("p2")).toBe("Out");
    expect(
      ctx.standings().map((row) => [row.place, row.name, row.winner]),
    ).toEqual([
      ["1st", "You", true],
      ["2nd", "Jo", false],
      ["3rd", "Sam", false],
    ]);
  });

  it("has no standings before results", () => {
    expect(makeContext().standings()).toEqual([]);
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

describe("knockoutPlay play again", () => {
  it("replays straight away in the same seat order, with no starter step", async () => {
    vi.mocked(createSession).mockResolvedValue({
      sessionId: "s2",
      participants: SEATS,
    } as never);
    const ctx = await started();
    await ctx.requestPlayAgain();
    expect(ctx.starterOpen).toBe(false);
    const call = vi.mocked(createSession).mock.calls[0][0] as never as {
      rulesetVersionKey: string;
      participants: { displayName?: string }[];
    };
    expect(call.rulesetVersionKey).toBe("KNOCKOUT_V1");
    expect(call.participants.map((p) => p.displayName)).toEqual([
      undefined,
      "Sam",
      "Jo",
    ]);
  });
});

describe("knockout active-seat accessors", () => {
  const pairs = [
    ["scoreLabel", "scoreLabelFor"],
    ["strikesLabel", "strikesLabelFor"],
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

describe("knockoutPlay shape", () => {
  it("keeps its keys, in order", () => {
    expect(shapeOf(knockoutPlay())).toMatchSnapshot();
  });

  it("shares no per-instance state between two instances", () => {
    expect(
      sharedStateKeys(knockoutPlay(), knockoutPlay()),
    ).toMatchInlineSnapshot(`[]`);
  });
});
