import { describe, expect, it } from "vitest";
import { SEAT_CAPS, SEAT_FLOORS } from "@lib/game/rulesets/seat-limits";
import { RULESET_DARTBOT } from "@lib/game/rulesets/capabilities";

describe("seat limits", () => {
  it("never sets a floor above its cap", () => {
    for (const [key, floor] of Object.entries(SEAT_FLOORS)) {
      expect([key, floor <= (SEAT_CAPS[key] ?? 1)]).toEqual([key, true]);
    }
  });

  it("seats every version of a guest game alike", () => {
    const seats = (key: string) => [SEAT_CAPS[key], SEAT_FLOORS[key]];
    const versions = Object.keys(SEAT_CAPS).filter(
      (key) => SEAT_FLOORS[key] !== undefined && !key.endsWith("_V1"),
    );
    expect(versions).toEqual(
      expect.arrayContaining([
        "GOTCHA_V2",
        "KNOCKOUT_V2",
        "STEEPLECHASE_V2",
        "BINGO_DARTS_V2",
        "PRISONER_V2",
      ]),
    );
    for (const key of versions)
      expect([key, seats(key)]).toEqual([
        key,
        seats(key.replace(/_V\d+$/, "_V1")),
      ]);
  });

  it("gives every DartBot ruleset a second seat for the bot", () => {
    for (const key of Object.keys(RULESET_DARTBOT)) {
      expect([key, (SEAT_CAPS[key] ?? 1) >= 2]).toEqual([key, true]);
    }
  });
});
