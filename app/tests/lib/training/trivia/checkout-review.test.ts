import { describe, expect, it } from "vitest";
import {
  dueCard,
  reviewQueue,
  reviewTargets,
  stateCounts,
  targetDetail,
} from "@lib/training/trivia/checkout-review";
import { TRIVIA_TARGETS } from "@lib/training/trivia/checkout-trivia-pool";
import type { CheckoutProgress, CheckoutProgressMap } from "@lib/types";

const TODAY = "2026-12-28";
const entry = (
  due: string,
  gap: number,
  missed = false,
  first = "2026-12-01",
): CheckoutProgress => ({ due, gap, missed, first });

const MIXED: CheckoutProgressMap = {
  61: entry("2026-12-28", 1, true),
  62: entry("2026-12-28", 7),
  63: entry("2026-12-20", 3),
  64: entry("2026-12-29", 1, true),
  65: entry("2026-12-29", 3, false, TODAY),
};

/** Every target asked before and not back until `due`. */
const allDue = (due: string, missed: number[] = []): CheckoutProgressMap =>
  Object.fromEntries(
    TRIVIA_TARGETS.map((target) => [
      target,
      entry(due, target > 160 ? 3 : 14, missed.includes(target)),
    ]),
  );

describe("reviewQueue", () => {
  it("asks missed ones, then the ones that are back, then new ones up to ten a day", () => {
    expect(reviewQueue(MIXED, TODAY)).toEqual({
      weak: [61],
      due: [63, 62],
      fresh: [41, 42, 43, 44, 45, 46, 47, 48, 49],
    });
    expect(reviewTargets(MIXED, TODAY).slice(0, 4)).toEqual([61, 63, 62, 41]);
  });

  it("practises the weak ones, or the ten shortest gaps, when nothing waits", () => {
    expect(reviewTargets(allDue("2027-01-02", [90, 80]), TODAY)).toEqual([
      80, 90,
    ]);
    expect(reviewTargets(allDue("2027-01-02"), TODAY)).toEqual([
      161, 162, 163, 164, 165, 166, 167, 168, 169, 170,
    ]);
  });
});

describe("dueCard", () => {
  it("counts what waits today", () => {
    expect(dueCard(MIXED, TODAY)).toEqual({
      count: 12,
      title: "Checkouts to review",
      line: "1 weak, 2 due again and 9 new. About 2 minutes.",
      button: "Start review",
    });
  });

  it("introduces the first ten", () => {
    expect(dueCard({}, TODAY)).toMatchObject({ count: 10, title: "First ten" });
  });

  it.each([
    ["2026-12-29", [90], "130 checkouts are waiting for tomorrow.", "weak"],
    ["2027-01-02", [], "The next checkout comes back in 5 days.", "ten more"],
  ])("is done until %s", (due, missed, line, button) => {
    const card = dueCard(allDue(due, missed), TODAY);
    expect([card.count, card.title, card.line]).toEqual([
      0,
      "Done for today",
      line,
    ]);
    expect(card.button).toContain(button);
  });
});

describe("the map", () => {
  it.each([
    [61, "Missed yesterday"],
    [62, "Back today"],
    [64, "Back tomorrow"],
    [66, "Not asked yet"],
  ])("says when %i is asked: %s", (target, note) => {
    expect(targetDetail(MIXED, target, TODAY).note).toBe(note);
  });

  it("names a bogey not possible and an old miss by its days", () => {
    const old = { 159: entry("2026-12-25", 1, true) };
    expect(targetDetail(old, 159, TODAY)).toEqual({
      target: 159,
      route: "Not possible",
      note: "Missed 4 days ago",
    });
  });

  it("counts the states", () => {
    expect(stateCounts(MIXED)).toEqual({
      KNOWN: 0,
      LEARNING: 3,
      WEAK: 2,
      NEW: 125,
    });
  });
});
