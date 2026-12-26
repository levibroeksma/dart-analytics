import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@services/statistics.service", () => ({
  getSwitchingProgress: vi.fn(),
}));

import { getSwitchingProgress } from "@services/statistics.service";
import { GET } from "@routes/statistics/skills/switching";
import { SwitchingProgressResponse } from "@routes/types";
import { SWITCHING } from "../../../lib/stats/skills/switching-fixture";

const PROGRESS = SWITCHING;

function call(query = "") {
  return GET({
    locals: {
      requestId: "req-1",
      auth: { authUserId: "auth-1", playerId: "player-1" },
    },
    params: {},
    url: new URL(`http://localhost/api/statistics/skills/switching${query}`),
  } as never);
}

describe("GET /api/statistics/skills/switching", () => {
  beforeEach(() => vi.clearAllMocks());

  it("returns the owner's switching, never cached", async () => {
    vi.mocked(getSwitchingProgress).mockResolvedValue({
      ok: true,
      data: PROGRESS,
    });

    const response = await call();

    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
    const body = await response.json();
    expect(SwitchingProgressResponse.parse(body.data)).toEqual(PROGRESS);
    expect(getSwitchingProgress).toHaveBeenCalledWith("player-1");
  });

  it("rejects any query parameter", async () => {
    const response = await call("?from=2026-01-01");
    expect(response.status).toBe(422);
    expect((await response.json()).error.code).toBe("VALIDATION_FAILED");
    expect(getSwitchingProgress).not.toHaveBeenCalled();
  });
});
