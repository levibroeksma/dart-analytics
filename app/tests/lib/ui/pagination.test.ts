import { describe, expect, it } from "vitest";
import { pageItems } from "@lib/ui/pagination";

describe("pageItems", () => {
  it("lists every page up to seven", () => {
    expect(pageItems(1, 4)).toEqual([1, 2, 3, 4]);
    expect(pageItems(7, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it("collapses the tail near the start", () => {
    expect(pageItems(4, 12)).toEqual([1, 2, 3, 4, 5, "…", 12]);
  });

  it("collapses the head near the end", () => {
    expect(pageItems(9, 12)).toEqual([1, "…", 8, 9, 10, 11, 12]);
  });

  it("collapses both sides in the middle", () => {
    expect(pageItems(6, 12)).toEqual([1, "…", 5, 6, 7, "…", 12]);
  });

  it("shows only the current page when the count is unknown", () => {
    expect(pageItems(3, null)).toEqual([3]);
  });
});
