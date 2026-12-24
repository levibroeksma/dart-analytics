import { beforeEach, describe, expect, it, vi } from "vitest";

const { segmentTimerInstances } = vi.hoisted(() => ({
  segmentTimerInstances: [] as any[],
}));

vi.mock("@modules/ui/segment-timer.module", () => ({
  SegmentTimer: class {
    start = vi.fn();
    stop = vi.fn();
    unlockAudio = vi.fn();
    constructor(public options: any) {
      segmentTimerInstances.push(this);
    }
  },
}));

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
import { fiveOhOnePlay } from "@lib/game/five-oh-one-play.data";
import type { FiveOhOnePlayContext } from "@lib/types";
import {
  registerEngineFactory,
  resetEngineRegistry,
} from "@modules/game/engine.registry";
import { fiveOhOneV3EngineFactory } from "@modules/game/five-oh-one.engine.module";
import type { DartObservation, EngineFacts } from "@modules/types";
import { singleSlotRecords } from "../../support/single-slot-records";

const SEATS = [
  {
    participantRef: "participant-1",
    displayName: "Player 1",
    sideKey: "A",
    participantTypeKey: "PLAYER" as const,
  },
];

const SPEED = {
  legs: null,
  sets: null,
  winByTwo: null,
  durationType: "MINUTES",
  durationValue: 10,
};

function v3Config(patch: Record<string, unknown> = {}) {
  return {
    startingScore: 40,
    checkIn: "STRAIGHT_IN",
    checkOut: "DOUBLE_OUT",
    maxDartsPerTurn: 3,
    maxVisitScore: 180,
    durationType: "MATCH",
    durationValue: null,
    legs: { mode: "FIRST_TO", count: 2 },
    sets: null,
    winByTwo: null,
    seats: SEATS,
    ...patch,
  };
}

/** A started play page on a 501_V3 session with `patch` over the default config. */
async function startPlay(
  patch: Record<string, unknown> = {},
  game: Record<string, unknown> = {},
): Promise<FiveOhOnePlayContext> {
  const inputModeKey = (game.inputModeKey as string) ?? "QUICK_SCORE";
  const captureModeKey =
    inputModeKey === "VISUAL_BOARD" ? "ANALYTICS" : "RECREATIONAL";
  vi.mocked(fetchActiveSessions).mockResolvedValue([
    {
      sessionId: "s1",
      gameTypeKey: "501",
      rulesetVersionKey: "501_V3",
      captureModeKey,
      inputModeKey,
    } as any,
  ]);
  const store = {
    ...singleSlotRecords(),
    get seats(): unknown[] {
      return (this as any).configSnapshot?.seats ?? [];
    },
    rulesetVersionKey: "501_V3",
    sessionId: "s1",
    templateRef: "tpl-1",
    configSnapshot: v3Config(patch),
    captureModeKey,
    inputModeKey,
    stages: [],
    turns: [],
    idempotencyKey: null,
    loading: false,
    timerRemainingMs: null,
    timerStartedAt: null,
    timerExpired: false,
    timerPaused: false,
    setSessionModes: vi.fn(),
    recordFacts(facts: EngineFacts) {
      (this as any).stages = [...facts.stages];
      (this as any).turns = [...facts.turns];
    },
    reset: vi.fn(),
    ...game,
  };
  const play = Object.assign(fiveOhOnePlay(), {
    $store: { game: store, settings: { captureModeKey, inputModeKey } },
  }) as unknown as FiveOhOnePlayContext;
  await play.init();
  return play;
}

async function enter(play: FiveOhOnePlayContext, total: number) {
  play.scoreInput.setValue(String(total));
  await play.submitVisit();
}

const SINGLE_20: DartObservation = {
  hitTargetNumber: 20,
  hitZoneKey: "INNER_SINGLE",
  locationX: 0,
  locationY: -50,
};
const DOUBLE_20: DartObservation = {
  hitTargetNumber: 20,
  hitZoneKey: "DOUBLE",
  locationX: 0,
  locationY: -166,
};

function expireClock(play: FiveOhOnePlayContext) {
  segmentTimerInstances.at(-1).options.onComplete();
  expect(play.$store.game.timerExpired).toBe(true);
}

beforeEach(() => {
  vi.clearAllMocks();
  segmentTimerInstances.length = 0;
  resetEngineRegistry();
  registerEngineFactory(fiveOhOneV3EngineFactory);
  vi.mocked(appendBatch).mockResolvedValue({
    created: { stages: 0, turns: 0, darts: 0 },
  });
  vi.mocked(completeSession).mockResolvedValue({
    sessionId: "s1",
    statusKey: "COMPLETED",
    completedAt: "now",
  });
});

describe("501_V3 keypad finish", () => {
  it("double out asks about the double and counts the leg on confirm", async () => {
    const play = await startPlay();
    await enter(play, 40);
    expect(play.showDoubleConfirm).toBe(true);
    expect(play.isMasterOut()).toBe(false);
    await play.confirmDouble();
    expect(play.legsWonFor("participant-1")).toBe(1);
  });

  it("master out asks and finishes a rest no double can finish", async () => {
    const play = await startPlay({
      startingScore: 180,
      checkOut: "MASTER_OUT",
    });
    await enter(play, 180);
    expect(play.showDoubleConfirm).toBe(true);
    expect(play.isMasterOut()).toBe(true);
    await play.confirmDouble();
    expect(play.legsWonFor("participant-1")).toBe(1);
  });

  it("straight out records the checkout without a dialog", async () => {
    const play = await startPlay({
      startingScore: 41,
      checkOut: "STRAIGHT_OUT",
    });
    await enter(play, 41);
    expect(play.showDoubleConfirm).toBe(false);
    expect(play.legsWonFor("participant-1")).toBe(1);
  });

  it("straight out still confirms a checkout that wins the match", async () => {
    const play = await startPlay({
      startingScore: 41,
      checkOut: "STRAIGHT_OUT",
      legs: { mode: "FIRST_TO", count: 1 },
    });
    await enter(play, 41);
    expect(play.showMatchFinishConfirm).toBe(true);
    expect(play.$store.game.turns).toHaveLength(0);
    await play.confirmMatchFinish();
    expect(completeSession).toHaveBeenCalledOnce();
  });

  it("cancelling that confirm puts the total back on the keypad", async () => {
    const play = await startPlay({
      startingScore: 41,
      checkOut: "STRAIGHT_OUT",
      legs: { mode: "FIRST_TO", count: 1 },
    });
    await enter(play, 41);
    play.cancelMatchFinish();
    expect(play.showMatchFinishConfirm).toBe(false);
    expect(play.scoreInput.value).toBe("41");
  });
});

describe("501_V3 opening", () => {
  it("shows what opens the leg, and no route, while the seat is closed", async () => {
    const play = await startPlay({ checkIn: "DOUBLE_IN" });
    expect(play.needsOpening()).toBe(true);
    expect(play.openingHint()).toBe(
      "Not open · hit a double, then count from that dart",
    );
    expect(play.checkoutHint()).toBe("");
  });

  it("drops the hint and shows the route once a visit opened the leg", async () => {
    const play = await startPlay({ checkIn: "DOUBLE_IN", startingScore: 80 });
    await enter(play, 40);
    expect(play.needsOpening()).toBe(false);
    expect(play.openingHint()).toBe("");
    expect(play.checkoutHint()).not.toBe("");
  });

  it("the board hint names the darts alone", async () => {
    const play = await startPlay(
      { checkIn: "MASTER_IN" },
      { inputModeKey: "VISUAL_BOARD" },
    );
    expect(play.openingHint()).toBe("Not open · hit a double or triple");
  });

  it("keeps a refused opening total on the keypad with the reason", async () => {
    const play = await startPlay({ checkIn: "DOUBLE_IN", startingScore: 501 });
    await enter(play, 180);
    expect(play.error).toContain("starts with a double");
    expect(play.scoreInput.value).toBe("180");
    expect(play.$store.game.turns).toHaveLength(0);
  });

  it("takes 0 for a visit that did not open the leg", async () => {
    const play = await startPlay({ checkIn: "DOUBLE_IN" });
    await enter(play, 0);
    expect(play.needsOpening()).toBe(true);
    expect(play.$store.game.turns).toHaveLength(1);
  });

  it("a straight-in seat never needs opening", async () => {
    const play = await startPlay();
    expect(play.needsOpening()).toBe(false);
    expect(play.checkoutHint()).not.toBe("");
  });
});

describe("501_V3 Speed 501", () => {
  it("runs the clock and names it", async () => {
    const play = await startPlay(SPEED);
    expect(segmentTimerInstances).toHaveLength(1);
    expect(play.isSpeed()).toBe(true);
    expect(play.remainingLabel()).toBe("10:00");
    expect(play.legsToWin()).toBe(0);
  });

  it("a match session has no clock", async () => {
    const play = await startPlay();
    expect(play.isSpeed()).toBe(false);
    expect(segmentTimerInstances).toHaveLength(0);
  });

  it("a pause blocks the keypad, the board and undo", async () => {
    const play = await startPlay({ ...SPEED, startingScore: 501 });
    await enter(play, 60);
    play.togglePause();
    await enter(play, 60);
    await play.recordDart(SINGLE_20);
    play.undoVisit();
    expect(play.$store.game.turns).toHaveLength(1);
    expect(play.$store.game.turns[0].totalScore).toBe(60);
  });

  it("the visit after expiry ends the session and uploads once", async () => {
    const play = await startPlay({ ...SPEED, startingScore: 501 });
    await enter(play, 60);
    expireClock(play);
    expect(completeSession).not.toHaveBeenCalled();
    await enter(play, 60);
    expect(completeSession).toHaveBeenCalledOnce();
    expect(play.finished).toBe(true);
    expect(play.resultsTitle()).toBe("Time's up!");
  });

  it("counts the checkout of the visit that closes after expiry", async () => {
    const play = await startPlay({ ...SPEED, checkOut: "STRAIGHT_OUT" });
    await enter(play, 40);
    expireClock(play);
    await enter(play, 40);
    expect(play.showMatchFinishConfirm).toBe(true);
    await play.confirmMatchFinish();
    expect(play.resultsSnapshot?.isSpeed).toBe(true);
    expect(play.resultsSnapshot?.seats[0].legsWon).toBe(2);
    expect(play.resultsSnapshot?.seats[0].averageDartsPerLeg).toMatch(
      /^\d+\.\d$/,
    );
  });

  it("play again keeps the rules and minutes and restarts the clock", async () => {
    const play = await startPlay({ ...SPEED, checkIn: "DOUBLE_IN" });
    await enter(play, 0);
    expireClock(play);
    await enter(play, 0);
    vi.mocked(createSession).mockResolvedValue({
      sessionId: "s2",
      rulesetVersionKey: "501_V3",
      configSnapshot: v3Config({ ...SPEED, checkIn: "DOUBLE_IN" }),
      participants: [
        {
          ref: "participant-1",
          displayName: "Player 1",
          participantTypeKey: "PLAYER",
        },
      ],
    } as any);
    await play.playAgain();
    expect(JSON.stringify(vi.mocked(createSession).mock.calls[0])).toContain(
      '"duration_value":10',
    );
    expect(JSON.stringify(vi.mocked(createSession).mock.calls[0])).toContain(
      '"check_in":"DOUBLE_IN"',
    );
    expect(segmentTimerInstances).toHaveLength(2);
    expect(play.$store.game.timerExpired).toBe(false);
    expect(play.$store.game.timerRemainingMs).toBe(600000);
  });
});

describe("501_V3 checkout percentage", () => {
  async function finishOnBoard(patch: Record<string, unknown>) {
    const play = await startPlay(
      { legs: { mode: "FIRST_TO", count: 1 }, ...patch },
      { inputModeKey: "VISUAL_BOARD" },
    );
    await play.recordDart(DOUBLE_20);
    if (play.showMatchFinishConfirm) await play.confirmMatchFinish();
    return play;
  }

  it("counts darts at a double under double out", async () => {
    const play = await finishOnBoard({});
    expect(play.resultsSnapshot?.seats[0].checkoutPercentage).toBe("100.00%");
  });

  it.each(["MASTER_OUT", "STRAIGHT_OUT"])("is empty under %s", async (rule) => {
    const play = await finishOnBoard({ checkOut: rule });
    expect(play.resultsSnapshot?.seats[0].checkoutPercentage).toBeNull();
  });

  it("a finished run whose upload failed uploads again after a reload", async () => {
    const play = await startPlay({ ...SPEED, startingScore: 501 });
    await enter(play, 60);
    expireClock(play);
    vi.mocked(appendBatch).mockRejectedValueOnce(new Error("offline"));
    await enter(play, 60);
    expect(completeSession).not.toHaveBeenCalled();
    const { stages, turns, timerExpiredAtVisit } = play.$store.game;
    expect(timerExpiredAtVisit).toBe(1);

    const resumed = await startPlay(
      { ...SPEED, startingScore: 501 },
      { stages, turns, timerExpired: true, timerExpiredAtVisit },
    );
    expect(resumed.finished).toBe(true);
    expect(completeSession).toHaveBeenCalledOnce();
  });

  it("a reload between expiry and the last visit still allows that visit", async () => {
    const play = await startPlay({ ...SPEED, startingScore: 501 });
    await enter(play, 60);
    expireClock(play);
    const { stages, turns, timerExpiredAtVisit } = play.$store.game;
    const resumed = await startPlay(
      { ...SPEED, startingScore: 501 },
      { stages, turns, timerExpired: true, timerExpiredAtVisit },
    );
    expect(resumed.finished).toBe(false);
    await enter(resumed, 60);
    expect(resumed.finished).toBe(true);
  });

  it("an undo past the expiry moves the stored visit count", async () => {
    const play = await startPlay({ ...SPEED, startingScore: 501 });
    await enter(play, 60);
    expireClock(play);
    play.undoVisit();
    expect(play.$store.game.timerExpiredAtVisit).toBe(0);
  });
});

describe("501_V3 closed-seat finish dialog", () => {
  it("offers only the dart counts that also open the leg", async () => {
    const play = await startPlay({ startingScore: 101, checkIn: "DOUBLE_IN" });
    await enter(play, 101);
    expect(play.showDoubleConfirm).toBe(true);
    expect(play.checkoutDartOptions()).toEqual({
      toFinish: [3],
      atDouble: [1],
    });
  });

  it("keeps the chart's counts under open in", async () => {
    const play = await startPlay({ startingScore: 101 });
    await enter(play, 101);
    expect(play.checkoutDartOptions().toFinish).toEqual([2, 3]);
  });
});
