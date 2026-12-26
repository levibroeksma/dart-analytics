import { describe, expect, it } from "vitest";
import { scoreboardColumns } from "@lib/ui/scoreboard-columns";

describe("scoreboardColumns", () => {
  it("shares the card equally between the score and mark rows", () => {
    expect(scoreboardColumns("marks")).toBe("phone-wide:grid-cols-2");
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
