import { describe, expect, it, vi } from "vitest";
import {
  marksBullSeatResult,
  marksCategoryInput,
  marksResultsSnapshot,
} from "@lib/game/marks-category-play";
import { initialMarksSeat } from "@modules/game/marks-close.module";
import type { MarksRing } from "@lib/types";

const OBJECTIVES = [20, 19, 25, "DOUBLES"] as const;
const SEAT = {
  ...initialMarksSeat({ participantRef: "p1", sideKey: "A" }, 4),
  points: 0,
};

function context(ring: MarksRing = "SINGLE") {
  return {
    ...marksCategoryInput(OBJECTIVES, 3, () => true),
    ring,
    engine: {},
    finished: false,
    hiddenTurnKey: null,
    commitDart: vi.fn(async () => {}),
    $store: { game: { turns: [] } },
  };
}

describe("marksCategoryInput", () => {
  it("offers the numbers below the objectives only for a double or treble", () => {
    const own = ["20", "19", "Bull"];
    const labels = (ring: MarksRing) =>
      context(ring)
        .tapTargets()
        .map((target) => target.label);
    expect(labels("SINGLE")).toEqual(own);
    expect(labels("DOUBLE")).toEqual([...own, "3", "2", "1"]);
  });

  it("records a tap with the chosen ring, then a miss", async () => {
    const page = context();
    page.setRing("TREBLE");
    await page.recordTarget(19);
    await page.recordMiss();
    expect(page.commitDart.mock.calls).toEqual([
      [expect.objectContaining({ hitTargetNumber: 19, hitZoneKey: "TREBLE" })],
      [expect.objectContaining({ hitTargetNumber: null, hitZoneKey: "MISS" })],
    ]);
  });
});

describe("marks results", () => {
  it("reads the bull's hits from its own place in the objectives", () => {
    const seat = { ...SEAT, objectiveHits: [4, 3, 2, 1] };
    expect(marksBullSeatResult(seat, OBJECTIVES).bulls).toBe(2);
  });

  it("names the winner's side and maps every seat", () => {
    expect(
      marksResultsSnapshot(
        { seats: [SEAT], winnerParticipantRef: "p1" },
        (seat) => seat.participantRef,
      ),
    ).toEqual({ status: "COMPLETE", winningSideKey: "A", seats: ["p1"] });
  });
});
