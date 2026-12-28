import { beforeEach, describe, expect, it, vi } from "vitest";
import type { PersistFactory } from "@alpinejs/persist";
import { SessionApiError } from "@client/api/session-api-error";
import type { CheckoutAnswerFact } from "@lib/types";

const save = vi.fn();
const fetchReview = vi.fn();
vi.mock("@client/api/checkout-answers", () => ({
  saveCheckoutAnswers: (body: unknown) => save(body),
  fetchCheckoutReview: (tz: string) => fetchReview(tz),
}));

const { checkoutAnswersStore } = await import("@stores/checkout-answers.store");

const persist = (() => (initial: unknown) => ({
  as: () => initial,
})) as unknown as PersistFactory;

const answer = (second: number, target = 134): CheckoutAnswerFact => ({
  target,
  answer: "T20 T14 D16",
  responseMs: 900,
  answeredAt: new Date(Date.UTC(2026, 11, 28, 10, 0, second)).toISOString(),
});

beforeEach(() => {
  save.mockReset().mockResolvedValue(undefined);
  fetchReview.mockReset().mockResolvedValue({ items: [] });
});

describe("checkoutAnswersStore.load", () => {
  it("sends what waits before it reads where the checkouts stand", async () => {
    const store = checkoutAnswersStore(persist);
    store.add(answer(1));
    const item = { gap: 3, due: "2026-12-31", missed: false, first: "x" };
    fetchReview.mockResolvedValue({ items: [{ target: 134, ...item }] });
    await store.load();
    expect(save.mock.invocationCallOrder[0]).toBeLessThan(
      fetchReview.mock.invocationCallOrder[0],
    );
    expect([store.progress, store.unsent]).toEqual([{ 134: item }, []]);
  });

  it("counts answers that could not be sent", async () => {
    const store = checkoutAnswersStore(persist);
    store.add(answer(1));
    save.mockRejectedValue(new Error("offline"));
    await store.load();
    expect(store.progress?.[134].gap).toBe(3);
    expect(store.unsent).toHaveLength(1);
  });

  it("reports a failed load and clears it on the next one", async () => {
    const store = checkoutAnswersStore(persist);
    fetchReview.mockRejectedValueOnce(new Error("offline"));
    await store.load();
    expect([store.failed, store.progress]).toEqual([true, null]);
    await store.load();
    expect([store.failed, store.progress]).toEqual([false, {}]);
  });
});

describe("checkoutAnswersStore.flush", () => {
  it("sends batches of 200", async () => {
    const store = checkoutAnswersStore(persist);
    for (let i = 0; i < 201; i += 1) store.add(answer(i));
    await store.flush();
    expect(save.mock.calls.map(([{ answers }]) => answers.length)).toEqual([
      200, 1,
    ]);
    expect(store.unsent).toEqual([]);
  });

  it("keeps an answer given while a batch is on its way", async () => {
    const store = checkoutAnswersStore(persist);
    store.add(answer(1));
    save.mockImplementationOnce(async () => store.add(answer(2)));
    save.mockRejectedValueOnce(new Error("offline"));
    await store.flush();
    expect(store.unsent).toEqual([answer(2)]);
  });

  it("drops a batch the server refuses", async () => {
    const store = checkoutAnswersStore(persist);
    store.add(answer(1));
    save.mockRejectedValue(new SessionApiError("VALIDATION_FAILED", "bad"));
    await store.flush();
    expect(store.unsent).toEqual([]);
  });
});

describe("checkoutAnswersStore.add", () => {
  it("moves a loaded checkout on at once", async () => {
    const store = checkoutAnswersStore(persist);
    await store.load();
    store.add(answer(1));
    expect(store.progress?.[134]).toMatchObject({ gap: 3, missed: false });
  });
});
