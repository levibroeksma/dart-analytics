import {
  describe,
  it,
  expect,
  expectTypeOf,
  vi,
  beforeEach,
  afterEach,
} from "vitest";
// F27 Task 1: one-twenty-one-play.data.ts now imports currentFacts from
// play-lifecycle.ts instead of defining its own copy. Confirmed these
// assertions still hold unchanged.
// F27 Task 2: back()/abandonAndExit() now delegate to play-lifecycle.ts's
// shared playBack/playAbandonAndExit (timer.stop() passed as onAbandoned).
// Confirmed these assertions still hold unchanged.
// F27 Task 3: uploadAndCompleteSession() now delegates to play-lifecycle.ts's
// shared playUploadAndCompleteSession. Confirmed these assertions still
// hold unchanged.
// F27 Task 4: playAgain() now delegates to play-lifecycle.ts's shared
// runPlayAgain; resetForReplay is deleted. Confirmed these assertions
// still hold unchanged.
// X01 checkout-percentage Task 2: oneTwentyOneCheckoutVisits() moves out of
// this file into the shared modules/game/checkout-visits.module.ts, byte
// for byte -- statsFor() now imports it instead of defining it locally.
// Confirmed these assertions (including the VISUAL_BOARD checkoutPercentage
// test) still hold unchanged.
import { oneTwentyOnePlay } from "@lib/game/one-twenty-one-play.data";
import {
  BOT_PACING,
  botDartObservationAt,
  x01BotIntent,
} from "@lib/game/play-bot-seat";
import {
  oneTwentyOneEngineFactory,
  oneTwentyOneV2EngineFactory,
} from "@modules/game/one-twenty-one.engine.module";
import type { BotFlight } from "@lib/types";
import type { OneTwentyOnePlayContext } from "@lib/types";
import type { DartFact, TurnFact } from "@modules/types";
import * as sessionsApi from "@client/api/sessions";
import { shapeOf, sharedStateKeys } from "../../support/factory-shape";
import { singleSlotRecords } from "../../support/single-slot-records";

const dartRngIndices = vi.hoisted(() => [] as number[]);
vi.mock("@modules/dartbot/rng.module", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@modules/dartbot/rng.module")>();
  return {
    createDartRng: (seed: number, dartIndex: number) => {
      dartRngIndices.push(dartIndex);
      return actual.createDartRng(seed, dartIndex);
    },
  };
});

vi.mock("@client/api/sessions");

const segmentTimerInstances: Array<{
  options: Record<string, unknown>;
  start: ReturnType<typeof vi.fn>;
  stop: ReturnType<typeof vi.fn>;
  unlockAudio: ReturnType<typeof vi.fn>;
}> = [];

vi.mock("@modules/ui/segment-timer.module", () => ({
  SegmentTimer: vi.fn().mockImplementation(function (
    options: Record<string, unknown>,
  ) {
    const instance = {
      options,
      start: vi.fn(),
      stop: vi.fn(),
      unlockAudio: vi.fn(),
    };
    segmentTimerInstances.push(instance);
    return instance;
  }),
}));

const SEATS = [
  {
    participantRef: "participant-1",
    displayName: "Levi",
    sideKey: "A",
    participantTypeKey: "PLAYER" as const,
  },
];

const TWO_SEATS = [
  ...SEATS,
  {
    participantRef: "participant-2",
    displayName: "Guest",
    sideKey: "B",
    participantTypeKey: "GUEST" as const,
  },
];

const config = { seats: SEATS };

function baseStore(): OneTwentyOnePlayContext["$store"] {
  return {
    game: {
      ...singleSlotRecords(),
      get seats() {
        return this.configSnapshot?.seats ?? [];
      },
      rulesetVersionKey: "121_V1",
      sessionId: "session-1",
      templateRef: "tmpl-121-standard",
      configSnapshot: config,
      captureModeKey: "RECREATIONAL",
      inputModeKey: "QUICK_SCORE",
      stages: [],
      turns: [],
      timerRemainingMs: null,
      timerStartedAt: null,
      timerExpired: false,
      idempotencyKey: null,
      loading: false,
      recordFacts: vi.fn(function (
        this: OneTwentyOnePlayContext["$store"]["game"],
        facts,
      ) {
        this.stages = facts.stages;
        this.turns = facts.turns;
      }),
      setSessionModes: vi.fn(),
      reset: vi.fn(),
    },
    settings: { captureModeKey: "RECREATIONAL", inputModeKey: "QUICK_SCORE" },
  };
}

describe("oneTwentyOnePlay", () => {
  let store: OneTwentyOnePlayContext["$store"];

  beforeEach(() => {
    vi.clearAllMocks();
    store = baseStore();
  });

  function createPlay(
    overrides: Partial<OneTwentyOnePlayContext> = {},
  ): OneTwentyOnePlayContext {
    return {
      ...oneTwentyOnePlay(),
      $store: store,
      ...overrides,
    } as OneTwentyOnePlayContext;
  }

  describe("submitVisit / double confirm", () => {
    it("records an ordinary scoring visit immediately", async () => {
      const play = createPlay();
      play.engine = oneTwentyOneEngineFactory.create(config) as any;
      play.scoreInput.setValue("60");

      await play.submitVisit();

      expect(store.game.turns).toHaveLength(1);
      expect(store.game.turns[0].totalScore).toBe(60);
      expect(play.showDoubleConfirm).toBe(false);
    });

    it("opens the double-confirm dialog for a visit that would reach exactly zero via a real checkout path", async () => {
      const play = createPlay();
      play.engine = oneTwentyOneEngineFactory.create(config) as any;
      play.engine!.record({ scoreAttempted: 81 });
      store.game.recordFacts(play.engine!.facts());
      play.scoreInput.setValue("40");

      await play.submitVisit();

      expect(play.showDoubleConfirm).toBe(true);
      expect(store.game.turns).toHaveLength(1);
    });

    it("offers the counts the finished score's route allows, preselecting the shortest", async () => {
      const play = createPlay();
      play.engine = oneTwentyOneEngineFactory.create(config) as any;
      play.engine!.record({ scoreAttempted: 80 });
      store.game.recordFacts(play.engine!.facts());
      play.scoreInput.setValue("41");

      await play.submitVisit();

      expect(play.checkoutDartOptions.call(play)).toEqual({
        toFinish: [2, 3],
        atDouble: [1, 2],
      });
      expect(play.dartsToFinish).toBe(2);
      expect(play.dartsAtDouble).toBe(1);
    });

    it("surfaces the engine's rejection when the counts cannot be true", async () => {
      const play = createPlay();
      play.engine = oneTwentyOneEngineFactory.create(config) as any;
      play.engine!.record({ scoreAttempted: 80 });
      store.game.recordFacts(play.engine!.facts());
      play.scoreInput.setValue("41");
      await play.submitVisit();
      play.dartsToFinish = 1;

      await play.confirmDouble();

      expect(store.game.turns).toHaveLength(1);
      expect(play.error).toMatch(/at least 2 darts/);
    });

    it("confirmDouble records a checkout that only climbs the ladder immediately", async () => {
      const play = createPlay();
      play.engine = oneTwentyOneEngineFactory.create(config) as any;
      play.engine!.record({ scoreAttempted: 81 });
      play.pendingCheckoutScore = 40;
      play.showDoubleConfirm = true;

      await play.confirmDouble();

      expect(store.game.turns.at(-1)?.totalScore).toBe(40);
      expect(play.showDoubleConfirm).toBe(false);
      expect(play.showSessionFinishConfirm).toBe(false);
    });

    it("resets the active score to the new target's full value after a checkout, not the stale start target (#128)", async () => {
      const play = createPlay();
      play.engine = oneTwentyOneEngineFactory.create(config) as any;
      play.engine!.record({ scoreAttempted: 81 });
      play.pendingCheckoutScore = 40;
      play.showDoubleConfirm = true;

      await play.confirmDouble();

      expect(play.currentTargetLabel.call(play)).toBe("122");
      expect(play.remainingInAttempt.call(play)).toBe(122);
      expect(play.visitsThisAttempt.call(play)).toBe(0);
    });

    it("confirmDouble defers to the session-finish confirm for a checkout at the cap target", async () => {
      const play = createPlay();
      play.engine = oneTwentyOneEngineFactory.create(config) as any;
      for (let target = 121; target < 170; target += 1) {
        play.engine!.record({ scoreAttempted: target, finishedOnDouble: true });
      }
      store.game.recordFacts(play.engine!.facts());
      play.pendingCheckoutScore = 170;
      play.showDoubleConfirm = true;

      await play.confirmDouble();

      expect(play.showSessionFinishConfirm).toBe(true);
      expect(store.game.turns.at(-1)?.stageClientKey).not.toBeUndefined();
    });

    it("cancelCheckout restores the score to the keypad without recording", () => {
      const play = createPlay({
        pendingCheckoutScore: 40,
        showDoubleConfirm: true,
      });

      play.cancelCheckout();

      expect(play.scoreInput.value).toBe("40");
      expect(play.showDoubleConfirm).toBe(false);
      expect(store.game.turns).toHaveLength(0);
    });

    it("confirmDouble with no parked score records nothing and keeps the dialog open", async () => {
      const play = createPlay({ showDoubleConfirm: true });
      await play.init();
      play.showDoubleConfirm = true;

      await play.confirmDouble();

      expect(play.showDoubleConfirm).toBe(true);
      expect(play.showSessionFinishConfirm).toBe(false);
      expect(store.game.turns).toHaveLength(0);
    });

    it("cancelCheckout with no parked score leaves the open dialog and the keypad alone", () => {
      const play = createPlay({ showDoubleConfirm: true });
      play.scoreInput.setValue("12");

      play.cancelCheckout();

      expect(play.showDoubleConfirm).toBe(true);
      expect(play.scoreInput.value).toBe("12");
    });
  });

  describe("undoVisit", () => {
    it("undoes the last recorded visit and mirrors the fact log", async () => {
      const play = createPlay();
      play.engine = oneTwentyOneEngineFactory.create(config) as any;
      play.scoreInput.setValue("60");
      await play.submitVisit();
      expect(store.game.turns).toHaveLength(1);

      play.undoVisit();

      expect(store.game.turns).toHaveLength(0);
    });

    it("is a no-op while the session-finish confirm is open", async () => {
      const play = createPlay();
      play.engine = oneTwentyOneEngineFactory.create(config) as any;
      play.scoreInput.setValue("60");
      await play.submitVisit();
      play.showSessionFinishConfirm = true;

      play.undoVisit();

      expect(store.game.turns).toHaveLength(1);
    });
  });

  describe("uploadAndCompleteSession", () => {
    it("uploads the batch, completes the session, and snapshots the results", async () => {
      const play = createPlay();
      play.engine = oneTwentyOneEngineFactory.create(config) as any;
      for (let target = 121; target < 170; target += 1) {
        play.engine!.record({ scoreAttempted: target, finishedOnDouble: true });
      }
      play.engine!.record({ scoreAttempted: 170, finishedOnDouble: true });
      store.game.recordFacts(play.engine!.facts());
      vi.mocked(sessionsApi.appendBatch).mockResolvedValue(undefined as any);
      vi.mocked(sessionsApi.completeSession).mockResolvedValue({
        sessionId: "session-1",
        statusKey: "COMPLETED",
        completedAt: "2026-08-14T10:00:00Z",
      });

      await play.uploadAndCompleteSession();

      expect(play.completionStatus).toBe("succeeded");
      expect(play.resultsSnapshot?.target).toBe(170);
    });
  });

  describe("recordDart (board input)", () => {
    it("opens a visit and records one dart without closing it", async () => {
      const play = createPlay();
      play.engine = oneTwentyOneEngineFactory.create(config) as any;

      await play.recordDart.call(play, {
        hitTargetNumber: 20,
        hitZoneKey: "TREBLE",
        locationX: 0,
        locationY: -102,
      });

      expect(play.$store.game.turns).toHaveLength(1);
      expect(play.$store.game.turns[0].completedAt).toBeNull();
      expect(play.remainingInAttempt.call(play)).toBe(61);
    });

    it("closes the visit on the third dart", async () => {
      const play = createPlay();
      play.engine = oneTwentyOneEngineFactory.create(config) as any;

      await play.recordDart.call(play, {
        hitTargetNumber: 1,
        hitZoneKey: "SINGLE",
        locationX: 1,
        locationY: 1,
      });
      await play.recordDart.call(play, {
        hitTargetNumber: 1,
        hitZoneKey: "SINGLE",
        locationX: 1,
        locationY: 1,
      });
      await play.recordDart.call(play, {
        hitTargetNumber: 1,
        hitZoneKey: "SINGLE",
        locationX: 1,
        locationY: 1,
      });

      expect(play.$store.game.turns[0].completedAt).not.toBeNull();
      expect(play.$store.game.turns[0].darts).toHaveLength(3);
    });

    it("undo removes one dart at a time, not the whole visit", async () => {
      const play = createPlay();
      play.engine = oneTwentyOneEngineFactory.create(config) as any;
      await play.recordDart.call(play, {
        hitTargetNumber: 1,
        hitZoneKey: "SINGLE",
        locationX: 1,
        locationY: 1,
      });
      await play.recordDart.call(play, {
        hitTargetNumber: 1,
        hitZoneKey: "SINGLE",
        locationX: 1,
        locationY: 1,
      });

      play.undoVisit.call(play);

      expect(play.$store.game.turns).toHaveLength(1);
      expect(play.$store.game.turns[0].darts).toHaveLength(1);
    });

    it("dashes the checkout rate when a VISUAL_BOARD sequence never produces a genuine checkout attempt", async () => {
      vi.mocked(sessionsApi.appendBatch).mockResolvedValue(undefined as any);
      vi.mocked(sessionsApi.completeSession).mockResolvedValue({
        sessionId: "session-1",
        statusKey: "COMPLETED",
        completedAt: "2026-09-05T10:00:00Z",
      });
      store.game.inputModeKey = "VISUAL_BOARD";
      const play = createPlay();
      play.engine = oneTwentyOneEngineFactory.create(config) as any;

      // VISUAL_BOARD scoring is derived from location, not the caller's
      // `hitTargetNumber`/`hitZoneKey` -- both of these darts land at
      // (0, -102), so both score T20 regardless of the 13/14 stated here.
      // Starting target 121 (odd) is never directly finishable, so the
      // first T20 (121 -> 61, still odd) is not an attempt; the second T20
      // busts the visit (61 -> 1) without ever reaching a finishable
      // remaining, so it is not an attempt either. The bust resets the
      // seat back to 121 for a fresh visit, and the third dart (inner
      // single 20, remaining 121) is once again not directly finishable.
      // No dart in the sequence is ever a genuine checkout attempt, so the
      // rate has nothing to report.
      await play.recordDart.call(play, {
        hitTargetNumber: 13,
        hitZoneKey: "TREBLE",
        locationX: 0,
        locationY: -102,
      });
      await play.recordDart.call(play, {
        hitTargetNumber: 14,
        hitZoneKey: "TREBLE",
        locationX: 0,
        locationY: -102,
      });
      await play.recordDart.call(play, {
        hitTargetNumber: 20,
        hitZoneKey: "INNER_SINGLE",
        locationX: 0,
        locationY: -50,
      });
      store.game.recordFacts(play.engine!.facts());

      await play.uploadAndCompleteSession();

      const [seat] = play.resultsSnapshot!.seats;
      expect(seat.checkoutPercentage).toBe("—");
    });

    it("reports a checkout rate from a VISUAL_BOARD sequence with genuine missed checkout attempts", async () => {
      vi.mocked(sessionsApi.appendBatch).mockResolvedValue(undefined as any);
      vi.mocked(sessionsApi.completeSession).mockResolvedValue({
        sessionId: "session-1",
        statusKey: "COMPLETED",
        completedAt: "2026-09-05T10:00:00Z",
      });
      store.game.inputModeKey = "VISUAL_BOARD";
      const play = createPlay();
      play.engine = oneTwentyOneEngineFactory.create(config) as any;

      // Board landmarks, as in five-oh-one-play.data.test.ts: (0, -102) is
      // treble 20, (0, -50) inner single 20; (15.45, -47.55) is inner
      // single 1 (sector 1 sits 18 degrees clockwise of 20).
      const T20 = {
        hitTargetNumber: 20,
        hitZoneKey: "TREBLE" as const,
        locationX: 0,
        locationY: -102,
      };
      const S20 = {
        hitTargetNumber: 20,
        hitZoneKey: "INNER_SINGLE" as const,
        locationX: 0,
        locationY: -50,
      };
      const S1 = {
        hitTargetNumber: 1,
        hitZoneKey: "INNER_SINGLE" as const,
        locationX: 15.45,
        locationY: -47.55,
      };

      // Visit 1: T20 (121 -> 61), S1 (-> 60), S20 (-> 40). None of the
      // three is thrown at a directly-finishable remaining (121, 61, 60),
      // so none is an attempt. The next visit opens at 40, which D20
      // finishes.
      await play.recordDart.call(play, T20);
      await play.recordDart.call(play, S1);
      await play.recordDart.call(play, S20);
      // Visit 2: S20 at 40 -> 20 is a genuine attempt at D20 that lands on
      // sector 20 without doubling: a miss. S20 at 20 -> 0 is an attempt
      // at D10 with no double: a miss, and it busts the visit.
      await play.recordDart.call(play, S20);
      await play.recordDart.call(play, S20);
      store.game.recordFacts(play.engine!.facts());

      await play.uploadAndCompleteSession();

      const [seat] = play.resultsSnapshot!.seats;
      // Two attempts, zero hits -- a rate, not the dash the no-attempt
      // sequence above resolves to.
      expect(seat.checkoutPercentage).toBe("0.00%");
    });
  });

  describe("checkoutHint", () => {
    it("shows the 3-dart route when the visit has not started", () => {
      const play = createPlay();
      play.engine = oneTwentyOneEngineFactory.create(config) as any;

      expect(play.checkoutHint.call(play)).toBe("T20 T11 D14");
    });

    it("goes blank once the open visit has too few darts left for the route", async () => {
      const play = createPlay();
      play.engine = oneTwentyOneEngineFactory.create(config) as any;

      await play.recordDart.call(play, {
        hitTargetNumber: null,
        hitZoneKey: "MISS",
        locationX: null,
        locationY: null,
      });
      await play.recordDart.call(play, {
        hitTargetNumber: null,
        hitZoneKey: "MISS",
        locationX: null,
        locationY: null,
      });

      expect(play.checkoutHint.call(play)).toBe("");
    });

    it("still shows a route reachable with the darts left", async () => {
      const play = createPlay();
      play.engine = oneTwentyOneEngineFactory.create(config) as any;
      play.engine!.record({ scoreAttempted: 81 });
      store.game.recordFacts(play.engine!.facts());

      await play.recordDart.call(play, {
        hitTargetNumber: null,
        hitZoneKey: "MISS",
        locationX: null,
        locationY: null,
      });
      await play.recordDart.call(play, {
        hitTargetNumber: null,
        hitZoneKey: "MISS",
        locationX: null,
        locationY: null,
      });

      expect(play.checkoutHint.call(play)).toBe("D20");
    });

    it("shows a route the last dart of the visit can actually throw, not the longer curated one (#291)", async () => {
      const play = createPlay();
      play.engine = oneTwentyOneEngineFactory.create(config) as any;
      play.engine!.record({ scoreAttempted: 71 });
      store.game.recordFacts(play.engine!.facts());

      await play.recordDart.call(play, {
        hitTargetNumber: null,
        hitZoneKey: "MISS",
        locationX: null,
        locationY: null,
      });
      await play.recordDart.call(play, {
        hitTargetNumber: null,
        hitZoneKey: "MISS",
        locationX: null,
        locationY: null,
      });

      expect(play.checkoutHint.call(play)).toBe("BULL");
    });

    it("is empty when checkout hints are disabled, even with a valid route", () => {
      const play = createPlay({
        $store: { ...store, checkoutHints: { enabled: false } },
      });
      play.engine = oneTwentyOneEngineFactory.create(config) as any;

      expect(play.checkoutHint.call(play)).toBe("");
    });
  });

  describe("recordDart — reveal-then-clear board markers", () => {
    beforeEach(() => {
      vi.useFakeTimers();
    });
    afterEach(() => {
      vi.useRealTimers();
    });

    it("keeps the closed visit's markers visible, then clears them after 1500ms", async () => {
      const play = createPlay();
      play.engine = oneTwentyOneEngineFactory.create(config) as any;

      await play.recordDart.call(play, {
        hitTargetNumber: 1,
        hitZoneKey: "SINGLE",
        locationX: 1,
        locationY: 1,
      });
      await play.recordDart.call(play, {
        hitTargetNumber: 1,
        hitZoneKey: "SINGLE",
        locationX: 1,
        locationY: 1,
      });
      await play.recordDart.call(play, {
        hitTargetNumber: 1,
        hitZoneKey: "SINGLE",
        locationX: 1,
        locationY: 1,
      });

      const clientKey = store.game.turns[0].clientKey;
      expect(play.hiddenTurnKey).toBeNull();
      // Reviewed against board-input.data.ts's getTurns() generalization: this
      // still reads the store's turns through the now-parameterized accessor.
      expect(play.visitMarkers.call(play)).not.toEqual([]);

      vi.advanceTimersByTime(1500);

      expect(play.hiddenTurnKey).toBe(clientKey);
      expect(play.visitMarkers.call(play)).toEqual([]);
    });

    it("undoVisit cancels a pending hide timer so a reopened visit stays visible", async () => {
      const play = createPlay();
      play.engine = oneTwentyOneEngineFactory.create(config) as any;

      await play.recordDart.call(play, {
        hitTargetNumber: 1,
        hitZoneKey: "SINGLE",
        locationX: 1,
        locationY: 1,
      });
      await play.recordDart.call(play, {
        hitTargetNumber: 1,
        hitZoneKey: "SINGLE",
        locationX: 1,
        locationY: 1,
      });
      await play.recordDart.call(play, {
        hitTargetNumber: 1,
        hitZoneKey: "SINGLE",
        locationX: 1,
        locationY: 1,
      });

      vi.advanceTimersByTime(1000);
      play.undoVisit();
      vi.advanceTimersByTime(1000);

      expect(play.hiddenTurnKey).toBeNull();
    });
  });

  describe("recordDart — session-ending checkout defers to the confirm dialog", () => {
    it("records the dart, then opens showSessionFinishConfirm", async () => {
      const play = createPlay();
      const engine = oneTwentyOneEngineFactory.create(config) as any;
      for (let target = 121; target < 170; target += 1) {
        engine.record({ scoreAttempted: target, finishedOnDouble: true });
      }
      // Only a genuine DOUBLE dart checks a board visit out (matches
      // `five-oh-one.engine.module.ts`'s own rule), and the max reachable
      // via 3 darts ending on a double is 160 — so this keypad visit brings
      // the remaining total from 170 down to 40 first, leaving exactly one
      // D20 (40) to finish it.
      engine.record({ scoreAttempted: 130 });
      play.engine = engine;
      play.$store.game.recordFacts(engine.facts());

      await play.recordDart.call(play, {
        hitTargetNumber: 20,
        hitZoneKey: "DOUBLE",
        locationX: 0,
        locationY: -166,
      });

      expect(play.showSessionFinishConfirm).toBe(true);
      expect(play.pendingDartObservation).toEqual({
        hitTargetNumber: 20,
        hitZoneKey: "DOUBLE",
        locationX: 0,
        locationY: -166,
      });
      expect(play.finished).toBe(false);
      expect(play.$store.game.turns.at(-1)?.darts.at(-1)?.hitZoneKey).toBe(
        "DOUBLE",
      );
      expect(play.remainingInAttempt()).toBe(0);
    });

    it("confirmSessionFinish records the deferred dart and finishes", async () => {
      vi.mocked(sessionsApi.appendBatch).mockResolvedValue({
        created: { stages: 1, turns: 1, darts: 1 },
      } as any);
      vi.mocked(sessionsApi.completeSession).mockResolvedValue({
        sessionId: "session-1",
        statusKey: "COMPLETED",
        completedAt: "now",
      } as any);

      const play = createPlay();
      const engine = oneTwentyOneEngineFactory.create(config) as any;
      for (let target = 121; target < 170; target += 1) {
        engine.record({ scoreAttempted: target, finishedOnDouble: true });
      }
      // Only a genuine DOUBLE dart checks a board visit out (matches
      // `five-oh-one.engine.module.ts`'s own rule), and the max reachable
      // via 3 darts ending on a double is 160 — so this keypad visit brings
      // the remaining total from 170 down to 40 first, leaving exactly one
      // D20 (40) to finish it.
      engine.record({ scoreAttempted: 130 });
      play.engine = engine;
      play.$store.game.recordFacts(engine.facts());
      await play.recordDart.call(play, {
        hitTargetNumber: 20,
        hitZoneKey: "DOUBLE",
        locationX: 0,
        locationY: -166,
      });

      await play.confirmSessionFinish.call(play);

      expect(play.showSessionFinishConfirm).toBe(false);
      expect(play.pendingDartObservation).toBeNull();
      expect(play.finished).toBe(true);
      expect(play.$store.game.turns.at(-1)?.darts).toHaveLength(1);
    });

    it("cancelSessionFinish undoes the deferred dart", async () => {
      const play = createPlay();
      const engine = oneTwentyOneEngineFactory.create(config) as any;
      for (let target = 121; target < 170; target += 1) {
        engine.record({ scoreAttempted: target, finishedOnDouble: true });
      }
      // Only a genuine DOUBLE dart checks a board visit out (matches
      // `five-oh-one.engine.module.ts`'s own rule), and the max reachable
      // via 3 darts ending on a double is 160 — so this keypad visit brings
      // the remaining total from 170 down to 40 first, leaving exactly one
      // D20 (40) to finish it.
      engine.record({ scoreAttempted: 130 });
      play.engine = engine;
      play.$store.game.recordFacts(engine.facts());
      const turnCountBefore = play.$store.game.turns.length;
      await play.recordDart.call(play, {
        hitTargetNumber: 20,
        hitZoneKey: "DOUBLE",
        locationX: 0,
        locationY: -166,
      });

      play.cancelSessionFinish.call(play);

      expect(play.showSessionFinishConfirm).toBe(false);
      expect(play.pendingDartObservation).toBeNull();
      expect(play.$store.game.turns).toHaveLength(turnCountBefore);
      expect(play.remainingInAttempt()).toBe(40);
      expect(play.finished).toBe(false);
    });
  });

  describe("playAgain", () => {
    it("replays a 1v1 match with both seats, engine-seated on the NEW session's refs", async () => {
      store.game.configSnapshot = { seats: TWO_SEATS };
      const play = createPlay();
      play.completionStatus = "succeeded";
      play.finished = true;
      vi.mocked(sessionsApi.createSession).mockResolvedValue({
        sessionId: "new-session",
        participants: [
          {
            ref: "new-participant-1",
            displayName: "Levi",
            participantTypeKey: "PLAYER",
          },
          {
            ref: "new-participant-2",
            displayName: "Guest",
            participantTypeKey: "GUEST",
          },
        ],
      } as any);

      await play.playAgain();

      expect(
        vi.mocked(sessionsApi.createSession).mock.calls[0][0].participants,
      ).toEqual([
        { participantTypeKey: "PLAYER", sideKey: "A" },
        { participantTypeKey: "GUEST", displayName: "Guest", sideKey: "B" },
      ]);
      expect(
        play.engine?.state().seats.map((seat) => seat.participantRef),
      ).toEqual(["new-participant-1", "new-participant-2"]);
    });

    it("a solo replay still seats one participant and sends no participants field", async () => {
      const play = createPlay();
      play.completionStatus = "succeeded";
      play.finished = true;
      vi.mocked(sessionsApi.createSession).mockResolvedValue({
        sessionId: "new-session",
        participants: [
          {
            ref: "new-participant",
            displayName: "Levi",
            participantTypeKey: "PLAYER",
          },
        ],
      } as any);

      await play.playAgain();

      expect(
        vi.mocked(sessionsApi.createSession).mock.calls[0][0].participants,
      ).toBeUndefined();
      expect(
        play.engine?.state().seats.map((seat) => seat.participantRef),
      ).toEqual(["new-participant"]);
    });
  });
});

describe("oneTwentyOnePlay — per-seat accessors", () => {
  it("currentTargetLabelFor and remainingInAttemptFor read the named seat", () => {
    const ctx = oneTwentyOnePlay() as unknown as {
      $store: {
        game: {
          configSnapshot: { seats: unknown[] };
          stages: unknown[];
          turns: unknown[];
        };
      };
      state: () => {
        activeParticipantRef: string;
        seats: {
          participantRef: string;
          currentTarget: number;
          remainingInAttempt: number;
        }[];
      } | null;
      currentTargetLabelFor: (seatRef: string) => string;
      remainingInAttemptFor: (seatRef: string) => number;
    };
    ctx.$store = {
      game: {
        configSnapshot: {
          seats: [
            {
              participantRef: "p1",
              displayName: "A",
              sideKey: "A",
              participantTypeKey: "PLAYER",
            },
            {
              participantRef: "p2",
              displayName: "B",
              sideKey: "B",
              participantTypeKey: "GUEST",
            },
          ],
        },
        stages: [
          {
            clientKey: "round-1",
            stageTypeKey: "ROUND",
            parentClientKey: null,
            sequence: 1,
          },
        ],
        turns: [],
      },
    };
    expect(ctx.currentTargetLabelFor("p1")).toBe("121");
    expect(ctx.remainingInAttemptFor("p1")).toBe(121);
  });

  it("returns empty/zero defaults with no config snapshot", () => {
    const ctx = oneTwentyOnePlay() as unknown as {
      $store: { game: { configSnapshot: null } };
      state: () => null;
      currentTargetLabel: () => string;
    };
    ctx.$store = { game: { configSnapshot: null } };
    expect(ctx.state()).toBeNull();
  });
});

describe("oneTwentyOnePlay — 121_V2 resume/replay and round/time UI", () => {
  let store: OneTwentyOnePlayContext["$store"];

  beforeEach(() => {
    vi.clearAllMocks();
    store = baseStore();
  });

  function createPlay(
    overrides: Partial<OneTwentyOnePlayContext> = {},
  ): OneTwentyOnePlayContext {
    return {
      ...oneTwentyOnePlay(),
      $store: store,
      ...overrides,
    } as OneTwentyOnePlayContext;
  }

  it("shows no session for a session held elsewhere, never abandoning it", async () => {
    vi.mocked(sessionsApi.fetchActiveSessions).mockResolvedValue([
      { sessionId: "other-device", gameTypeKey: "ONE_TWENTY_ONE" } as any,
    ]);
    const play = createPlay();

    await play.init();

    expect(sessionsApi.completeSession).not.toHaveBeenCalled();
    expect(store.game.reset).not.toHaveBeenCalled();
    expect(play.reconciliationFailed).toBe(false);
    expect(play.hasActiveSession).toBe(false);
    expect(play.engine).toBeNull();
  });

  describe("resumeEngine — version-aware", () => {
    it("resumes a 121_V2 session", async () => {
      store.game.rulesetVersionKey = "121_V2";
      store.game.configSnapshot = {
        seats: SEATS,
        durationType: "ROUNDS",
        durationValue: 10,
      } as any;
      vi.mocked(sessionsApi.fetchActiveSessions).mockResolvedValue([
        { sessionId: "session-1", gameTypeKey: "ONE_TWENTY_ONE" } as any,
      ]);
      const play = createPlay();

      await play.init();

      expect(play.hasActiveSession).toBe(true);
      expect(play.engine).not.toBeNull();
    });

    it("refuses to resume a session under a different game's ruleset key", async () => {
      store.game.rulesetVersionKey = "SCORE_TRAINING_V1" as any;
      vi.mocked(sessionsApi.fetchActiveSessions).mockResolvedValue([
        { sessionId: "session-1", gameTypeKey: "ONE_TWENTY_ONE" } as any,
      ]);
      const play = createPlay();

      await play.init();

      expect(play.hasActiveSession).toBe(false);
    });
  });

  describe("playAgain — version-aware", () => {
    it("a MINUTES replay stops the old countdown and starts a fresh one", async () => {
      store.game.rulesetVersionKey = "121_V2";
      store.game.configSnapshot = {
        seats: SEATS,
        durationType: "MINUTES",
        durationValue: 10,
      } as any;
      const play = createPlay();
      const old = { stop: vi.fn() } as any;
      play.timer = old;
      segmentTimerInstances.length = 0;
      vi.mocked(sessionsApi.createSession).mockResolvedValue({
        sessionId: "new-session-id",
        participants: [
          {
            ref: "participant-1",
            displayName: "Levi",
            participantTypeKey: "PLAYER",
          },
        ],
      } as any);

      await play.playAgain();

      expect(old.stop).toHaveBeenCalledOnce();
      expect(segmentTimerInstances).toHaveLength(1);
      expect(play.timer).toBe(segmentTimerInstances[0]);
      expect(segmentTimerInstances[0].start).toHaveBeenCalledOnce();
      expect(store.game.timerRemainingMs).toBe(10 * 60000);
    });

    it("replays a 121_V2 session against 121_V2, carrying its own duration config", async () => {
      store.game.rulesetVersionKey = "121_V2";
      store.game.configSnapshot = {
        seats: SEATS,
        durationType: "ROUNDS",
        durationValue: 10,
      } as any;
      const play = createPlay({
        resultsSnapshot: {
          target: 130,
          winningSideKey: null,
          status: "COMPLETE",
          seats: [
            {
              participantRef: "participant-1",
              sideKey: "A",
              target: 130,
              visits: 5,
              average: 40,
              checkoutPercentage: null,
            },
          ],
        },
      });
      vi.mocked(sessionsApi.createSession).mockResolvedValue({
        sessionId: "new-session-id",
        participants: [
          {
            ref: "participant-1",
            displayName: "Levi",
            participantTypeKey: "PLAYER",
          },
        ],
      } as any);

      await play.playAgain();

      expect(sessionsApi.createSession).toHaveBeenCalledWith(
        expect.objectContaining({ rulesetVersionKey: "121_V2" }),
      );
    });

    it("replays a 121_V3 session with every rule setting it was played under", async () => {
      const rules = {
        durationType: "ROUNDS",
        durationValue: 20,
        dartBudget: 3,
        failRule: "HARD",
        safehouse: true,
      };
      store.game.rulesetVersionKey = "121_V3";
      store.game.configSnapshot = { seats: SEATS, ...rules } as any;
      vi.mocked(sessionsApi.createSession).mockResolvedValue({
        sessionId: "new-session-id",
        participants: [
          {
            ref: "participant-1",
            displayName: "Levi",
            participantTypeKey: "PLAYER",
          },
        ],
      } as any);

      await createPlay().playAgain();

      expect(sessionsApi.createSession).toHaveBeenCalledWith(
        expect.objectContaining({
          rulesetVersionKey: "121_V3",
          config: expect.objectContaining({
            overrides: {
              duration_type: "ROUNDS",
              duration_value: 20,
              dart_budget: 3,
              fail_rule: "HARD",
              safehouse: true,
            },
          }),
        }),
      );
      expect(store.game.configSnapshot).toMatchObject(rules);
    });

    it("replays a 121_V1 session against 121_V1", async () => {
      const play = createPlay({
        resultsSnapshot: {
          target: 170,
          winningSideKey: null,
          status: "WON",
          seats: [
            {
              participantRef: "participant-1",
              sideKey: "A",
              target: 170,
              visits: 5,
              average: 40,
              checkoutPercentage: null,
            },
          ],
        },
      });
      vi.mocked(sessionsApi.createSession).mockResolvedValue({
        sessionId: "new-session-id",
        participants: [
          {
            ref: "participant-1",
            displayName: "Levi",
            participantTypeKey: "PLAYER",
          },
        ],
      } as any);

      await play.playAgain();

      expect(sessionsApi.createSession).toHaveBeenCalledWith(
        expect.objectContaining({ rulesetVersionKey: "121_V1" }),
      );
    });

    it("does nothing for a ruleset key this shared play page cannot resume", async () => {
      store.game.rulesetVersionKey = "SCORE_TRAINING_V1" as any;
      const play = createPlay();

      await play.playAgain();

      expect(sessionsApi.createSession).not.toHaveBeenCalled();
    });
  });

  describe("remainingLabel", () => {
    it("remainingLabel formats $store.game.timerRemainingMs as mm:ss", () => {
      store.game.timerRemainingMs = 65000;
      const play = createPlay();
      expect(play.remainingLabel()).toBe("01:05");
    });
  });

  describe("computeStats target — generalizes off the owner seat's ladder position", () => {
    it("reports the ladder position reached at a ROUNDS completion, not a hardcoded 170", async () => {
      store.game.configSnapshot = {
        seats: SEATS,
        durationType: "ROUNDS",
        durationValue: 1,
      } as any;
      store.game.rulesetVersionKey = "121_V2";
      vi.mocked(sessionsApi.appendBatch).mockResolvedValue(undefined as any);
      vi.mocked(sessionsApi.completeSession).mockResolvedValue({
        sessionId: "session-1",
        statusKey: "COMPLETED",
        completedAt: "2026-08-14T10:00:00Z",
      });
      const play = createPlay();
      play.engine = oneTwentyOneV2EngineFactory.create(
        store.game.configSnapshot as any,
      ) as any;
      play.engine!.record({ scoreAttempted: 121, finishedOnDouble: true });
      store.game.recordFacts(play.engine!.facts());

      await play.uploadAndCompleteSession();

      expect(play.resultsSnapshot?.target).toBe(122);
      expect(play.resultsSnapshot?.status).toBe("COMPLETE");
      expect(play.resultsTitle()).toBe("Session complete");
    });

    it("still reports 170 and status WON for a genuine cap checkout", async () => {
      vi.mocked(sessionsApi.appendBatch).mockResolvedValue(undefined as any);
      vi.mocked(sessionsApi.completeSession).mockResolvedValue({
        sessionId: "session-1",
        statusKey: "COMPLETED",
        completedAt: "2026-08-14T10:00:00Z",
      });
      const play = createPlay();
      play.engine = oneTwentyOneEngineFactory.create(config) as any;
      for (let target = 121; target < 170; target++) {
        play.engine!.record({ scoreAttempted: target, finishedOnDouble: true });
      }
      play.engine!.record({ scoreAttempted: 170, finishedOnDouble: true });
      store.game.recordFacts(play.engine!.facts());

      await play.uploadAndCompleteSession();

      expect(play.resultsSnapshot?.target).toBe(170);
      expect(play.resultsSnapshot?.status).toBe("WON");
      expect(play.resultsTitle()).toBe("170 checked out!");
    });

    it("computes both seats' own visits/average/target independently in a 1v1 match", async () => {
      vi.mocked(sessionsApi.appendBatch).mockResolvedValue(undefined as any);
      vi.mocked(sessionsApi.completeSession).mockResolvedValue({
        sessionId: "session-1",
        statusKey: "COMPLETED",
        completedAt: "2026-08-14T10:00:00Z",
      });
      store.game.configSnapshot = { seats: TWO_SEATS } as any;
      const play = createPlay();
      play.engine = oneTwentyOneEngineFactory.create(
        store.game.configSnapshot as any,
      ) as any;
      play.engine!.record({ scoreAttempted: 100, finishedOnDouble: false });
      play.engine!.record({ scoreAttempted: 80, finishedOnDouble: false });
      store.game.recordFacts(play.engine!.facts());

      await play.uploadAndCompleteSession();

      expect(play.resultsSnapshot?.seats).toEqual([
        {
          participantRef: "participant-1",
          sideKey: "A",
          target: 121,
          visits: 1,
          average: 100,
          checkoutPercentage: null,
        },
        {
          participantRef: "participant-2",
          sideKey: "B",
          target: 121,
          visits: 1,
          average: 80,
          checkoutPercentage: null,
        },
      ]);
    });
  });
});

describe("oneTwentyOnePlay — pause/resume (121_V2 MINUTES)", () => {
  let store: OneTwentyOnePlayContext["$store"];

  beforeEach(() => {
    vi.clearAllMocks();
    segmentTimerInstances.length = 0;
    store = baseStore();
    store.game.rulesetVersionKey = "121_V2";
    store.game.configSnapshot = {
      seats: SEATS,
      durationType: "MINUTES",
      durationValue: 15,
    } as any;
    vi.mocked(sessionsApi.fetchActiveSessions).mockResolvedValue([
      { sessionId: "session-1", gameTypeKey: "ONE_TWENTY_ONE" } as any,
    ]);
  });

  function createPlay(
    overrides: Partial<OneTwentyOnePlayContext> = {},
  ): OneTwentyOnePlayContext {
    return {
      ...oneTwentyOnePlay(),
      $store: store,
      ...overrides,
    } as OneTwentyOnePlayContext;
  }

  it("stops the timer and sets timerPaused", async () => {
    const play = createPlay();
    await play.init();

    play.togglePause();

    expect(segmentTimerInstances[0].stop).toHaveBeenCalledTimes(1);
    expect(store.game.timerPaused).toBe(true);
  });

  it("resumes the timer and clears timerPaused", async () => {
    const play = createPlay();
    await play.init();
    play.togglePause();

    play.togglePause();

    expect(segmentTimerInstances[0].start).toHaveBeenCalledTimes(2);
    expect(store.game.timerPaused).toBe(false);
  });

  it("leaves a persisted-paused timer stopped on reload instead of auto-resuming it", async () => {
    store.game.timerRemainingMs = 5 * 60 * 1000;
    store.game.timerPaused = true;
    const play = createPlay();

    await play.init();

    const instance = segmentTimerInstances[0];
    expect(instance.start).toHaveBeenCalledTimes(1);
    expect(instance.stop).toHaveBeenCalledTimes(1);
    expect(store.game.timerRemainingMs).toBe(5 * 60 * 1000);
  });

  it("submitVisit does nothing while paused", async () => {
    const play = createPlay();
    await play.init();
    play.togglePause();
    play.scoreInput.setValue("40");

    await play.submitVisit();

    expect(store.game.turns).toHaveLength(0);
  });

  it("recordDart does nothing while paused", async () => {
    const play = createPlay();
    await play.init();
    play.togglePause();

    await play.recordDart({
      hitTargetNumber: 1,
      hitZoneKey: "SINGLE",
      locationX: 1,
      locationY: 1,
    });

    expect(store.game.turns).toHaveLength(0);
  });

  it.each(["showDoubleConfirm", "showSessionFinishConfirm"] as const)(
    "submitVisit does nothing while %s is open",
    async (confirm) => {
      const play = createPlay();
      await play.init();
      play[confirm] = true;
      play.scoreInput.setValue("40");

      await play.submitVisit();

      expect(store.game.turns).toHaveLength(0);
    },
  );

  it("undoVisit does nothing while paused", async () => {
    const play = createPlay();
    await play.init();
    play.engine = oneTwentyOneV2EngineFactory.create(
      store.game.configSnapshot as any,
    ) as any;
    play.engine!.record({ scoreAttempted: 60 });
    store.game.recordFacts(play.engine!.facts());
    play.togglePause();

    play.undoVisit();

    expect(store.game.turns).toHaveLength(1);
  });

  /**
   * init()'s own auto-resume/auto-start has no preceding user gesture of
   * its own (#307) — this is why `submitVisit()`/`recordDart()`, the
   * genuine click/board-tap handlers, unlock audio themselves rather than
   * relying on init() having done it.
   */
  it("submitVisit() unlocks the timer's audio synchronously", async () => {
    const play = createPlay();
    await play.init();
    const instance = segmentTimerInstances[0];
    instance.unlockAudio.mockClear();

    play.scoreInput.setValue("40");
    await play.submitVisit();

    expect(instance.unlockAudio).toHaveBeenCalled();
  });

  it("recordDart() unlocks the timer's audio synchronously", async () => {
    const play = createPlay();
    await play.init();
    play.engine = oneTwentyOneV2EngineFactory.create(
      store.game.configSnapshot as any,
    ) as any;
    const instance = segmentTimerInstances[0];
    instance.unlockAudio.mockClear();

    await play.recordDart({
      hitTargetNumber: 1,
      hitZoneKey: "SINGLE",
      locationX: 1,
      locationY: 1,
    });

    expect(instance.unlockAudio).toHaveBeenCalled();
  });
});

describe("oneTwentyOnePlay — DartBot opponent", () => {
  const BOT_REF = "bot-1";
  const HUMAN_REF = "human-1";

  function seatsWithBot() {
    return [
      {
        participantRef: HUMAN_REF,
        displayName: "Levi",
        sideKey: "A",
        participantTypeKey: "PLAYER" as const,
      },
      {
        participantRef: BOT_REF,
        displayName: "DartBot",
        sideKey: "B",
        participantTypeKey: "DARTBOT" as const,
        dartbot: { level: 8, seed: 424242, levelSource: "MANUAL" as const },
      },
    ];
  }

  function botConfig() {
    return { seats: seatsWithBot() };
  }

  let store: OneTwentyOnePlayContext["$store"];

  beforeEach(() => {
    vi.clearAllMocks();
    store = baseStore();
    store.game.configSnapshot = botConfig();
    vi.mocked(sessionsApi.fetchActiveSessions).mockResolvedValue([
      { sessionId: "session-1", gameTypeKey: "ONE_TWENTY_ONE" } as any,
    ]);
  });

  function createPlay(
    overrides: Partial<OneTwentyOnePlayContext> = {},
  ): OneTwentyOnePlayContext {
    return {
      ...oneTwentyOnePlay(),
      $store: store,
      ...overrides,
    } as OneTwentyOnePlayContext;
  }

  it("paces the bot's darts with the shared BOT_PACING", async () => {
    vi.useFakeTimers();
    const setTimeoutSpy = vi.spyOn(globalThis, "setTimeout");
    store.game.inputModeKey = "VISUAL_BOARD";
    const play = createPlay();
    await play.init();

    const handOver = play.recordVisit(26, false);
    await vi.runAllTimersAsync();
    await handOver;

    expect(setTimeoutSpy).toHaveBeenCalledWith(
      expect.any(Function),
      BOT_PACING.postThrowMs,
    );
    setTimeoutSpy.mockRestore();
    vi.useRealTimers();
  });

  it("under VISUAL_BOARD, the bot throws its own visit once it becomes active", async () => {
    store.game.inputModeKey = "VISUAL_BOARD";
    const play = createPlay();
    await play.init();

    await play.recordVisit(26, false);

    const botTurns = store.game.turns.filter(
      (turn) => turn.participantRef === BOT_REF,
    );
    expect(botTurns.length).toBeGreaterThan(0);
    expect(play.state()!.activeParticipantRef).toBe(HUMAN_REF);
  });

  it("under VISUAL_BOARD, the bot's first dart is the x01 strategy's draw for its remaining 121", async () => {
    store.game.inputModeKey = "VISUAL_BOARD";
    const play = createPlay();
    await play.init();

    await play.recordVisit(26, false);

    const first = store.game.turns.find(
      (turn) => turn.participantRef === BOT_REF,
    )!.darts[0];
    const botSeat = seatsWithBot()[1] as never;
    const expected = botDartObservationAt(
      botSeat,
      0,
      x01BotIntent(121, botSeat),
    );
    expect(first.locationX).toBe(expected.locationX);
    expect(first.locationY).toBe(expected.locationY);
  });

  it("a bot seated first throws the opening visit on init, then hands over", async () => {
    vi.useFakeTimers();
    store.game.configSnapshot = { seats: [...seatsWithBot()].reverse() };
    const play = createPlay();
    const started = play.init();
    await vi.runAllTimersAsync();
    await started;
    vi.useRealTimers();

    expect(
      store.game.turns.filter((turn) => turn.participantRef === BOT_REF),
    ).toHaveLength(1);
    expect(play.state()!.activeParticipantRef).toBe(HUMAN_REF);
  });

  it("after init, a board tap records through the live component's recordDart", async () => {
    const play = createPlay();
    await play.init();
    const recordDart = vi
      .spyOn(play, "recordDart")
      .mockResolvedValue(undefined);
    const point = {
      x: 0,
      y: 0,
      matrixTransform: () => ({ x: point.x, y: point.y }),
    };
    const matrix = { inverse: () => matrix };
    Object.assign(play, {
      $refs: {
        board: { createSVGPoint: () => point, getScreenCTM: () => matrix },
      },
    });
    Object.assign(play.$store, { boardInput: { handedness: "RIGHT" } });

    const taps = play as unknown as {
      onPointerDown(event: never): void;
      onPointerUp(): void;
    };
    taps.onPointerDown({
      clientX: 0,
      clientY: -102,
      preventDefault: vi.fn(),
    } as never);
    taps.onPointerUp();

    expect(recordDart).toHaveBeenCalledOnce();
    expect(recordDart.mock.calls[0][0].hitZoneKey).toBe("TREBLE");
    expect(recordDart.mock.contexts[0]).toBe(play);
  });

  it("clears the loading state before the bot opens the match", async () => {
    const play = createPlay();
    let release: (() => void) | undefined;
    play.maybeRunBotVisit = () =>
      new Promise<void>((resolve) => {
        release = resolve;
      });

    const started = play.init();
    await vi.waitFor(() => expect(release).toBeDefined());

    expect(play.loadingReconciliation).toBe(false);
    release!();
    await started;
  });

  it("under QUICK_SCORE, the bot's visit uploads as one turn with darts: []", async () => {
    vi.useFakeTimers();
    const play = createPlay();
    await play.init();

    const recorded = play.recordVisit(26, false);
    await vi.runAllTimersAsync();
    await recorded;
    vi.useRealTimers();

    const botTurn = store.game.turns.find(
      (turn) => turn.participantRef === BOT_REF,
    );
    expect(botTurn).toBeDefined();
    expect(botTurn!.darts).toEqual([]);
  });

  it("under QUICK_SCORE, the bot's visit records as a double-out exactly when it takes out its remaining 121", async () => {
    vi.useFakeTimers();
    const play = createPlay();
    await play.init();
    const recordVisit = vi.spyOn(play, "recordVisit");
    const visit = play.recordVisit(26, false);
    await vi.runAllTimersAsync();
    await visit;
    vi.useRealTimers();

    const botCall = recordVisit.mock.calls.at(-1)!;
    expect(recordVisit.mock.calls.length).toBeGreaterThanOrEqual(2);
    expect(botCall[1]).toBe(botCall[0] === 121);
  });

  it("under QUICK_SCORE, a bot visit cut short mid-flight records nothing", async () => {
    vi.useFakeTimers();
    const play = createPlay();
    await play.init();
    const visit = play.recordVisit(26, false);
    play.finished = true;
    await vi.runAllTimersAsync();
    await visit;
    vi.useRealTimers();

    expect(
      store.game.turns.filter((turn) => turn.participantRef === BOT_REF),
    ).toHaveLength(0);
    expect(play.botFlight).toBeNull();
  });

  it("under QUICK_SCORE, each bot visit draws fresh dart indices", async () => {
    vi.useFakeTimers();
    const play = createPlay();
    await play.init();
    dartRngIndices.length = 0;

    let visit = play.recordVisit(26, false);
    await vi.runAllTimersAsync();
    await visit;
    visit = play.recordVisit(26, false);
    await vi.runAllTimersAsync();
    await visit;

    vi.useRealTimers();
    expect(Math.max(...dartRngIndices)).toBeGreaterThanOrEqual(3);
    expect(new Set(dartRngIndices).size).toBe(dartRngIndices.length);
  });

  it("undoVisit crosses the seat boundary back to the human", async () => {
    const play = createPlay();
    await play.init();
    await play.recordVisit(26, false);
    expect(play.state()!.activeParticipantRef).toBe(HUMAN_REF);

    play.undoVisit();

    expect(play.state()!.activeParticipantRef).toBe(HUMAN_REF);
  });
});

describe("oneTwentyOnePlay — play header and seat stats", () => {
  let store: OneTwentyOnePlayContext["$store"];

  beforeEach(() => {
    vi.clearAllMocks();
    store = baseStore();
  });

  function createPlay(): OneTwentyOnePlayContext {
    return { ...oneTwentyOnePlay(), $store: store } as OneTwentyOnePlayContext;
  }

  function missDart(sequence: number): DartFact {
    return {
      sequence,
      intendedTargetNumber: null,
      intendedZoneKey: null,
      hitTargetNumber: null,
      hitZoneKey: "MISS",
      score: 0,
      locationX: null,
      locationY: null,
    };
  }

  function visit(
    sequence: number,
    totalScore: number,
    participantRef = "participant-1",
  ): TurnFact {
    return {
      clientKey: `t${sequence}`,
      stageClientKey: "round-1",
      participantRef,
      sequence,
      completedAt: "2026-10-08T10:00:00.000Z",
      totalScore,
      darts: [],
    };
  }

  it("subtitle is blank before config loads", () => {
    store.game.configSnapshot = null;
    expect(createPlay().subtitle()).toBe("");
  });

  it("subtitle opens on attempt 1 of nine darts", () => {
    expect(createPlay().subtitle()).toBe("ATTEMPT 1 · 9 DARTS");
  });

  it("subtitle moves on once three visits resolve the attempt", () => {
    store.game.turns = [visit(1, 20), visit(2, 20), visit(3, 20)];
    expect(createPlay().subtitle()).toBe("ATTEMPT 2 · 9 DARTS");
  });

  it("subtitle names the attempt of the ROUNDS budget", () => {
    store.game.rulesetVersionKey = "121_V2";
    store.game.configSnapshot = {
      seats: SEATS,
      durationType: "ROUNDS",
      durationValue: 5,
    } as any;
    store.game.turns = [visit(1, 20), visit(2, 20), visit(3, 20)];
    expect(createPlay().subtitle()).toBe("ATTEMPT 2 OF 5 · 9 DARTS");
  });

  it("subtitle holds at the last attempt once the ROUNDS budget is spent", () => {
    store.game.rulesetVersionKey = "121_V2";
    store.game.configSnapshot = {
      seats: SEATS,
      durationType: "ROUNDS",
      durationValue: 1,
    } as any;
    store.game.turns = [visit(1, 20), visit(2, 20), visit(3, 20)];
    expect(createPlay().subtitle()).toBe("ATTEMPT 1 OF 1 · 9 DARTS");
  });

  it.each([
    [3, 1, "ATTEMPT 2 · 3 DARTS"],
    [6, 2, "ATTEMPT 1 · 6 DARTS"],
    [9, 3, "ATTEMPT 1 · 9 DARTS"],
  ])(
    "reads the attempt length from a budget of %i darts",
    (dartBudget, visits, subtitle) => {
      store.game.rulesetVersionKey = "121_V3";
      store.game.configSnapshot = {
        seats: SEATS,
        durationType: "TARGET",
        dartBudget,
        failRule: "EASY",
        safehouse: false,
      } as any;
      store.game.turns = [visit(1, 20)];
      const play = createPlay();
      expect(play.visitsPerAttempt()).toBe(visits);
      expect(play.subtitle()).toBe(subtitle);
    },
  );

  it("reports the highest target of a session whose ladder fell back", async () => {
    store.game.rulesetVersionKey = "121_V3";
    store.game.configSnapshot = {
      seats: SEATS,
      durationType: "ROUNDS",
      durationValue: 2,
      dartBudget: 3,
      failRule: "EXTREME",
      safehouse: false,
    } as any;
    store.game.turns = [
      { ...visit(1, 121), checkoutDarts: 3 } as any,
      visit(2, 20),
    ];
    const state = createPlay().state();
    expect(state?.seats[0]).toMatchObject({
      currentTarget: 121,
      highestTarget: 122,
    });
  });

  it("subtitle carries no total in MINUTES mode", () => {
    store.game.rulesetVersionKey = "121_V2";
    store.game.configSnapshot = {
      seats: SEATS,
      durationType: "MINUTES",
      durationValue: 5,
    } as any;
    store.game.turns = [visit(1, 20), visit(2, 20), visit(3, 20)];
    expect(createPlay().subtitle()).toBe("ATTEMPT 2 · 9 DARTS");
  });

  it("dartsThisAttempt counts three per closed visit plus the open visit's darts", () => {
    store.game.turns = [
      visit(1, 20),
      visit(2, 20),
      { ...visit(3, 0), completedAt: null, darts: [missDart(1)] },
    ];
    expect(createPlay().dartsThisAttempt()).toBe(7);
  });

  it("dartsThisAttemptFor reads 0 for a seat yet to throw", () => {
    store.game.configSnapshot = { seats: TWO_SEATS };
    store.game.turns = [visit(1, 20)];
    expect(createPlay().dartsThisAttemptFor("participant-2")).toBe(0);
  });

  it("dartsThisAttemptFor reads 0 for the other seat while seat 1 has an open visit with darts", () => {
    store.game.configSnapshot = { seats: TWO_SEATS };
    store.game.turns = [
      { ...visit(1, 0), completedAt: null, darts: [missDart(1), missDart(2)] },
    ];
    const play = createPlay();
    expect(play.dartsThisAttemptFor("participant-1")).toBe(2);
    expect(play.dartsThisAttemptFor("participant-2")).toBe(0);
  });

  it("checkoutHintFor gives a waiting seat its full three-dart route", () => {
    store.game.configSnapshot = { seats: TWO_SEATS };
    store.game.turns = [
      { ...visit(1, 0), completedAt: null, darts: [missDart(1), missDart(2)] },
    ];
    const play = createPlay();
    expect(play.checkoutHintFor("participant-1")).toBe("");
    expect(play.checkoutHintFor("participant-2")).toBe("T20 T11 D14");
  });
});

describe("oneTwentyOnePlay bot flight", () => {
  it("starts with no Dartbot dart in flight", () => {
    expect(oneTwentyOnePlay().botFlight).toBeNull();
  });

  it("offers the who-throws-first step on rematch, closed until asked", () => {
    const play = oneTwentyOnePlay();
    expect(play.starterOpen).toBe(false);
    expect(play.playAgainStarter).toBeNull();
    expect(typeof play.requestPlayAgain).toBe("function");
  });
});

describe("oneTwentyOnePlay shared play-screen parts", () => {
  it("init resumes a running MINUTES countdown from its stored remaining time", async () => {
    vi.clearAllMocks();
    segmentTimerInstances.length = 0;
    const store = baseStore();
    store.game.rulesetVersionKey = "121_V2";
    store.game.configSnapshot = {
      seats: SEATS,
      durationType: "MINUTES",
      durationValue: 15,
    } as any;
    store.game.timerRemainingMs = 120000;
    vi.mocked(sessionsApi.fetchActiveSessions).mockResolvedValue([
      { sessionId: "session-1", gameTypeKey: "ONE_TWENTY_ONE" } as any,
    ]);
    const play = {
      ...oneTwentyOnePlay(),
      $store: store,
    } as OneTwentyOnePlayContext;

    await play.init();

    expect(play.hasActiveSession).toBe(true);
    expect(segmentTimerInstances).toHaveLength(1);
    expect(play.timer).toBe(segmentTimerInstances[0]);
    expect(segmentTimerInstances[0].options.totalMinutes).toBe(2);
  });

  it("init resumes an already-expired MINUTES session with an expired engine and no timer", async () => {
    vi.clearAllMocks();
    segmentTimerInstances.length = 0;
    const store = baseStore();
    store.game.rulesetVersionKey = "121_V2";
    store.game.configSnapshot = {
      seats: SEATS,
      durationType: "MINUTES",
      durationValue: 15,
    } as any;
    store.game.timerExpired = true;
    vi.mocked(sessionsApi.fetchActiveSessions).mockResolvedValue([
      { sessionId: "session-1", gameTypeKey: "ONE_TWENTY_ONE" } as any,
    ]);
    const play = {
      ...oneTwentyOnePlay(),
      $store: store,
    } as OneTwentyOnePlayContext;

    await play.init();

    expect(play.hasActiveSession).toBe(true);
    expect(play.timer).toBeNull();
    expect(segmentTimerInstances).toHaveLength(0);
    expect(play.engine?.state().timerExpired).toBe(true);
    expect(play.finished).toBe(false);
    expect(sessionsApi.completeSession).not.toHaveBeenCalled();
  });
});

describe("oneTwentyOnePlay botFlight", () => {
  it("starts null and is typed as a BotFlight slot", () => {
    const play = oneTwentyOnePlay();
    expect(play.botFlight).toBeNull();
    expectTypeOf(play.botFlight).toEqualTypeOf<BotFlight | null>();
  });
});

describe("oneTwentyOnePlay shape", () => {
  it("keeps its keys, in order", () => {
    expect(shapeOf(oneTwentyOnePlay())).toMatchSnapshot();
  });

  it("shares no per-instance state between two instances", () => {
    expect(
      sharedStateKeys(oneTwentyOnePlay(), oneTwentyOnePlay()),
    ).toMatchInlineSnapshot(`[]`);
  });
});
