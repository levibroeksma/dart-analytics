import { describe, expect, it } from "vitest";
import { scoreboardColumns } from "@lib/ui/scoreboard-columns";

describe("scoreboardColumns", () => {
  it("gives mark rows two thirds of the card", () => {
    expect(scoreboardColumns("marks")).toBe(
      "phone-wide:grid-cols-scoreboard-marks",
    );
  });

  it("gives a table the wider column, and stat tiles the narrower one", () => {
    expect(scoreboardColumns("table")).toBe(
      "phone-wide:grid-cols-scoreboard-rows",
    );
    expect(scoreboardColumns("tiles")).toBe(
      "phone-wide:grid-cols-scoreboard-wide",
    );
  });
});
