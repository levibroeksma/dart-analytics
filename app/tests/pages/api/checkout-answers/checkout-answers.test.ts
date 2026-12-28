import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@services/checkout-answer.service", () => ({
  saveCheckoutAnswers: vi.fn(),
  getCheckoutReview: vi.fn(),
}));
import {
  getCheckoutReview,
  saveCheckoutAnswers,
} from "@services/checkout-answer.service";
import { POST } from "@routes/checkout-answers/index";
import { GET } from "@routes/checkout-answers/review";
import {
  MAX_CHECKOUT_ANSWERS,
  SaveCheckoutAnswersRequest,
} from "@routes/types";

const locals = {
  requestId: "req-1",
  auth: { authUserId: "auth-1", playerId: "player-1" },
};
const ANSWER = {
  target: 134,
  answer: "T20 T14 D16",
  responseMs: 900,
  answeredAt: "2026-12-28T10:00:00.000Z",
};

const post = (body: unknown) =>
  POST({
    locals,
    request: new Request("https://example.test/api/checkout-answers", {
      method: "POST",
      body: JSON.stringify(body),
    }),
  } as never);

beforeEach(() => vi.clearAllMocks());

describe("POST /api/checkout-answers", () => {
  it("saves the caller's answers", async () => {
    const response = await post({ answers: [ANSWER] });
    expect(response.status).toBe(201);
    expect(saveCheckoutAnswers).toHaveBeenCalledWith("player-1", [ANSWER]);
  });

  it("refuses a body without answers", async () => {
    const response = await post({ answers: [] });
    expect(response.status).toBe(422);
    expect(saveCheckoutAnswers).not.toHaveBeenCalled();
  });
});

describe("SaveCheckoutAnswersRequest", () => {
  const accepts = (change: object) =>
    SaveCheckoutAnswersRequest.safeParse({
      answers: [{ ...ANSWER, ...change }],
    }).success;

  it.each([
    ["target", 41, 40],
    ["target", 170, 171],
    ["responseMs", 0, -1],
    ["responseMs", 600_000, 600_001],
    ["answer", "a".repeat(20), "a".repeat(21)],
    ["answer", "a", ""],
  ])("holds %s to the table's bounds", (field, inside, outside) => {
    expect(accepts({ [field]: inside })).toBe(true);
    expect(accepts({ [field]: outside })).toBe(false);
  });

  it("caps a batch", () => {
    const answers = Array(MAX_CHECKOUT_ANSWERS + 1).fill(ANSWER);
    expect(SaveCheckoutAnswersRequest.safeParse({ answers }).success).toBe(
      false,
    );
  });
});

describe("GET /api/checkout-answers/review", () => {
  const get = (query: string) =>
    GET({
      locals,
      params: {},
      url: new URL(`https://example.test/api/checkout-answers/review${query}`),
    } as never);

  it("returns the review in the caller's time zone", async () => {
    vi.mocked(getCheckoutReview).mockResolvedValue({
      ok: true,
      data: { items: [] },
    });
    const response = await get("?tz=Europe/Amsterdam");
    expect((await response.json()).data).toEqual({ items: [] });
    expect(getCheckoutReview).toHaveBeenCalledWith(
      "player-1",
      "Europe/Amsterdam",
      expect.any(Date),
    );
  });

  it("refuses an unknown time zone", async () => {
    expect((await get("?tz=Mars/Base")).status).toBe(422);
  });
});
