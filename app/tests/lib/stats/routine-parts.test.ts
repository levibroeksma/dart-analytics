import { beforeEach, describe, expect, it, vi } from "vitest";

const readSection = vi.fn(async (..._args: unknown[]) => ({ buckets: [] }));
const readSessionPage = vi.fn(async (..._args: unknown[]) => ({}));
vi.mock("@client/stats-cache/cache", () => ({
  readSection: (...args: unknown[]) => readSection(...args),
  readSessionPage: (...args: unknown[]) => readSessionPage(...args),
}));

import { routineReadouts } from "@lib/stats/routine-readouts";
import {
  CACHE_PLAYER_ID,
  readRoutineSections,
  readStepSections,
  readStepSessionPage,
} from "@lib/stats/routine-reads";
import {
  abandonPoints,
  routineCompletionTotals,
  routineVolumeTotals,
  stepVolumeTotals,
} from "@lib/stats/routine-totals";
import { metricLabel, stepDetail, stepLabel } from "@lib/stats/step-labels";
import {
  stepHeadline,
  stepRates,
  stepResultTotals,
} from "@lib/stats/step-result-totals";
import {
  openingStep,
  stepExerciseKind,
  stepKindOf,
  stepScope,
} from "@lib/stats/step-scope";
import {
  stepHeaderLabel,
  stepTitle,
} from "@lib/training/routines/adapters/step-header-label";
import { routineStatsStore } from "@stores/routine-stats.store";
import { STEP_METRIC_SPECS } from "@modules/stats/step-metrics.module";
import type { RoutineStepDescriptor } from "@lib/types";
import type { DartExerciseKind } from "@modules/types";

const step = (over: Partial<RoutineStepDescriptor> = {}) =>
  ({
    stepKey: "1-a",
    sequenceNumber: 1,
    exerciseTypeKey: "WARM_UP",
    exerciseRulesetVersionKey: null,
    gameTypeKey: null,
    rulesetVersionKey: null,
    durationSeconds: 300,
    sessionCount: 1,
    lastSeenAt: "2026-02-01T00:00:00.000Z",
    current: true,
    ...over,
  }) as RoutineStepDescriptor;

const GAME = step({
  stepKey: "2-b",
  exerciseTypeKey: "GAME",
  gameTypeKey: "TUOD",
  rulesetVersionKey: "TUOD_V1",
});

const RANGE = { from: "2026-01-01", to: "2026-02-01", bucket: "week" } as never;

const bucket = <M>(metrics: M) => ({ metrics }) as never;

beforeEach(() => vi.clearAllMocks());

describe("routine totals", () => {
  it("add up runs and keep the shortest and longest", () => {
    const run = (runs: number, min: number, max: number) =>
      bucket({
        runs,
        durationSeconds: runs * 600,
        darts: 90,
        minDurationSeconds: min,
        maxDurationSeconds: max,
      });
    expect(routineVolumeTotals([run(1, 600, 600), run(2, 300, 900)])).toEqual({
      runs: 3,
      minutes: 30,
      shortestMinutes: 5,
      longestMinutes: 15,
      darts: 180,
    });
    expect(routineVolumeTotals([])).toMatchObject({ shortestMinutes: null });
  });

  it("add up completions, and abandoned runs by the steps they reached", () => {
    const buckets = [
      bucket({
        completed: 2,
        abandoned: 3,
        neverStarted: 0,
        stepsCompletedAtAbandon: { 2: 1, 0: 2 },
      }),
      bucket({
        completed: 1,
        abandoned: 1,
        neverStarted: 1,
        stepsCompletedAtAbandon: { 2: 1 },
      }),
    ];
    expect(routineCompletionTotals(buckets)).toEqual({
      completed: 3,
      abandoned: 4,
      neverStarted: 1,
    });
    expect(abandonPoints(buckets)).toEqual([
      { steps: 0, runs: 2 },
      { steps: 2, runs: 2 },
    ]);
  });

  it("add up a step's sessions", () => {
    const session = bucket({ sessions: 1, durationSeconds: 90, darts: 30 });
    expect(stepVolumeTotals([session, session])).toEqual({
      sessions: 2,
      minutes: 3,
      darts: 60,
    });
  });
});

describe("step result totals", () => {
  const kinds = Object.keys(STEP_METRIC_SPECS) as DartExerciseKind[];

  it.each(kinds)("%s starts at zero with no rate and no best", (kind) => {
    const totals = stepResultTotals(kind, []);
    expect(Object.values(totals.metrics).every((n) => n === 0)).toBe(true);
    expect(stepRates(kind, totals).every(({ rate }) => rate === null)).toBe(
      true,
    );
    expect(stepHeadline(kind, totals)).toMatchObject({
      key: STEP_METRIC_SPECS[kind].headline,
      personalBest: null,
    });
  });
});

describe("step labels", () => {
  it("read a metric key as words, bar the few with their own name", () => {
    expect(metricLabel("bestChain")).toBe("Best chain");
    expect(metricLabel("twoOfThree")).toBe("2 of 3");
  });

  it("tell two versions of a step apart by their detail", () => {
    expect(stepLabel(step())).toMatch(/^Step 1 · /);
    expect(stepDetail(step())).toMatch(/^1 session · 5 min · last run /);
    expect(
      stepDetail(step({ sessionCount: 2, durationSeconds: null })),
    ).toMatch(/^2 sessions · last run /);
  });

  it("fall back to the exercise type without an adapter", () => {
    const unknown = step({ exerciseTypeKey: "NO_SUCH_EXERCISE" });
    expect(stepHeaderLabel(unknown)).toBeUndefined();
    expect(stepTitle(unknown)).toBe("NO_SUCH_EXERCISE");
    expect(stepTitle(GAME)).toMatch(/^[A-Z]/);
  });
});

describe("step scope", () => {
  it("tells a game from a step without darts", () => {
    expect(stepKindOf(GAME)).toBe("game");
    expect(stepKindOf(step())).toBe("dartless");
    expect(stepExerciseKind(GAME)).toBeNull();
    expect(stepScope("r1", GAME).gameTypeKey).toBe("TUOD");
    expect(stepScope("r1", step()).exerciseKind).toBeUndefined();
  });

  it("opens on the asked step, else the first current one", () => {
    const old = step({ stepKey: "0-z", current: false });
    expect(openingStep([old, GAME], "0-z")).toBe(old);
    expect(openingStep([old, GAME], "gone")).toBe(GAME);
    expect(openingStep([old])).toBe(old);
    expect(openingStep([])).toBeUndefined();
  });
});

describe("routine reads", () => {
  it("read both run sections and key them by section", async () => {
    const sections = await readRoutineSections("r1", RANGE);
    expect(Object.keys(sections).sort()).toEqual([
      "routine-completion",
      "routine-volume",
    ]);
    expect(readSection.mock.calls[0][0]).toBe(CACHE_PLAYER_ID);
  });

  it("read a dartless step's volume alone", async () => {
    expect(Object.keys(await readStepSections("r1", step(), RANGE))).toEqual([
      "step-volume",
    ]);
  });

  it("page a step's sessions from the cursor", async () => {
    await readStepSessionPage("r1", "1-a", RANGE, "next");
    expect(readSessionPage.mock.calls[0][2]).toMatchObject({
      context: "routine",
      cursor: "next",
    });
  });
});

describe("the store's readouts", () => {
  it("part current steps from earlier ones", () => {
    const old = step({ stepKey: "0-z", current: false });
    const store = Object.create(routineReadouts, {
      header: { value: { steps: [old, GAME] } },
      stepKey: { value: "2-b" },
      routineSections: { value: {} },
      stepSections: { value: {} },
      showEarlierSteps: { value: false },
    }) as typeof routineReadouts;
    expect(store.currentSteps).toEqual([GAME]);
    expect(store.earlierSteps).toEqual([old]);
    expect(store.shownEarlierSteps).toEqual([]);
    expect(store.stepKind).toBe("game");
    expect(store.stepResultTotals).toBeNull();
    expect(store.routineVolumeTotals).toBeNull();
    expect(store.abandonPoints).toEqual([]);
  });

  it("stay live on the store, not read once when it is built", () => {
    const store = routineStatsStore();
    expect(store.currentSteps).toEqual([]);
    store.header = { steps: [GAME] } as never;
    store.stepKey = GAME.stepKey;
    expect(store.currentSteps).toEqual([GAME]);
    expect(store.stepKind).toBe("game");
  });
});
