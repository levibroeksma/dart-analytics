import { beforeEach, describe, expect, it, vi } from "vitest";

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
import { scoreTrainingPlay } from "@lib/game/score-training-play.data";
import { botDartObservationAt } from "@lib/game/play-bot-seat";
import {
  scoreTrainingEngineFactory,
  scoreTrainingV2EngineFactory,
} from "@modules/game/score-training.engine.module";
import { located } from "../../modules/game/support/checkout-observations";
import { singleSlotRecords } from "../../support/single-slot-records";
import type {
  DartbotSeat,
  RulesetVersionKey,
  ScoreTrainingPlayContext,
  ScoreTrainingV2Snapshot,
  ScoreTrainingVariant,
  Seated,
} from "@lib/types";
import type { DartObservation, DartZoneKey, EngineFacts } from "@modules/types";

const player = (participantRef: string, sideKey: string) => ({
  participantRef,
  displayName: participantRef,
  sideKey,
  participantTypeKey: "PLAYER" as const,
});

const BOT = {
  participantRef: "bot",
  displayName: "DartBot",
  sideKey: "B",
  participantTypeKey: "DARTBOT" as const,
  dartbot: { level: 8, seed: 424242, levelSource: "MANUAL" as const },
};

const SOLO = [player("p1", "A")];
const DUEL = [player("p1", "A"), player("p2", "B")];
const VERSUS_BOT = [player("p1", "A"), BOT];

function config(
  variant: ScoreTrainingVariant,
  overrides: Partial<Seated<ScoreTrainingV2Snapshot>> = {},
): Seated<ScoreTrainingV2Snapshot> {
  return {
    durationType: "ROUNDS",
    durationValue: 10,
    maxDartsPerTurn: 3,
    maxVisitScore: 180,
    variant,
    targetScore: null,
    seats: SOLO,
    ...overrides,
  };
}

function dart(number: number, zone: DartZoneKey): DartObservation {
  return located({
    hitTargetNumber: number,
    hitZoneKey: zone,
    locationX: null,
    locationY: null,
  });
}

const S20 = dart(20, "OUTER_SINGLE");
const T20 = dart(20, "TREBLE");
const BULL_50 = dart(25, "INNER_BULL");

const EMPTY: EngineFacts = { stages: [], turns: [] };

/** The page over one session, with the facts `inputs` leave behind already stored. */
function makePlay(
  configSnapshot: Seated<ScoreTrainingV2Snapshot>,
  inputs: readonly (DartObservation | number)[] = [],
  rulesetVersionKey: RulesetVersionKey = "SCORE_TRAINING_V2",
): ScoreTrainingPlayContext {
  const factory =
    rulesetVersionKey === "SCORE_TRAINING_V2"
      ? scoreTrainingV2EngineFactory
      : scoreTrainingEngineFactory;
  const engine = factory.create(configSnapshot);
  for (const input of inputs) engine.record(input);
  const facts = inputs.length > 0 ? engine.facts() : EMPTY;
  const darted = inputs.some((input) => typeof input !== "number");
  const modes = darted
    ? { captureModeKey: "ANALYTICS", inputModeKey: "VISUAL_BOARD" }
    : { captureModeKey: "RECREATIONAL", inputModeKey: "QUICK_SCORE" };
  vi.mocked(fetchActiveSessions).mockResolvedValue([
    {
      sessionId: "s1",
      gameTypeKey: "SCORE_TRAINING",
      gameTypeName: "Score Training",
      ...modes,
    },
  ] as unknown as Awaited<ReturnType<typeof fetchActiveSessions>>);
  type Game = ScoreTrainingPlayContext["$store"]["game"];
  const game = {
    ...singleSlotRecords(),
    get seats(): Game["seats"] {
      return (this as unknown as Game).configSnapshot?.seats ?? [];
    },
    rulesetVersionKey,
    sessionId: "s1",
    templateRef: "tpl-1",
    configSnapshot,
    ...modes,
    stages: [...facts.stages],
    turns: [...facts.turns],
    timerRemainingMs: null,
    timerStartedAt: null,
    timerExpired: false,
    idempotencyKey: null,
    loading: false,
    setSessionModes(this: Game, next: typeof modes) {
      Object.assign(this, next);
    },
    recordFacts(this: Game, next: EngineFacts) {
      this.stages = [...next.stages];
      this.turns = [...next.turns];
    },
    reset: vi.fn(),
  } as unknown as Game;
  return {
    ...scoreTrainingPlay(),
    $store: {
      game,
      settings: {
        captureModeKey: "RECREATIONAL",
        inputModeKey: "QUICK_SCORE",
      },
    },
  } as ScoreTrainingPlayContext;
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(appendBatch).mockResolvedValue(
    {} as Awaited<ReturnType<typeof appendBatch>>,
  );
  vi.mocked(completeSession).mockResolvedValue(
    {} as Awaited<ReturnType<typeof completeSession>>,
  );
});

describe("resume", () => {
  it.each(["SCORE_TRAINING_V1", "SCORE_TRAINING_V2"] as const)(
    "resumes a stored %s session",
    async (key) => {
      const page = makePlay(config("STANDARD"), [60, 45], key);
      await page.init();
      expect(page.hasActiveSession).toBe(true);
      expect(page.engine?.rulesetVersionKey).toBe(key);
      expect(page.totalScoreFor("p1")).toBe(105);
    },
  );

  it("resumes a variant with its own scoring", async () => {
    const page = makePlay(config("BIG_BULL"), [BULL_50, BULL_50]);
    await page.init();
    expect(page.totalScore()).toBe(140);
    page.recordDart(BULL_50);
    expect(page.totalScore()).toBe(210);
  });

  it("shows no session for another game's key", async () => {
    const page = makePlay(config("STANDARD"));
    page.$store.game.rulesetVersionKey = "501_V1";
    await page.init();
    expect(page.engine).toBeNull();
  });
});

describe("play stats count game points", () => {
  it("reads the solo tiles from the variant's points", () => {
    const page = makePlay(config("MULTIPLE_COUNT_UP"), [S20, S20, S20]);
    expect(page.totalScore()).toBe(120);
    expect(page.threeDartAverage()).toBe("120.0");
    expect(page.previousScoreThisLeg()).toBe("120");
    expect(page.dartsThrownThisLeg()).toBe(3);
  });

  it("signs each seat's own visits in Up Down", () => {
    const page = makePlay(
      config("UP_DOWN", { seats: DUEL }),
      [60, 100, 20, 45],
    );
    expect(page.totalScoreFor("p1")).toBe(40);
    expect(page.totalScoreFor("p2")).toBe(55);
    expect(page.previousScoreThisLegFor("p1")).toBe("-20");
    expect(page.threeDartAverageFor("p1")).toBe("20.0");
  });

  it("shows the best streak as the Streak total", () => {
    const page = makePlay(
      config("STREAK", { durationValue: 20 }),
      [100, 10, 60, 60, 60, 60, 60],
    );
    expect(page.totalScore()).toBe(300);
  });

  it("keeps the V1 total equal to the turns' sum", () => {
    const page = makePlay(config("STANDARD"), [60, 45], "SCORE_TRAINING_V1");
    expect(page.totalScore()).toBe(105);
    expect(page.threeDartAverage()).toBe("52.5");
  });
});

describe("subtitle", () => {
  it.each([
    [config("STANDARD"), "ROUND 1 OF 10"],
    [config("BIG_BULL"), "BIG BULL · ROUND 1 OF 10"],
    [config("STANDARD", { targetScore: 500 }), "ROUND 1 OF 10 · TARGET 500"],
  ])("names the variant and the target", (snapshot, expected) => {
    expect(makePlay(snapshot).subtitle()).toBe(expected);
  });
});

describe("results", () => {
  async function finish(
    snapshot: Seated<ScoreTrainingV2Snapshot>,
    inputs: readonly (DartObservation | number)[],
  ) {
    const page = makePlay(snapshot, inputs);
    await page.uploadAndCompleteSession();
    return page;
  }

  it.each([
    [105, "Target reached — 105 of 105!"],
    [106, "Target missed — 105 of 106"],
  ])("a target of %i ends as '%s'", async (targetScore, title) => {
    const page = await finish(
      config("STANDARD", { durationValue: 2, targetScore }),
      [60, 45],
    );
    expect(page.resultsTitle()).toBe(title);
  });

  it("judges the target on game points", async () => {
    const page = await finish(
      config("BIG_BULL", { durationValue: 1, targetScore: 200 }),
      [BULL_50, BULL_50, BULL_50],
    );
    expect(page.resultsTitle()).toBe("Target reached — 210 of 200!");
    expect(page.resultsSnapshot?.seats[0]).toMatchObject({
      total: 210,
      threeDartAverage: "210.0",
      highestScore: 210,
      oneFortyPlus: 1,
    });
  });

  it("reports the best streak and names the variant", async () => {
    const page = await finish(
      config("STREAK", { durationValue: 20 }),
      Array.from({ length: 20 }, (_, visit) => (visit < 5 ? 60 : 20)),
    );
    expect(page.resultsSnapshot?.seats[0].total).toBe(300);
    expect(page.resultsTitle()).toBe("Streak summary");
  });

  it("keeps the plain title without a variant or a target", async () => {
    const page = await finish(config("STANDARD", { durationValue: 1 }), [60]);
    expect(page.resultsTitle()).toBe("Game Summary");
  });

  it("a Streak duel is won by the best streak", async () => {
    const page = await finish(
      config("STREAK", { durationValue: 20, seats: DUEL }),
      Array.from({ length: 40 }, (_, visit) => (visit % 2 === 0 ? 60 : 45)),
    );
    expect(page.resultsTitle()).toBe("p1 wins — best streak!");
  });

  it.each([
    ["STANDARD", "Tie — same total!"],
    ["STREAK", "Tie — same best streak!"],
  ] as const)("an even %s duel ends as '%s'", async (variant, title) => {
    const page = await finish(
      config(variant, { durationValue: 20, seats: DUEL }),
      Array.from({ length: 40 }, () => 60),
    );
    expect(page.resultsTitle()).toBe(title);
  });
});

describe("play again", () => {
  beforeEach(() => {
    vi.mocked(createSession).mockResolvedValue({
      sessionId: "s2",
      participants: [
        { ref: "p9", displayName: "p9", participantTypeKey: "PLAYER" },
      ],
    } as Awaited<ReturnType<typeof createSession>>);
  });

  it("keeps the variant, the target and the board of a V2 session", async () => {
    const page = makePlay(config("BIG_BULL", { targetScore: 900 }), [BULL_50]);
    await page.playAgain();
    expect(createSession).toHaveBeenCalledWith(
      expect.objectContaining({
        rulesetVersionKey: "SCORE_TRAINING_V2",
        captureModeKey: "ANALYTICS",
        inputModeKey: "VISUAL_BOARD",
        config: expect.objectContaining({
          overrides: expect.objectContaining({
            duration_value: 10,
            variant: "BIG_BULL",
            target_score: 900,
          }),
        }),
      }),
    );
    expect(page.$store.game.configSnapshot).toMatchObject({
      variant: "BIG_BULL",
      targetScore: 900,
    });
    expect(page.$store.game.inputModeKey).toBe("VISUAL_BOARD");
  });

  it("replays a V1 session as V1 with its duration only", async () => {
    const page = makePlay(config("STANDARD"), [60], "SCORE_TRAINING_V1");
    await page.playAgain();
    expect(createSession).toHaveBeenCalledWith(
      expect.objectContaining({
        rulesetVersionKey: "SCORE_TRAINING_V1",
        captureModeKey: "RECREATIONAL",
        config: expect.objectContaining({
          overrides: { duration_value: 10 },
        }),
      }),
    );
  });
});

describe("DartBot aim", () => {
  const seat = BOT as unknown as DartbotSeat;

  /** Runs the bot's paced darts until `run` is done; `init` plays an open bot turn itself. */
  async function settle(run: Promise<void> | void) {
    await vi.runAllTimersAsync();
    await run;
  }

  async function firstBotDart(
    variant: ScoreTrainingVariant,
    inputs: readonly DartObservation[],
  ) {
    vi.useFakeTimers();
    const page = makePlay(config(variant, { seats: VERSUS_BOT }), inputs);
    await settle(page.init());
    vi.useRealTimers();
    return page.$store.game.turns.find((turn) => turn.participantRef === "bot")
      ?.darts[0];
  }

  it("aims at the bull in Big Bull", async () => {
    const thrown = await firstBotDart("BIG_BULL", [S20, S20, S20]);
    const expected = botDartObservationAt(seat, 0, {
      targetNumber: 25,
      zoneKey: "INNER_BULL",
    });
    expect(thrown?.locationX).toBe(expected.locationX);
    expect(thrown?.locationY).toBe(expected.locationY);
  });

  it("aims low on the visit Up Down subtracts", async () => {
    vi.useFakeTimers();
    const page = makePlay(config("UP_DOWN", { seats: VERSUS_BOT }), [
      T20,
      T20,
      T20,
    ]);
    await settle(page.init());
    for (const observation of [T20, T20, T20]) {
      await settle(page.recordDart(observation));
    }
    vi.useRealTimers();
    const botTurns = page.$store.game.turns.filter(
      (turn) => turn.participantRef === "bot",
    );
    const expected = botDartObservationAt(seat, 3, {
      targetNumber: 1,
      zoneKey: "OUTER_SINGLE",
    });
    expect(botTurns[1].darts[0].locationX).toBe(expected.locationX);
    expect(botTurns[1].darts[0].locationY).toBe(expected.locationY);
  });

  it("a keypad bot visit is scored on V2's engine", async () => {
    vi.useFakeTimers();
    const page = makePlay(config("UP_DOWN", { seats: VERSUS_BOT }), [60]);
    await settle(page.init());
    vi.useRealTimers();
    expect(
      page.$store.game.turns.filter((turn) => turn.participantRef === "bot"),
    ).toHaveLength(1);
  });
});
