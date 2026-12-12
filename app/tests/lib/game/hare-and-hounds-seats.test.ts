import { describe, it, expect } from "vitest";
import { hareAndHoundsSeatResult } from "@lib/game/hare-and-hounds-seats";

describe("hareAndHoundsSeatResult", () => {
  it("projects a folded seat to its stored row, dropping the visit's aim", () => {
    expect(
      hareAndHoundsSeatResult({
        participantRef: "p2",
        sideKey: "B",
        role: "HOUND",
        steps: 7,
        number: 6,
        aim: 13,
        visits: 4,
      }),
    ).toEqual({
      participantRef: "p2",
      sideKey: "B",
      role: "HOUND",
      steps: 7,
      number: 6,
      visits: 4,
    });
  });
});
