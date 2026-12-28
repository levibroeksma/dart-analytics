import { describe, expect, it, vi } from "vitest";
import { tuodAttemptReadouts } from "@lib/game/tuod/attempt-readouts";
import { tuodAttempts } from "@lib/game/tuod/attempts";
import { tuodBotVisit } from "@lib/game/tuod/bot";
import { tuodCheckoutReadouts } from "@lib/game/tuod/checkout-readouts";
import { tuodDarts } from "@lib/game/tuod/darts";
import { tuodEnding } from "@lib/game/tuod/ending";
import { tuodFinish } from "@lib/game/tuod/finish";
import {
  DARTS_PER_VISIT,
  GAME_TYPE_KEY,
  RULESET_VERSION_KEY,
} from "@lib/game/tuod/keys";
import { tuodReadouts } from "@lib/game/tuod/readouts";
import { computeStats } from "@lib/game/tuod/results";
import type { Seated, TuodPlayContext, TuodSnapshot } from "@lib/types";
import type { DartObservation, TuodState } from "@modules/types";

const SEATS = [
  { participantRef: "p1", sideKey: "A", displayName: "Levi" },
  { participantRef: "p2", sideKey: "B", displayName: "Guest" },
];
const DART = { hitTargetNumber: 20 } as DartObservation;

const PARTS = [
  tuodAttemptReadouts,
  tuodAttempts,
  tuodBotVisit,
  tuodCheckoutReadouts,
  tuodDarts,
  tuodEnding,
  tuodFinish,
  tuodReadouts,
];

const seat = (participantRef: string, over: object = {}) => ({
  participantRef,
  sideKey: participantRef === "p1" ? "A" : "B",
  currentTarget: 41,
  remainingInAttempt: 40,
  attempts: 4,
  successes: 3,
  failures: 1,
  ...over,
});

/** A page over a folded `state`, its engine a stand-in that ends when told to. */
function page(over: object = {}, wouldComplete = false) {
  const engine = {
    wouldComplete: vi.fn(() => wouldComplete),
    record: vi.fn(),
    undo: vi.fn(),
    facts: () => ({ stages: [], turns: [] }),
    state: () => null,
  };
  const play = {
    ...Object.assign({}, ...PARTS),
    engine,
    finished: false,
    error: "",
    pendingAttempt: null,
    pendingCheckoutScore: null,
    pendingDartObservation: null,
    showDoubleConfirm: false,
    showFinishConfirm: false,
    resultsSnapshot: null,
    scoreInput: { value: "0", clear: vi.fn(), setValue: vi.fn() },
    state: () => ({
      activeParticipantRef: "p1",
      seats: [seat("p1"), seat("p2", { currentTarget: 60 })],
    }),
    uploadAndCompleteSession: vi.fn(async () => {}),
    maybeRunBotVisit: vi.fn(async () => {}),
    $store: {
      game: {
        configSnapshot: {
          durationType: "ROUNDS",
          durationValue: 10,
          maxDartsPerTurn: 3,
        },
        seats: SEATS,
        stages: [],
        turns: [],
        timerPaused: false,
        recordFacts: vi.fn(),
      },
    },
    ...over,
  };
  return play as unknown as TuodPlayContext & typeof play;
}

describe("the TUOD page's parts", () => {
  it("name every member once, so no spread overrides another", () => {
    const names = PARTS.flatMap((part) => Object.keys(part));
    expect(names.filter((name, at) => names.indexOf(name) !== at)).toEqual([]);
  });

  it("play the one TUOD ruleset, three darts a visit", () => {
    expect([GAME_TYPE_KEY, RULESET_VERSION_KEY, DARTS_PER_VISIT]).toEqual([
      "TUOD",
      "TUOD_V1",
      3,
    ]);
  });
});

describe("readouts", () => {
  it("read the active seat, and any seat by name", () => {
    const play = page();
    expect(play.currentTargetLabel()).toBe("41");
    expect(play.currentTargetLabelFor("p2")).toBe("60");
    expect(play.remainingInAttempt()).toBe(40);
    expect(play.successFailure()).toBe("3 · 1");
    expect(play.subtitle()).toBe("ATTEMPT 5 OF 10");
    expect(play.checkoutHint()).toBe("D20");
  });

  it("are blank before the state folds", () => {
    const play = page({ state: () => null });
    expect(play.currentTargetLabel()).toBe("");
    expect(play.remainingInAttemptFor("p1")).toBe(0);
    expect(play.successFailureFor("p1")).toBe("0 · 0");
    expect(play.subtitle()).toBe("");
  });
});

describe("attempts", () => {
  it("ask for the double only when the typed total is the target", async () => {
    const hit = page({ scoreInput: { value: "41", clear: vi.fn() } });
    await hit.submitVisit();
    expect(hit.showDoubleConfirm).toBe(true);
    expect(hit.engine.record).not.toHaveBeenCalled();

    const missed = page({ scoreInput: { value: "20", clear: vi.fn() } });
    await missed.submitVisit();
    expect(missed.engine.record).toHaveBeenCalledWith({ checkedOut: false });
  });

  it("hold the attempt that ends the session until it is confirmed", async () => {
    const play = page({}, true);
    await play.recordAttempt({ checkedOut: false });
    expect(play.showFinishConfirm).toBe(true);
    expect(play.engine.record).not.toHaveBeenCalled();

    await play.confirmFinish();
    expect(play.engine.record).toHaveBeenCalledWith({ checkedOut: false });
    expect(play.uploadAndCompleteSession).toHaveBeenCalledOnce();
  });

  it("drop the held attempt on cancel", async () => {
    const play = page({}, true);
    await play.recordAttempt({ checkedOut: false });
    play.cancelFinish();
    expect(play.pendingAttempt).toBeNull();
    expect(play.showFinishConfirm).toBe(false);
  });
});

describe("darts", () => {
  it("take no dart while the clock is paused", async () => {
    const play = page();
    play.$store.game.timerPaused = true;
    await play.recordDart(DART);
    await play.commitDart(DART);
    expect(play.engine.record).not.toHaveBeenCalled();
  });

  it("show the engine's own refusal", async () => {
    const play = page();
    play.engine.record.mockImplementation(() => {
      throw new Error("not on the board");
    });
    await play.commitDart(DART);
    expect(play.error).toBe("not on the board");
    expect(play.$store.game.recordFacts).not.toHaveBeenCalled();
  });
});

describe("the ending", () => {
  it.each([
    ["Tie — same target!", { status: "TIE", winningSideKey: null }],
    ["Guest wins — highest target!", { winningSideKey: "B" }],
    ["Game Summary", { winningSideKey: null }],
  ])("is titled %s", (title, resultsSnapshot) => {
    expect(page({ resultsSnapshot }).resultsTitle()).toBe(title);
  });

  it("reads a checkout rate off the board only", () => {
    const stats = (inputModeKey: string) =>
      computeStats(
        {
          status: "COMPLETE",
          winningSideKey: null,
          seats: [seat("p1")],
        } as unknown as TuodState,
        { stages: [], turns: [] },
        { seats: SEATS } as unknown as Seated<TuodSnapshot>,
        inputModeKey,
      );
    expect(stats("QUICK_SCORE").seats[0]).toMatchObject({
      target: 41,
      checkoutPercentage: null,
    });
    expect(stats("VISUAL_BOARD").seats[0].checkoutPercentage).not.toBeNull();
  });
});
