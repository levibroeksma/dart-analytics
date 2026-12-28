import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@client/api/client", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  apiRequest: vi.fn(),
}));
import { apiRequest } from "@client/api/client";
import {
  fetchCheckoutReview,
  saveCheckoutAnswers,
} from "@client/api/checkout-answers";

const ok = (data: unknown) => ({ ok: true as const, data, requestId: "r" });

beforeEach(() => vi.clearAllMocks());

describe("client checkout answers api", () => {
  it("posts a batch", async () => {
    vi.mocked(apiRequest).mockResolvedValue(ok(null));
    const body = { answers: [] };
    await saveCheckoutAnswers(body);
    expect(apiRequest).toHaveBeenCalledWith("/api/checkout-answers", {
      method: "POST",
      body: JSON.stringify(body),
    });
  });

  it("reads the review in a time zone", async () => {
    vi.mocked(apiRequest).mockResolvedValue(ok({ items: [] }));
    expect(await fetchCheckoutReview("Europe/Amsterdam")).toEqual({
      items: [],
    });
    expect(apiRequest).toHaveBeenCalledWith(
      "/api/checkout-answers/review?tz=Europe%2FAmsterdam",
    );
  });
});
