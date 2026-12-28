import { describe, expect, it, vi } from "vitest";
import { checkoutAnswers, vCheckoutAnswers } from "@db/schema";
import {
  findCheckoutAnswers,
  insertCheckoutAnswers,
} from "@repositories/checkout-answer.repository";

const ROW = {
  target: 134,
  answer: "T20 T14 D16",
  responseMs: 900,
  answeredAt: "2026-12-28T10:00:00.000Z",
};

describe("findCheckoutAnswers", () => {
  const read = (rows: unknown[]) => {
    const orderBy = vi.fn(async () => rows);
    const from = vi.fn(() => ({ where: () => ({ orderBy }) }));
    const db = { select: () => ({ from }) } as never;
    return { from, result: findCheckoutAnswers(db, "p1", ROW.answeredAt) };
  };

  it("reads from the view", async () => {
    const { from, result } = read([ROW]);
    expect(await result).toEqual([ROW]);
    expect(from).toHaveBeenCalledWith(vCheckoutAnswers);
  });

  it("rejects a row without its target", async () => {
    await expect(read([{ ...ROW, target: null }]).result).rejects.toThrow(
      "target_number",
    );
  });
});

describe("insertCheckoutAnswers", () => {
  it("skips an answer the player already has for that moment", async () => {
    const onConflictDoNothing = vi.fn(async () => undefined);
    const values = vi.fn(() => ({ onConflictDoNothing }));
    const insert = vi.fn(() => ({ values }));
    await insertCheckoutAnswers({ insert } as never, "p1", [
      { ...ROW, id: "id-1" },
    ]);
    expect(insert).toHaveBeenCalledWith(checkoutAnswers);
    expect(values).toHaveBeenCalledWith([
      expect.objectContaining({
        id: "id-1",
        playerId: "p1",
        targetNumber: 134,
      }),
    ]);
    expect(onConflictDoNothing).toHaveBeenCalledWith({
      target: [checkoutAnswers.playerId, checkoutAnswers.answeredAt],
    });
  });
});
