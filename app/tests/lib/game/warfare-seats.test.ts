import { describe, it, expect } from "vitest";
import { warfareSeatResult } from "@lib/game/warfare-seats";

describe("warfareSeatResult", () => {
  it("projects a folded seat to its stored row, counting its soldiers left", () => {
    expect(
      warfareSeatResult({
        participantRef: "p1",
        sideKey: "A",
        army: "TOP",
        alive: [20, 1, 18],
        lives: { 20: 1, 1: 1, 18: 1 },
        taken: 10,
        friendlyFire: 7,
        darts: 30,
      }),
    ).toEqual({
      participantRef: "p1",
      sideKey: "A",
      army: "TOP",
      soldiers: 3,
      taken: 10,
      friendlyFire: 7,
      darts: 30,
    });
  });
});
