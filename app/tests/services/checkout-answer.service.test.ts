import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@db/client", () => ({ getDb: () => "db" }));
vi.mock("@repositories/checkout-answer.repository", () => ({
  findCheckoutAnswers: vi.fn(),
  insertCheckoutAnswers: vi.fn(),
}));
import {
  findCheckoutAnswers,
  insertCheckoutAnswers,
} from "@repositories/checkout-answer.repository";
import {
  getCheckoutReview,
  saveCheckoutAnswers,
} from "@services/checkout-answer.service";

const ANSWER = {
  target: 134,
  answer: "T20 T18 D13",
  responseMs: 900,
  answeredAt: "2026-12-27T23:30:00.000Z",
};
const UUID_V7 = /^[0-9a-f]{8}-[0-9a-f]{4}-7/;

beforeEach(() => vi.clearAllMocks());

describe("saveCheckoutAnswers", () => {
  it("gives every answer its own id", async () => {
    await saveCheckoutAnswers("player-1", [ANSWER, ANSWER]);
    expect(insertCheckoutAnswers).toHaveBeenCalledWith("db", "player-1", [
      { ...ANSWER, id: expect.stringMatching(UUID_V7) },
      { ...ANSWER, id: expect.stringMatching(UUID_V7) },
    ]);
    const [, , rows] = vi.mocked(insertCheckoutAnswers).mock.calls[0];
    expect(rows[0].id).not.toBe(rows[1].id);
  });
});

describe("getCheckoutReview", () => {
  it("derives the next day in the caller's time zone from the last 400 days", async () => {
    vi.mocked(findCheckoutAnswers).mockResolvedValue([ANSWER]);
    const result = await getCheckoutReview(
      "player-1",
      "Europe/Amsterdam",
      new Date("2026-12-28T10:00:00Z"),
    );
    expect(findCheckoutAnswers).toHaveBeenCalledWith(
      "db",
      "player-1",
      "2025-11-23T10:00:00.000Z",
    );
    const item = { gap: 1, due: "2026-12-29", missed: true };
    expect(result).toEqual({
      ok: true,
      data: { items: [{ target: 134, ...item, first: "2026-12-28" }] },
    });
  });
});
