import { describe, expect, it, vi } from "vitest";
import { oneTwentyOneAttemptReadouts } from "@lib/game/one-twenty-one/attempt-readouts";
import {
  inputHeld,
  oneTwentyOneConfirms,
} from "@lib/game/one-twenty-one/confirms";
import {
  countdownConfigOf,
  durationTypeOf,
  durationValueOf,
} from "@lib/game/one-twenty-one/duration";
import { oneTwentyOneEnding } from "@lib/game/one-twenty-one/ending";
import { DARTS_PER_VISIT, GAME_TYPE_KEY } from "@lib/game/one-twenty-one/keys";
import { oneTwentyOneReadouts } from "@lib/game/one-twenty-one/readouts";
import { computeStats } from "@lib/game/one-twenty-one/results";
import { oneTwentyOneVisits } from "@lib/game/one-twenty-one/visits";
import type {
  OneTwentyOnePlayContext,
  OneTwentyOneSessionConfig,
} from "@lib/types";
import type {
  DartObservation,
  OneTwentyOneState,
  TurnFact,
} from "@modules/types";

const SEATS = [
  { participantRef: "p1", sideKey: "A", displayName: "Levi" },
  { participantRef: "p2", sideKey: "B", displayName: "Guest" },
];

const PARTS = [
  oneTwentyOneAttemptReadouts,
  oneTwentyOneConfirms,
  oneTwentyOneEnding,
  oneTwentyOneReadouts,
  oneTwentyOneVisits,
];

const config = (over: object = {}) =>
  ({ seats: SEATS, ...over }) as unknown as OneTwentyOneSessionConfig;

const ROUNDS = { durationType: "ROUNDS", durationValue: 10 };

/** A page over a folded `state`, its engine a stand-in that ends when told to. */
function page(over: object = {}, wouldComplete = false, settings = ROUNDS) {
  const play = {
    ...Object.assign({}, ...PARTS),
    engine: { wouldComplete: vi.fn(() => wouldComplete), record: vi.fn() },
    finished: false,
    pendingCheckoutScore: null,
    pendingDartObservation: null,
    showDoubleConfirm: false,
    showSessionFinishConfirm: false,
    resultsSnapshot: null,
    scoreInput: { value: "40", clear: vi.fn(), setValue: vi.fn() },
    state: () => ({
      activeParticipantRef: "p1",
      seats: [
        {
          participantRef: "p1",
          currentTarget: 121,
          remainingInAttempt: 40,
          visitsThisAttempt: 2,
          attemptsCompleted: 2,
        },
        {
          participantRef: "p2",
          currentTarget: 122,
          remainingInAttempt: 122,
          visitsThisAttempt: 0,
          attemptsCompleted: 2,
        },
      ],
    }),
    uploadAndCompleteSession: vi.fn(async () => {}),
    recordVisit: vi.fn(async () => {}),
    $store: {
      game: {
        configSnapshot: config({ maxDartsPerTurn: 3, ...settings }),
        seats: SEATS,
        stages: [],
        turns: [],
        timerPaused: false,
      },
    },
    ...over,
  };
  return play as unknown as OneTwentyOnePlayContext & typeof play;
}

describe("the 121 page's parts", () => {
  it("name every member once, so no spread overrides another", () => {
    const names = PARTS.flatMap((part) => Object.keys(part));
    expect(names.filter((name, at) => names.indexOf(name) !== at)).toEqual([]);
    expect([GAME_TYPE_KEY, DARTS_PER_VISIT]).toEqual(["ONE_TWENTY_ONE", 3]);
  });
});

describe("duration", () => {
  it("reads a V1 snapshot, which has none, as a target game", () => {
    expect(durationTypeOf(config())).toBe("TARGET");
    expect(durationValueOf(config())).toBeNull();
    expect(durationTypeOf(null)).toBe("TARGET");
  });

  it("carries a limit only for a limited game", () => {
    expect(countdownConfigOf(config(ROUNDS))).toEqual(ROUNDS);
    expect(
      durationValueOf(config({ durationType: "TARGET", durationValue: 170 })),
    ).toBeNull();
  });
});

describe("readouts", () => {
  it("read the active seat, and any seat by name", () => {
    const play = page();
    expect(play.currentTargetLabel()).toBe("121");
    expect(play.currentTargetLabelFor("p2")).toBe("122");
    expect(play.remainingInAttempt()).toBe(40);
    expect(play.checkoutHint()).toBe("D20");
    expect(play.visitsThisAttempt()).toBe(2);
    expect(play.dartsThisAttempt()).toBe(6);
    expect(play.subtitle()).toMatch(/^ATTEMPT 3 OF 10 · \d+ DARTS$/);
  });

  it("are blank before the state folds", () => {
    const play = page({ state: () => null });
    expect(play.currentTargetLabel()).toBe("");
    expect(play.remainingInAttemptFor("p1")).toBe(0);
    expect(play.subtitle()).toBe("");
  });
});

describe("visits", () => {
  it("ask for the double only on a total that finishes the attempt", async () => {
    const finishing = page();
    await finishing.submitVisit();
    expect(finishing.showDoubleConfirm).toBe(true);
    expect(finishing.recordVisit).not.toHaveBeenCalled();

    const plain = page({ scoreInput: { value: "20" } });
    await plain.submitVisit();
    expect(plain.recordVisit).toHaveBeenCalledWith(20, false);
  });

  it("wait while a confirm is open", async () => {
    const play = page({ showSessionFinishConfirm: true });
    expect(inputHeld(play)).toBe(true);
    await play.recordDart({} as DartObservation);
    expect(play.engine.wouldComplete).not.toHaveBeenCalled();
  });
});

describe("the session-ending confirm", () => {
  it("records the held keypad checkout", async () => {
    const play = page({
      showSessionFinishConfirm: true,
      pendingCheckoutScore: 170,
    });
    await play.confirmSessionFinish();
    expect(play.recordVisit).toHaveBeenCalledWith(170, true);
    expect(play.showSessionFinishConfirm).toBe(false);
  });

  it("uploads on a board dart, which is recorded already", async () => {
    const play = page({
      showSessionFinishConfirm: true,
      pendingDartObservation: {},
    });
    await play.confirmSessionFinish();
    expect(play.recordVisit).not.toHaveBeenCalled();
    expect(play.uploadAndCompleteSession).toHaveBeenCalledOnce();
  });

  it("gives the typed score back on cancel", () => {
    const play = page({
      showSessionFinishConfirm: true,
      pendingCheckoutScore: 170,
    });
    play.cancelSessionFinish();
    expect(play.scoreInput.setValue).toHaveBeenCalledWith("170");
    expect(play.showSessionFinishConfirm).toBe(false);
  });
});

describe("the ending", () => {
  it.each([
    ["Guest checks out 170!", { status: "WON", winningSideKey: "B" }],
    ["170 checked out!", { status: "WON", winningSideKey: null }],
    ["Session complete", { status: "COMPLETE" }],
  ])("is titled %s", (title, resultsSnapshot) => {
    expect(page({ resultsSnapshot }).resultsTitle()).toBe(title);
  });

  it("averages a seat's own visits", () => {
    const state = {
      status: "IN_PROGRESS",
      winningSideKey: null,
      seats: [
        { participantRef: "p1", sideKey: "A", highestTarget: 123 },
        { participantRef: "p2", sideKey: "B", highestTarget: 121 },
      ],
    } as unknown as OneTwentyOneState;
    const turns = [60, 40].map(
      (totalScore) =>
        ({
          participantRef: "p1",
          totalScore,
          darts: [],
        }) as unknown as TurnFact,
    );
    const stats = computeStats(state, [], turns, config(), "QUICK_SCORE");
    expect(stats).toMatchObject({ target: 123, status: "COMPLETE" });
    expect(stats.seats.map(({ visits, average }) => [visits, average])).toEqual(
      [
        [2, 50],
        [0, 0],
      ],
    );
  });
});
