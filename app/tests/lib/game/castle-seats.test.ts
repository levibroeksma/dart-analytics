import { describe, it, expect } from "vitest";
import { castleSeatResult } from "@lib/game/castle-seats";

describe("castleSeatResult", () => {
  it("projects a folded seat to its stored row", () => {
    expect(
      castleSeatResult({
        participantRef: "p1",
        sideKey: "A",
        number: 20,
        bricks: 15,
        built: 17,
        removed: 4,
        visits: 6,
        crowned: false,
      }),
    ).toEqual({
      participantRef: "p1",
      sideKey: "A",
      number: 20,
      bricks: 15,
      built: 17,
      removed: 4,
      visits: 6,
    });
  });
});
