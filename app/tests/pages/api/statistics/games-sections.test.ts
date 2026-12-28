import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@services/statistics/game-sections", () => ({
  getGameSection: vi.fn(),
}));

import { getGameSection } from "@services/statistics/game-sections";
import { GET } from "@routes/statistics/games/[gameTypeKey]/sections/[sectionId]";
import {
  CompletionSeriesResponse,
  CheckoutRateSeriesResponse,
  ShanghaiCountSeriesResponse,
} from "@routes/types";
import type {
  CheckoutRateSeriesResponseData,
  CompletionSeriesResponseData,
  ShanghaiCountSeriesResponseData,
} from "@routes/types";

const locals = {
  requestId: "req-1",
  auth: { authUserId: "auth-1", playerId: "player-1" },
};

function makeUrl(
  gameTypeKey: string,
  sectionId: string,
  query: Record<string, string>,
) {
  const url = new URL(
    `http://localhost/api/statistics/games/${gameTypeKey}/sections/${sectionId}`,
  );
  for (const [key, value] of Object.entries(query))
    url.searchParams.set(key, value);
  return url;
}

describe("GET /api/statistics/games/:gameTypeKey/sections/:sectionId", () => {
  beforeEach(() => vi.clearAllMocks());

  it("404s on an unknown gameTypeKey", async () => {
    const response = await GET({
      locals,
      params: { gameTypeKey: "NOT_A_GAME", sectionId: "completion" },
      url: makeUrl("NOT_A_GAME", "completion", {
        from: "2026-01-01T00:00:00+01:00",
        to: "2026-02-01T00:00:00+01:00",
      }),
    } as never);

    expect(response.status).toBe(404);
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
    expect(getGameSection).not.toHaveBeenCalled();
  });

  it("404s on an unknown sectionId", async () => {
    const response = await GET({
      locals,
      params: { gameTypeKey: "501", sectionId: "not-a-real-section" },
      url: makeUrl("501", "not-a-real-section", {
        from: "2026-01-01T00:00:00+01:00",
        to: "2026-02-01T00:00:00+01:00",
      }),
    } as never);

    expect(response.status).toBe(404);
    expect(getGameSection).not.toHaveBeenCalled();
  });

  it("422s on a missing from (VALIDATION_FAILED)", async () => {
    const response = await GET({
      locals,
      params: { gameTypeKey: "501", sectionId: "completion" },
      url: makeUrl("501", "completion", { to: "2026-02-01T00:00:00+01:00" }),
    } as never);

    expect(response.status).toBe(422);
    const body = await response.json();
    expect(body.error.code).toBe("VALIDATION_FAILED");
  });

  it("calls the service with the parsed query and returns its response", async () => {
    const seriesResponse: CompletionSeriesResponseData = {
      sectionId: "completion",
      sectionVersion: 1,
      dataVersion: "v1:1:0",
      bucket: "none",
      tz: null,
      range: {
        from: "2026-01-01T00:00:00+01:00",
        to: "2026-02-01T00:00:00+01:00",
      },
      buckets: [
        {
          start: "2026-01-01T00:00:00+01:00",
          end: "2026-02-01T00:00:00+01:00",
          closed: true,
          sampleSize: 3,
          metrics: {
            completed: 3,
            abandoned: 0,
            neverStarted: 0,
            abandonedTurns: 0,
          },
        },
      ],
    };
    vi.mocked(getGameSection).mockResolvedValue({
      ok: true,
      data: seriesResponse,
    });

    const response = await GET({
      locals,
      params: { gameTypeKey: "501", sectionId: "completion" },
      url: makeUrl("501", "completion", {
        from: "2026-01-01T00:00:00+01:00",
        to: "2026-02-01T00:00:00+01:00",
      }),
    } as never);

    expect(response.status).toBe(200);
    expect(response.headers.get("Cache-Control")).toBe("private, no-store");
    const body = await response.json();
    expect(body.data).toEqual(seriesResponse);
    expect(CompletionSeriesResponse.safeParse(body.data).success).toBe(true);
    expect(getGameSection).toHaveBeenCalledWith(
      "player-1",
      "501",
      "completion",
      expect.objectContaining({
        from: "2026-01-01T00:00:00+01:00",
        to: "2026-02-01T00:00:00+01:00",
      }),
    );
  });

  it("passes target through to the service for heatmap", async () => {
    vi.mocked(getGameSection).mockResolvedValue({
      ok: true,
      data: {
        sectionId: "heatmap",
        sectionVersion: 1,
        dataVersion: "v1:1:0",
        bucket: "none",
        tz: null,
        range: {
          from: "2026-01-01T00:00:00+01:00",
          to: "2026-02-01T00:00:00+01:00",
        },
        buckets: [],
      } as never,
    });

    const response = await GET({
      locals,
      params: { gameTypeKey: "DOUBLES_TRAINING", sectionId: "heatmap" },
      url: makeUrl("DOUBLES_TRAINING", "heatmap", {
        from: "2026-01-01T00:00:00+01:00",
        to: "2026-02-01T00:00:00+01:00",
        target: "DOUBLE:16",
      }),
    } as never);

    expect(response.status).toBe(200);
    expect(getGameSection).toHaveBeenCalledWith(
      "player-1",
      "DOUBLES_TRAINING",
      "heatmap",
      expect.objectContaining({ target: "DOUBLE:16" }),
    );
  });

  it("passes a wire target through to the service for the 501 heatmap", async () => {
    vi.mocked(getGameSection).mockResolvedValue({
      ok: true,
      data: {
        sectionId: "heatmap",
        sectionVersion: 2,
        dataVersion: "v1:1:0",
        bucket: "none",
        tz: null,
        range: {
          from: "2026-01-01T00:00:00+01:00",
          to: "2026-02-01T00:00:00+01:00",
        },
        buckets: [],
      } as never,
    });

    const response = await GET({
      locals,
      params: { gameTypeKey: "501", sectionId: "heatmap" },
      url: makeUrl("501", "heatmap", {
        from: "2026-01-01T00:00:00+01:00",
        to: "2026-02-01T00:00:00+01:00",
        target: "WIRE:6-10",
      }),
    } as never);

    expect(response.status).toBe(200);
    expect(getGameSection).toHaveBeenCalledWith(
      "player-1",
      "501",
      "heatmap",
      expect.objectContaining({ target: "WIRE:6-10" }),
    );
  });

  it("rejects a wire target between non-adjacent numbers before the service runs", async () => {
    const response = await GET({
      locals,
      params: { gameTypeKey: "501", sectionId: "heatmap" },
      url: makeUrl("501", "heatmap", {
        from: "2026-01-01T00:00:00+01:00",
        to: "2026-02-01T00:00:00+01:00",
        target: "WIRE:6-11",
      }),
    } as never);

    expect(response.status).toBe(422);
    expect(getGameSection).not.toHaveBeenCalled();
  });

  it("dispatches checkout-rate through the service and returns a validated series", async () => {
    const seriesResponse: CheckoutRateSeriesResponseData = {
      sectionId: "checkout-rate",
      sectionVersion: 1,
      dataVersion: "v1:1:0",
      bucket: "none",
      tz: null,
      range: {
        from: "2026-01-01T00:00:00+01:00",
        to: "2026-02-01T00:00:00+01:00",
      },
      buckets: [
        {
          start: "2026-01-01T00:00:00+01:00",
          end: "2026-02-01T00:00:00+01:00",
          closed: true,
          sampleSize: 1,
          metrics: { "40": { chances: 1, finished: 1 } },
        },
      ],
    };
    vi.mocked(getGameSection).mockResolvedValue({
      ok: true,
      data: seriesResponse as never,
    });

    const response = await GET({
      locals,
      params: { gameTypeKey: "501", sectionId: "checkout-rate" },
      url: makeUrl("501", "checkout-rate", {
        from: "2026-01-01T00:00:00+01:00",
        to: "2026-02-01T00:00:00+01:00",
      }),
    } as never);

    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.data).toEqual(seriesResponse);
    expect(CheckoutRateSeriesResponse.safeParse(body.data).success).toBe(true);
    expect(getGameSection).toHaveBeenCalledWith(
      "player-1",
      "501",
      "checkout-rate",
      expect.objectContaining({
        from: "2026-01-01T00:00:00+01:00",
        to: "2026-02-01T00:00:00+01:00",
      }),
    );
  });

  it("dispatches shanghai-count through the service and returns a validated series", async () => {
    const seriesResponse: ShanghaiCountSeriesResponseData = {
      sectionId: "shanghai-count",
      sectionVersion: 1,
      dataVersion: "v1:1:0",
      bucket: "none",
      tz: null,
      range: {
        from: "2026-01-01T00:00:00+01:00",
        to: "2026-02-01T00:00:00+01:00",
      },
      buckets: [
        {
          start: "2026-01-01T00:00:00+01:00",
          end: "2026-02-01T00:00:00+01:00",
          closed: true,
          sampleSize: 1,
          metrics: { sessions: 1, shanghais: 0, byRound: {} },
        },
      ],
      skippedSessions: 0,
    };
    vi.mocked(getGameSection).mockResolvedValue({
      ok: true,
      data: seriesResponse as never,
    });

    const response = await GET({
      locals,
      params: { gameTypeKey: "SHANGHAI", sectionId: "shanghai-count" },
      url: makeUrl("SHANGHAI", "shanghai-count", {
        from: "2026-01-01T00:00:00+01:00",
        to: "2026-02-01T00:00:00+01:00",
      }),
    } as never);

    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body.data).toEqual(seriesResponse);
    expect(ShanghaiCountSeriesResponse.safeParse(body.data).success).toBe(true);
    expect(getGameSection).toHaveBeenCalledWith(
      "player-1",
      "SHANGHAI",
      "shanghai-count",
      expect.objectContaining({
        from: "2026-01-01T00:00:00+01:00",
        to: "2026-02-01T00:00:00+01:00",
      }),
    );
  });

  it("passes a numeric variation to the service", async () => {
    vi.mocked(getGameSection).mockResolvedValue({
      ok: false,
      code: "NOT_FOUND",
    });

    await GET({
      locals,
      params: { gameTypeKey: "501", sectionId: "completion" },
      url: makeUrl("501", "completion", {
        from: "2026-01-01T00:00:00+01:00",
        to: "2026-02-01T00:00:00+01:00",
        variation: "301",
      }),
    } as never);

    expect(getGameSection).toHaveBeenCalledWith(
      "player-1",
      "501",
      "completion",
      expect.objectContaining({ variation: 301 }),
    );
  });

  it("422s on an out-of-range variation", async () => {
    const response = await GET({
      locals,
      params: { gameTypeKey: "501", sectionId: "completion" },
      url: makeUrl("501", "completion", {
        from: "2026-01-01T00:00:00+01:00",
        to: "2026-02-01T00:00:00+01:00",
        variation: "1",
      }),
    } as never);

    expect(response.status).toBe(422);
    expect(getGameSection).not.toHaveBeenCalled();
  });
});
