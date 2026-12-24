import { describe, expect, it, vi } from "vitest";
import { timedRunActions, timedRunConfig } from "@lib/game/timed-run-play";
import type { TimedRunContext } from "@lib/types";

describe("timedRunConfig", () => {
  it("returns the config of a run with minutes", () => {
    const config = { durationType: "MINUTES", durationValue: 10, mode: "X" };
    expect(timedRunConfig(config)).toEqual(config);
  });

  it.each([
    ["no config", null],
    ["a version without a duration", { mode: "X" }],
    ["an untimed run", { durationType: "UNTIMED", durationValue: null }],
  ])("is null for %s", (_name, config) => {
    expect(timedRunConfig(config)).toBeNull();
  });
});

describe("finishIfExpired", () => {
  function context(over: Partial<TimedRunContext>): TimedRunContext {
    return {
      finished: false,
      completionStatus: "succeeded",
      engine: { isComplete: () => true },
      uploadAndCompleteSession: vi.fn(),
      ...over,
    } as unknown as TimedRunContext;
  }
  const { finishIfExpired } = timedRunActions();

  it("finishes and uploads a complete run once", async () => {
    const page = context({});
    await finishIfExpired.call(page);
    await finishIfExpired.call(page);
    expect(page.finished).toBe(true);
    expect(page.completionStatus).toBe("pending");
    expect(page.uploadAndCompleteSession).toHaveBeenCalledTimes(1);
  });

  it("waits while a visit is open", async () => {
    const page = context({
      engine: { isComplete: () => false } as TimedRunContext["engine"],
    });
    await finishIfExpired.call(page);
    expect(page.finished).toBe(false);
  });
});
