import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { checkoutTriviaPlay } from "@lib/training/trivia/checkout-trivia-play.data";
import { classifyCheckoutAnswer } from "@lib/training/trivia/checkout-trivia-evaluation";
import { foldAnswers } from "@lib/training/trivia/checkout-progress";
import type { CheckoutAnswerFact, CheckoutProgressMap } from "@lib/types";

vi.mock("@modules/ui/audio-cue.module", () => ({
  playAudioCue: vi.fn(),
  unlockAudioCues: vi.fn(),
}));

/** The answers store without its server: `add` moves progress on. */
function fakeAnswers(progress: CheckoutProgressMap | null) {
  const saved: CheckoutAnswerFact[] = [];
  return {
    saved,
    progress,
    failed: false,
    load: vi.fn(async () => {}),
    flush: vi.fn(async () => {}),
    add(answer: CheckoutAnswerFact) {
      saved.push(answer);
      if (this.progress)
        this.progress = foldAnswers([answer], undefined, this.progress);
    },
  };
}

function play(settings = {}, progress: CheckoutProgressMap | null = {}) {
  const answers = fakeAnswers(progress);
  const ctx = Object.assign(checkoutTriviaPlay(), {
    ...settings,
    $store: { checkoutAnswers: answers },
  });
  return { ctx, answers };
}

type Ctx = ReturnType<typeof play>["ctx"];

/** Answers the open question right, or with the first option that is wrong. */
function tap(ctx: Ctx, right = true) {
  const target = ctx.run.set.target();
  const tierOf = (option: string) => classifyCheckoutAnswer(target, option);
  const wanted = right ? ["PREFERRED", "NO_FINISH"] : ["INCORRECT"];
  ctx.run.choose(
    ctx.run.set.options().find((o) => wanted.includes(tierOf(o)))!,
  );
}

beforeEach(() => {
  vi.useFakeTimers({ now: new Date("2026-12-28T10:00:00Z") });
  vi.stubGlobal("window", { location: { href: "" } });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("checkoutTriviaPlay settings", () => {
  it("loads the saved answers and starts a set of 25 different targets", () => {
    const { ctx, answers } = play();
    ctx.init();
    expect(answers.load).toHaveBeenCalledOnce();
    expect(ctx.phase).toBe("configure");
    ctx.start();
    expect(ctx.phase).toBe("play");
    expect(
      new Set(ctx.run.set.questions.map(({ target }) => target)).size,
    ).toBe(25);
    expect(ctx.run.label()).toBe("Question 1 of 25");
  });

  it("puts settings back inside their bounds", () => {
    const { ctx } = play({ rangeMin: 1, rangeMax: 60, questionCount: 99 });
    ctx.settle();
    expect([ctx.rangeMin, ctx.rangeMax, ctx.questionCount]).toEqual([
      41, 60, 20,
    ]);
    expect(ctx.questionHint()).toBe("Between 10 and 20");
  });

  it("asks a small pool whole and does not start an empty one", () => {
    const { ctx } = play({ rangeMin: 158, rangeMax: 160 });
    expect(ctx.questionHint()).toBe("All 3 are asked");
    Object.assign(ctx, { rangeMin: 159, rangeMax: 159, finish: "TWO" });
    expect(ctx.questionHint()).toBe("No checkouts match these settings");
    ctx.start();
    expect(ctx.phase).toBe("configure");
  });
});

describe("the quiz with the answer right away", () => {
  it("goes on by itself after a right answer", () => {
    const { ctx, answers } = play();
    ctx.start();
    vi.advanceTimersByTime(1200);
    tap(ctx);
    expect(ctx.run.verdict()?.title).toBe("Right");
    expect(answers.saved[0]).toMatchObject({
      responseMs: 1200,
      answeredAt: "2026-12-28T10:00:01.200Z",
    });
    vi.advanceTimersByTime(400);
    expect([ctx.run.verdict(), ctx.run.label()]).toEqual([
      null,
      "Question 2 of 25",
    ]);
  });

  it("waits for a tap on the right key after another answer", () => {
    const { ctx } = play();
    ctx.start();
    tap(ctx, false);
    vi.advanceTimersByTime(10_000);
    ctx.run.choose(ctx.run.set.shown!.answer);
    expect(ctx.run.keyState(ctx.run.set.shown!.right)).toBe("RIGHT");
    ctx.run.choose(ctx.run.set.shown!.right);
    expect([ctx.run.set.shown, ctx.run.set.number()]).toEqual([null, 2]);
  });

  it("opens the results after the last answer and returns to the settings", () => {
    const { ctx, answers } = play({ rangeMin: 159, rangeMax: 159 });
    ctx.start();
    ctx.run.choose("Not possible");
    vi.advanceTimersByTime(400);
    expect([ctx.phase, ctx.sheet?.score]).toEqual(["results", "1 of 1"]);
    expect(answers.flush).toHaveBeenCalledOnce();
    ctx.reset();
    expect(ctx.phase).toBe("configure");
  });
});

describe("the quiz with the answers at the end", () => {
  it("holds the last answer until the results open", () => {
    const { ctx, answers } = play({
      answers: "AT_END",
      rangeMin: 159,
      rangeMax: 159,
    });
    ctx.start();
    ctx.run.choose("Not possible");
    expect([ctx.phase, answers.saved]).toEqual(["play", []]);
    ctx.run.finish();
    expect([ctx.phase, answers.saved.length]).toEqual(["results", 1]);
  });

  it("opens one note at a time", () => {
    const { ctx } = play();
    ctx.toggleNote(1);
    ctx.toggleNote(2);
    expect(ctx.openNote).toBe(2);
    ctx.toggleNote(2);
    expect(ctx.openNote).toBeNull();
  });
});

describe("the speed round", () => {
  const speed = () => play({ practice: "SPEED", rangeMin: 60, rangeMax: 62 });

  it("shows a missed answer for a second and a half and goes on past the pool", () => {
    const { ctx } = speed();
    ctx.start();
    for (let i = 0; i < 5; i += 1) {
      tap(ctx, false);
      expect(ctx.run.verdict()?.next).toBe("");
      vi.advanceTimersByTime(1500);
    }
    expect([ctx.run.set.number(), ctx.run.set.results.length]).toEqual([6, 5]);
  });

  it("ends when the time is up and drops the open question", () => {
    const { ctx } = speed();
    ctx.start();
    tap(ctx);
    vi.advanceTimersByTime(30_000);
    expect([ctx.run.clock(), ctx.run.timeLeft()]).toEqual(["00:30", 0.5]);
    vi.advanceTimersByTime(30_000);
    expect([ctx.phase, ctx.sheet?.score, ctx.sheet?.of]).toEqual([
      "results",
      "1",
      "right in 1 minute",
    ]);
  });

  it("stops the clock and the answering time while paused", () => {
    const { ctx, answers } = speed();
    ctx.start();
    vi.advanceTimersByTime(1000);
    ctx.run.togglePause();
    vi.advanceTimersByTime(20_000);
    ctx.run.togglePause();
    vi.advanceTimersByTime(1000);
    tap(ctx);
    expect(answers.saved[0].responseMs).toBe(2000);
    expect([ctx.run.paused, ctx.run.clock()]).toEqual([false, "00:58"]);
  });

  it("keeps an answer on screen through a pause", () => {
    const { ctx } = speed();
    ctx.start();
    tap(ctx);
    ctx.run.togglePause();
    vi.advanceTimersByTime(5000);
    expect(ctx.run.set.shown).not.toBeNull();
    ctx.run.togglePause();
    vi.advanceTimersByTime(400);
    expect(ctx.run.set.shown).toBeNull();
  });
});

describe("the weak spots review", () => {
  const first = "2026-12-01";
  const due = (missed: boolean) => ({
    gap: 1,
    due: "2026-12-28",
    missed,
    first,
  });

  it("asks what waits today and repeats a missed one until it is right", () => {
    const { ctx } = play({ practice: "REVIEW" }, { 61: due(true) });
    ctx.startReview();
    expect([ctx.run.set.target(), ctx.run.label()]).toEqual([61, "1 of 11"]);
    tap(ctx, false);
    ctx.run.choose(ctx.run.set.shown!.right);
    for (let i = 0; i < 10; i += 1) {
      tap(ctx);
      vi.advanceTimersByTime(400);
    }
    expect(ctx.run.label()).toBe("Once more: 1 left");
    tap(ctx);
    vi.advanceTimersByTime(400);
    expect([ctx.phase, ctx.sheet?.score]).toEqual(["results", "10 of 11"]);
    expect(ctx.sheet?.rows[0]).toMatchObject({ target: 61, side: "Tomorrow" });
  });

  it("loads again instead of starting after a failure", () => {
    const { ctx, answers } = play({}, null);
    ctx.startReview();
    expect([answers.load.mock.calls.length, ctx.phase]).toEqual([
      1,
      "configure",
    ]);
  });

  it("stops the clock when the page is left", () => {
    const { ctx } = play({ practice: "SPEED" });
    ctx.start();
    ctx.exit();
    vi.advanceTimersByTime(60_000);
    expect([ctx.phase, window.location.href]).toEqual(["play", "/training"]);
  });
});
