import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { timeoutSignal, withTimeout } from "@client/timeout";

describe("timeouts", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("withTimeout resolves with the promise when it settles first", async () => {
    await expect(withTimeout(Promise.resolve(7), 1_000)).resolves.toBe(7);
  });

  it("withTimeout clears its timer once the promise settles", async () => {
    await withTimeout(Promise.resolve("done"), 1_000);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("withTimeout rejects with a TimeoutError once the time runs out", async () => {
    const settled = withTimeout(new Promise(() => {}), 1_000).catch(
      (error: unknown) => error,
    );
    await vi.advanceTimersByTimeAsync(1_000);
    expect(((await settled) as DOMException).name).toBe("TimeoutError");
  });

  it("timeoutSignal aborts with a TimeoutError after the time", async () => {
    const signal = timeoutSignal(500);
    expect(signal.aborted).toBe(false);
    await vi.advanceTimersByTimeAsync(500);
    expect(signal.aborted).toBe(true);
    expect((signal.reason as DOMException).name).toBe("TimeoutError");
  });
});
