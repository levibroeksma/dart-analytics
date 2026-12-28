import { describe, expect, it } from "vitest";
import {
  countReadouts,
  pathChipReadouts,
  rateReadouts,
  stateReadouts,
} from "@lib/training/routines/play/readouts";
import {
  checkoutMark,
  signedPoints,
} from "@lib/training/routines/play/result-labels";
import { startedDateLabel } from "@lib/training/routines/play/started-label";
import type { RoutinePlayContext } from "@lib/types";

const contextWith = (state: object | null) =>
  ({
    hitCountEngine: state && { state: () => state },
  }) as unknown as RoutinePlayContext;

const closed = contextWith(null);
const open = contextWith({ hits: 3, dartsThrown: 4, passes: null });

describe("readouts", () => {
  it("derive from the open engine, and show the empty value without one", () => {
    const { label } = stateReadouts("hitCountEngine", "—", {
      label: (state) => `${state.hits} hits`,
    });
    expect(label.call(open)).toBe("3 hits");
    expect(label.call(closed)).toBe("—");
  });

  it("count a field, 0 when it is missing or no engine is open", () => {
    const { hits, passes } = countReadouts("hitCountEngine", {
      hits: "hits",
      passes: "passes",
    });
    expect(hits.call(open)).toBe(3);
    expect(passes.call(open)).toBe(0);
    expect(hits.call(closed)).toBe(0);
  });

  it("rate one count over another", () => {
    const { rate } = rateReadouts(
      "hitCountEngine",
      { rate: ["hits", "dartsThrown"] },
      (part, whole) => `${part}/${whole}`,
    );
    expect(rate.call(open)).toBe("3/4");
    expect(rate.call(closed)).toBe("0/0");
  });

  it("page a path around the current stop", () => {
    const chips = pathChipReadouts(
      "path",
      () => [10, 20, 30, 40, 50],
      () => 4,
      4,
    );
    const page = chips.pathRoute.call(closed).split(" ");
    expect(page[chips.pathChipIndex.call(closed)]).toBe("50");
  });
});

describe("result labels", () => {
  it("sign the points of the last attempt", () => {
    expect([null, undefined, 5, 0, -3].map(signedPoints)).toEqual([
      "—",
      "—",
      "+5",
      "0",
      "-3",
    ]);
  });

  it("mark the last checkout", () => {
    expect(
      [null, undefined, "CHECKOUT", "FAILED", true, false].map((last) =>
        checkoutMark(last as "CHECKOUT"),
      ),
    ).toEqual(["—", "—", "✓", "✗", "✓", "✗"]);
  });
});

it("a start label is blank without a usable date", () => {
  expect(startedDateLabel(null)).toBe("");
  expect(startedDateLabel("not a date")).toBe("");
  expect(startedDateLabel("2026-12-24T12:00:00Z")).toContain("24");
});
