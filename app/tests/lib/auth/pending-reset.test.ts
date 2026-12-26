// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import {
  forgetPendingReset,
  pendingResetEmail,
  rememberPendingReset,
} from "@auth/pending-reset";

describe("pending reset", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("returns the address for ten minutes, then forgets it", () => {
    rememberPendingReset("a@b.nl");
    vi.advanceTimersByTime(9 * 60_000);
    expect(pendingResetEmail()).toBe("a@b.nl");
    vi.advanceTimersByTime(2 * 60_000);
    expect(pendingResetEmail()).toBe("");
    expect(localStorage.length).toBe(0);
  });

  it("is empty once forgotten, and for an unreadable note", () => {
    rememberPendingReset("a@b.nl");
    forgetPendingReset();
    expect(pendingResetEmail()).toBe("");
    localStorage.setItem("darts.pending-reset", "{nope");
    expect(pendingResetEmail()).toBe("");
  });

  it("never throws where storage is blocked", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    expect(() => rememberPendingReset("a@b.nl")).not.toThrow();
  });
});
