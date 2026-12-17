import { beforeEach, describe, expect, it } from "vitest";
import {
  clearPlayerIdCache,
  getCachedPlayerId,
  rememberPlayerId,
} from "@lib/server/player-id-cache";

describe("player id cache", () => {
  beforeEach(() => clearPlayerIdCache());

  it("returns a remembered player id and nothing for an unknown user", () => {
    rememberPlayerId("u1", "p1");
    expect(getCachedPlayerId("u1")).toBe("p1");
    expect(getCachedPlayerId("u2")).toBeUndefined();
  });

  it("evicts the oldest entry once it holds more than 100", () => {
    for (let i = 0; i <= 100; i += 1) rememberPlayerId(`u${i}`, `p${i}`);
    expect(getCachedPlayerId("u0")).toBeUndefined();
    expect(getCachedPlayerId("u1")).toBe("p1");
    expect(getCachedPlayerId("u100")).toBe("p100");
  });
});
