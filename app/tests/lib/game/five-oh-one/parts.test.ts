import { describe, expect, it, vi } from "vitest";
import { fiveOhOneBot } from "@lib/game/five-oh-one/bot";
import { uploadEndedSpeedRun } from "@lib/game/five-oh-one/clock";
import {
  countdownConfigOf,
  rulesFor,
  visitDarts,
} from "@lib/game/five-oh-one/config";
import { fiveOhOneConfirms } from "@lib/game/five-oh-one/confirms";
import { keypadStepOf } from "@lib/game/five-oh-one/keypad-step";
import { fiveOhOneCheckoutReadouts } from "@lib/game/five-oh-one/checkout-readouts";
import { fiveOhOneHeader } from "@lib/game/five-oh-one/header";
import { fiveOhOneMatchReadouts } from "@lib/game/five-oh-one/match-readouts";
import { fiveOhOneOpeningReadouts } from "@lib/game/five-oh-one/opening-readouts";
import { fiveOhOneVisitReadouts } from "@lib/game/five-oh-one/visit-readouts";
import { fiveOhOneReadouts } from "@lib/game/five-oh-one/readouts";
import { fiveOhOneReplayWire } from "@lib/game/five-oh-one/replay";
import { fiveOhOneResultsTitle } from "@lib/game/five-oh-one/results";
import { fiveOhOneSeatResult } from "@lib/game/five-oh-one/seat-result";
import { fiveOhOneVisits } from "@lib/game/five-oh-one/visits";
import type {
  FiveOhOneAnySnapshot,
  FiveOhOnePlayContext,
  FiveOhOneResultsSnapshot,
  SeatFact,
} from "@lib/types";
import type { TurnFact } from "@modules/types";

const SEATS = [
  { participantRef: "p1", sideKey: "A", displayName: "Levi" },
  { participantRef: "p2", sideKey: "B", displayName: "Guest" },
] as SeatFact[];

const V1 = {
  startingScore: 501,
  legsToWin: 2,
  checkIn: "STRAIGHT_IN",
  checkOut: "DOUBLE_OUT",
  maxDartsPerTurn: 3,
  maxVisitScore: 180,
  seats: SEATS,
} as unknown as FiveOhOneAnySnapshot;

const v3 = (over: object = {}) =>
  ({
    startingScore: 501,
    legs: { mode: "FIRST_TO", count: 2 },
    sets: null,
    winByTwo: null,
    checkIn: "STRAIGHT_IN",
    checkOut: "DOUBLE_OUT",
    durationType: null,
    durationValue: null,
    maxDartsPerTurn: 3,
    maxVisitScore: 180,
    seats: SEATS,
    ...over,
  }) as unknown as FiveOhOneAnySnapshot;

const page = (config: FiveOhOneAnySnapshot | null, over: object = {}) =>
  ({
    ...fiveOhOneReadouts,
    ...fiveOhOneConfirms,
    ...fiveOhOneVisits,
    ...fiveOhOneBot,
    $store: {
      game: {
        configSnapshot: config,
        stages: [
          {
            clientKey: "leg-1",
            stageTypeKey: "LEG",
            parentClientKey: null,
            sequence: 1,
          },
        ],
        turns: [],
        seats: SEATS,
        inputModeKey: "QUICK_SCORE",
      },
    },
    ...over,
  }) as unknown as FiveOhOnePlayContext;

const visit = (participantRef: string, score: number) =>
  ({
    participantRef,
    scoreAttempted: score,
    totalScore: score,
    darts: [],
    stageClientKey: "leg-1",
  }) as unknown as TurnFact;

describe("config", () => {
  it("falls back to a standard game before the config loads", () => {
    expect(visitDarts(page(null))).toBe(3);
    expect(rulesFor(page(null)).outRule).toBe("DOUBLE_OUT");
  });

  it("has a clock only for Speed 501", () => {
    const clock = { durationType: "MINUTES", durationValue: 10 };
    expect(countdownConfigOf(v3(clock))).toEqual(clock);
    expect(countdownConfigOf(V1).durationValue).toBeNull();
  });
});

describe("keypadStepOf", () => {
  it.each([
    ["RECORD", V1, 100, 60],
    ["CONFIRM", V1, 100, 100],
    ["RECORD", V1, 169, 169],
    ["CONFIRM", v3(), 40, 40],
    ["FINISH", v3({ checkOut: "STRAIGHT_OUT" }), 40, 40],
  ] as const)("is %s (%#)", (step, config, remaining, score) => {
    expect(keypadStepOf(config, remaining, score, false)).toBe(step);
  });
});

describe("fiveOhOneReplayWire", () => {
  it("sends each version's own settings, never the seats", () => {
    expect(fiveOhOneReplayWire(V1)).toEqual({
      starting_score: 501,
      legs_to_win: 2,
    });
    expect(Object.keys(fiveOhOneReplayWire(v3()))).toEqual([
      "starting_score",
      "legs",
      "sets",
      "win_by_two",
      "check_in",
      "check_out",
      "duration_type",
      "duration_value",
    ]);
  });
});

describe("readouts", () => {
  it("joins the parts without one overriding another", () => {
    const parts = [
      fiveOhOneMatchReadouts,
      fiveOhOneHeader,
      fiveOhOneCheckoutReadouts,
      fiveOhOneOpeningReadouts,
      fiveOhOneVisitReadouts,
    ].flatMap((part) => Object.keys(part));
    expect(new Set(parts).size).toBe(parts.length);
    expect(Object.keys(fiveOhOneReadouts).sort()).toEqual(parts.sort());
  });

  it("reads every figure before the config loads", () => {
    const play = page(null);
    expect(play.state()).toBeNull();
    expect(play.subtitle()).toBe("");
    expect(play.setsTally()).toBe("");
    expect(play.legsToWin()).toBe(0);
    expect(play.remainingScore()).toBe(0);
    expect(play.legsWonFor("p1")).toBe(0);
    expect(play.checkoutHint()).toBe("");
    expect(play.average()).toBe("0.0");
    expect(play.previousScore()).toBe("—");
    expect(play.needsOpening()).toBe(false);
    expect(play.openingHint()).toBe("");
    expect(play.isSpeed()).toBe(false);
  });

  it("holds the turns of the open leg only", () => {
    const play = page(V1);
    const turns = play.$store.game.turns as TurnFact[];
    turns.push(visit("p1", 60), {
      ...visit("p1", 45),
      stageClientKey: "leg-0",
    });
    expect(play.turnsInCurrentLeg()).toHaveLength(1);
    expect(play.dartsThrownThisLegFor("p1")).toBe(3);
    play.$store.game.stages.length = 0;
    expect(play.turnsInCurrentLeg()).toEqual([]);
  });

  it("tells a closed seat what opens its leg", () => {
    const play = page(v3({ checkIn: "DOUBLE_IN" }));
    expect(play.openingHint()).toBe(
      "Not open · hit a double, then count from that dart",
    );
    play.$store.game.inputModeKey = "VISUAL_BOARD";
    expect(play.openingHint()).toBe("Not open · hit a double");
    expect(play.checkoutHint()).toBe("");
  });
});

describe("fiveOhOneSeatResult", () => {
  const result = (inputModeKey: string) =>
    fiveOhOneSeatResult(
      SEATS[0],
      [visit("p1", 60), visit("p2", 100)],
      1,
      3,
      inputModeKey,
      [
        { participantRef: "p1", darts: 15 },
        { participantRef: "p1", darts: 18 },
      ] as never,
      501,
      { inRule: "STRAIGHT_IN", outRule: "DOUBLE_OUT" },
    );

  it("reads the best and average leg, and no checkouts off the keypad", () => {
    expect(result("QUICK_SCORE")).toMatchObject({
      legsWon: 1,
      bestLeg: "15",
      averageDartsPerLeg: "16.5",
      checkoutPercentage: null,
    });
    expect(result("VISUAL_BOARD").checkoutPercentage).not.toBeNull();
  });
});

describe("fiveOhOneResultsTitle", () => {
  it("reads time, the winner or a finished match", () => {
    const title = (over: object) =>
      fiveOhOneResultsTitle(over as FiveOhOneResultsSnapshot, SEATS);
    expect(title({ isSpeed: true })).toBe("Time's up!");
    expect(title({ winningSideKey: "B" })).toBe("Guest wins the match!");
    expect(title({ winningSideKey: null })).toBe("Match complete");
    expect(fiveOhOneResultsTitle(null, SEATS)).toBe("Match complete");
  });
});

describe("uploadEndedSpeedRun", () => {
  const screen = (over: object = {}) => ({
    hasActiveSession: true,
    isSpeed: () => true,
    engine: { isComplete: () => true },
    finished: false,
    uploadAndCompleteSession: vi.fn(async () => {}),
    ...over,
  });

  it("finishes a run that ended before the reload", async () => {
    const ended = screen();
    await uploadEndedSpeedRun(ended as never);
    expect(ended.finished).toBe(true);
    expect(ended.uploadAndCompleteSession).toHaveBeenCalledOnce();
  });

  it.each([
    { hasActiveSession: false },
    { isSpeed: () => false },
    { engine: { isComplete: () => false } },
  ])("leaves any other page alone (%#)", async (over) => {
    const other = screen(over);
    await uploadEndedSpeedRun(other as never);
    expect(other.uploadAndCompleteSession).not.toHaveBeenCalled();
  });
});

describe("input while the page takes none", () => {
  it("ignores the bot, undo and a dialog that is not open", async () => {
    const play = page(V1, { engine: {}, finished: false });
    play.$store.game.timerPaused = true;
    await play.maybeRunBotVisit();
    play.undoVisit();
    play.cancelCheckout();
    play.cancelMatchFinish();
    await play.confirmMatchFinish();
    expect(play.$store.game.turns).toEqual([]);
  });
});
