import { describe, expect, it } from "vitest";
import { dartsInVisit, skillHero } from "@lib/stats/skills/skill-view";
import {
  NO_ROUTINE_DOUBLES,
  ROUTINE_DOUBLES,
} from "../doubles/routine-doubles-fixture";

describe("dartsInVisit", () => {
  it("marks the dart with the highest rate", () => {
    const darts = dartsInVisit(ROUTINE_DOUBLES.byDart);
    expect(darts.map(({ name, rate, best }) => [name, rate, best])).toEqual([
      ["1st", "8.0%", false],
      ["2nd", "14.5%", true],
      ["3rd", "8.5%", false],
    ]);
    expect(darts[1]!.width).toBe(100);
  });

  it("marks none before the first hit", () => {
    for (const dart of dartsInVisit(NO_ROUTINE_DOUBLES.byDart))
      expect(dart).toMatchObject({ rate: "–", width: 0, best: false });
  });
});

describe("skillHero", () => {
  const wording = {
    distanceLabel: "Sideways",
    judgedOn: "distance to the wire",
    targets: "segments",
  };

  it("uses the skill's own words", () => {
    expect(skillHero(ROUTINE_DOUBLES, wording).comparison).toMatchObject({
      distanceLabel: "Sideways",
      sentence:
        "Judged on distance to the wire. It counts as better from 3.5 mm closer.",
    });
    expect(
      skillHero(NO_ROUTINE_DOUBLES, wording).untilComparison!.sentence,
    ).toContain("600 more routine darts at segments");
  });
});
