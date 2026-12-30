import { describe, expect, it } from "vitest";
import {
  scoreboardColumns,
  scoreboardFigures,
} from "@lib/ui/scoreboard-columns";

describe("scoreboardColumns", () => {
  it("gives mark rows two thirds of the card, and a capped score on a tablet in landscape", () => {
    expect(scoreboardColumns("marks")).toBe(
      "phone-wide:grid-cols-scoreboard-marks tablet-wide:grid-cols-1 tablet-wide:grid-rows-score tablet-wide:gap-y-5 tablet-wide:marks-numerals",
    );
  });

  it("gives a table the wider column, and stat tiles the narrower one", () => {
    expect(scoreboardColumns("table")).toBe(
      "phone-wide:grid-cols-scoreboard-rows tablet-wide:grid-cols-1 tablet-wide:grid-rows-fill",
    );
    expect(scoreboardColumns("tiles")).toBe(
      "phone-wide:grid-cols-scoreboard-wide tablet-wide:grid-cols-1 tablet-wide:grid-rows-fill",
    );
  });
});

describe("scoreboardFigures", () => {
  it.each(["tiles", "table", "marks"] as const)(
    "puts %s below the score on a tablet in landscape",
    (content) => {
      expect(scoreboardFigures(content)).toMatch(
        /^tablet-wide:border-t tablet-wide:border-l-0 /,
      );
    },
  );

  it("lays tiles side by side and enlarges a table", () => {
    expect(scoreboardFigures("tiles")).toContain(
      "tablet-wide:grid-cols-stat-tiles",
    );
    expect(scoreboardFigures("table")).toContain("tablet-wide:*:zoom-145");
  });
});
