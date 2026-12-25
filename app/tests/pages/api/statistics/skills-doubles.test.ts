import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@services/statistics.service", () => ({
  getDoublesProgress: vi.fn(),
}));

import { getDoublesProgress } from "@services/statistics.service";
import { GET } from "@routes/statistics/skills/doubles";
import { DoublesProgressResponse } from "@routes/types";
import type { DoublesProgress } from "@modules/types";

const PROGRESS: DoublesProgress = {
  darts: 2,
  latest: { darts: 2, hits: 1, medianMm: 12.5, driftX: 0, driftY: 4.1 },
  previous: null,
  verdict: null,
  doubles: [{ number: 16, darts: 2, hits: 1 }],
  misses: { inside: 1, outside: 0, other: 0 },
  byDart: [
    { dartNumber: 1, darts: 1, hits: 1 },
    { dartNumber: 2, darts: 1, hits: 0 },
    { dartNumber: 3, darts: 0, hits: 0 },
  ],
  preferred: { attempts: 1, doubles: [{ finish: 32, attempts: 1 }] },
};

function call(query = "") {
  return GET({
    locals: {
      requestId: "req-1",
      auth: { authUserId: "auth-1", playerId: "player-1" },
    },
    params: {},
    url: new URL(`http://localhost/api/statistics/skills/doubles${query}`),
  } as never);
}

describe("GET /api/statistics/skills/doubles", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns the owner's doubles, never cached", async () => {
    vi.mocked(getDoublesProgress).mockResolvedValue({
      ok: true,
      data: PROGRESS,
    });

    const response = await call();

    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
    const body = await response.json();
    expect(DoublesProgressResponse.parse(body.data)).toEqual(PROGRESS);
    expect(getDoublesProgress).toHaveBeenCalledWith("player-1");
  });

  it("rejects any query parameter", async () => {
    const response = await call("?from=2026-01-01");
    expect(response.status).toBe(422);
    expect((await response.json()).error.code).toBe("VALIDATION_FAILED");
    expect(getDoublesProgress).not.toHaveBeenCalled();
  });
});
