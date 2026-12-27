import { describe, expect, it } from "vitest";
import { holeLines } from "@lib/game/hole-lines";

describe("holeLines", () => {
  it("puts five holes on each of four lines", () => {
    const scores = Array.from({ length: 20 }, (_, index) => index + 1);
    expect(holeLines(scores, 1, String)).toEqual([
      "1 2 3 4 5",
      "6 7 8 9 10",
      "11 12 13 14 15",
      "16 17 18 19 20",
    ]);
  });

  it("starts at the round's first hole and dashes lines without a played one", () => {
    expect(holeLines([3, 4], 11, (score) => `+${score}`)).toEqual([
      "—",
      "—",
      "+3 +4",
      "—",
    ]);
  });
});
