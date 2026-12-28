import { describe, expect, it, vi } from "vitest";
import { scoreTrainingBotVisit } from "@lib/game/score-training/bot";
import { scoreTrainingEnding } from "@lib/game/score-training/ending";
import { scoreTrainingFinish } from "@lib/game/score-training/finish";
import { scoreTrainingHeader } from "@lib/game/score-training/header";
import { GAME_TYPE_KEY } from "@lib/game/score-training/keys";
import { scoreTrainingLegReadouts } from "@lib/game/score-training/leg-readouts";
import { playAgainOverrides } from "@lib/game/score-training/play-again";
import { scoreTrainingReadouts } from "@lib/game/score-training/readouts";
import { statsFor } from "@lib/game/score-training/results";
import {
  matchTitle,
  targetTitle,
} from "@lib/game/score-training/results-title";
import {
  isV2,
  summaryTitle,
  variantOf,
} from "@lib/game/score-training/variant";
import { scoreTrainingVisits } from "@lib/game/score-training/visits";
import type { ScoreTrainingPlayContext } from "@lib/types";
import type {
  DartObservation,
  ScoreTrainingSeatState,
  TurnFact,
} from "@modules/types";

const SEATS = [
  { participantRef: "p1", sideKey: "A", displayName: "Levi" },
  { participantRef: "p2", sideKey: "B", displayName: "Guest" },
];
const DART = { hitTargetNumber: 20 } as DartObservation;

const PARTS = [
  scoreTrainingBotVisit,
  scoreTrainingEnding,
  scoreTrainingFinish,
  scoreTrainingHeader,
  scoreTrainingLegReadouts,
  scoreTrainingReadouts,
  scoreTrainingVisits,
];

const visit = (participantRef: string, totalScore: number) =>
  ({
    participantRef,
    totalScore,
    darts: [],
    completedAt: "2026-12-28T10:00:00.000Z",
  }) as unknown as TurnFact;

const CONFIG = { durationType: "ROUNDS", durationValue: 10, seats: SEATS };

/** A page over a folded `state`, its engine a stand-in that ends when told to. */
function page(over: object = {}, wouldComplete = false, config: object = {}) {
  const engine = {
    wouldComplete: vi.fn(() => wouldComplete),
    record: vi.fn(),
    facts: () => ({ stages: [], turns: [] }),
  };
  const play = {
    ...Object.assign({}, ...PARTS),
    engine,
    finished: false,
    error: "",
    pendingFinishScore: null,
    pendingDartObservation: null,
    showFinishConfirm: false,
    resultsSnapshot: null,
    scoreInput: { value: "60", clear: vi.fn(), setValue: vi.fn() },
    state: () => ({
      activeParticipantRef: "p1",
      seats: [
        { participantRef: "p1", totalScore: 120, turnCount: 2 },
        { participantRef: "p2", totalScore: 45, turnCount: 1 },
      ],
    }),
    uploadAndCompleteSession: vi.fn(async () => {}),
    maybeRunBotVisit: vi.fn(async () => {}),
    $store: {
      game: {
        rulesetVersionKey: "SCORE_TRAINING_V2",
        configSnapshot: { ...CONFIG, ...config },
        seats: SEATS,
        stages: [],
        turns: [visit("p1", 60), visit("p2", 45), visit("p1", 60)],
        timerPaused: false,
        recordFacts: vi.fn(),
      },
    },
    ...over,
  };
  return play as unknown as ScoreTrainingPlayContext & typeof play;
}

describe("the Score Training page's parts", () => {
  it("name every member once, so no spread overrides another", () => {
    const names = PARTS.flatMap((part) => Object.keys(part));
    expect(names.filter((name, at) => names.indexOf(name) !== at)).toEqual([]);
    expect(GAME_TYPE_KEY).toBe("SCORE_TRAINING");
  });

  it("read a session without a variant as Standard", () => {
    expect(variantOf(page())).toBe("STANDARD");
    expect(variantOf(page({}, false, { variant: "STREAK" }))).toBe("STREAK");
    expect(isV2(page())).toBe(true);
    expect(summaryTitle("STANDARD")).toBe("Game Summary");
  });
});

describe("readouts", () => {
  it("read totals, averages and the last score per seat", () => {
    const play = page();
    expect(play.totalScore()).toBe(120);
    expect(play.totalScoreFor("p2")).toBe(45);
    expect(play.threeDartAverageFor("p1")).toBe("60.0");
    expect(play.dartsThrownThisLegFor("p1")).toBe(6);
    expect(play.previousScoreThisLegFor("p2")).toBe("45");
  });

  it("count the round in the header, with the target score behind it", () => {
    expect(page().subtitle()).toBe("ROUND 3 OF 10");
    expect(page({}, false, { targetScore: 500 }).subtitle()).toBe(
      "ROUND 3 OF 10 · TARGET 500",
    );
    expect(page({}, false, { durationType: "MINUTES" }).subtitle()).toBe(
      "ROUND 3",
    );
    expect(page({ state: () => null }).subtitle()).toBe("");
  });
});

describe("visits", () => {
  it("record a score, and hold the one that ends the session", async () => {
    const play = page();
    await play.submitVisit();
    expect(play.engine.record).toHaveBeenCalledWith(60);

    const last = page({}, true);
    await last.submitVisit();
    expect(last.engine.record).not.toHaveBeenCalled();
    expect(last.pendingFinishScore).toBe(60);

    last.cancelFinish();
    expect(last.scoreInput.setValue).toHaveBeenCalledWith("60");
    expect(last.showFinishConfirm).toBe(false);
  });

  it("record the finishing dart before asking, and upload on confirm", async () => {
    const play = page({}, true);
    await play.recordDart(DART);
    expect(play.engine.record).toHaveBeenCalledOnce();
    expect(play.showFinishConfirm).toBe(true);

    await play.confirmFinish();
    expect(play.engine.record).toHaveBeenCalledOnce();
    expect(play.uploadAndCompleteSession).toHaveBeenCalledOnce();
  });
});

describe("the ending", () => {
  const ended = (over: object) => page({ resultsSnapshot: over });

  it("names the winner, the tie or the target", () => {
    const winner = ended({ winningSideKey: "B", seats: [] });
    expect(matchTitle(winner, "STANDARD")).toBe("Guest wins — highest total!");
    expect(matchTitle(winner, "STREAK")).toBe("Guest wins — best streak!");
    expect(matchTitle(ended({ status: "TIE" }), "STANDARD")).toBe(
      "Tie — same total!",
    );
    expect(matchTitle(ended({ winningSideKey: null }), "STANDARD")).toBeNull();
  });

  it("measures a solo session against its target score", () => {
    const solo = (total: number) =>
      page({ resultsSnapshot: { seats: [{ total }] } }, false, {
        targetScore: 500,
      });
    expect(targetTitle(solo(500))).toBe("Target reached — 500 of 500!");
    expect(targetTitle(solo(499))).toBe("Target missed — 499 of 500");
    expect(targetTitle(page())).toBeNull();
  });

  it("reads a seat's own visits only", () => {
    const seat = { participantRef: "p1", sideKey: "A" };
    expect(
      statsFor(
        seat as ScoreTrainingSeatState,
        page().$store.game.turns,
        "STANDARD",
      ),
    ).toMatchObject({ total: 120, threeDartAverage: "60.0", highestScore: 60 });
  });

  it("replays V1 with its duration and V2 with every option", () => {
    const config = CONFIG as never;
    expect(playAgainOverrides("SCORE_TRAINING_V1", config).wire).toEqual({
      duration_value: 10,
    });
    expect(
      Object.keys(playAgainOverrides("SCORE_TRAINING_V2", config).wire),
    ).toEqual(expect.arrayContaining(["variant", "target_score"]));
  });
});
