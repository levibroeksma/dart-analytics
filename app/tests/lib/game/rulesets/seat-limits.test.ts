import { describe, expect, it } from "vitest";
import { SEAT_CAPS, SEAT_FLOORS } from "@lib/game/rulesets/seat-limits";
import { RULESET_DARTBOT } from "@lib/game/rulesets/capabilities";

describe("seat limits", () => {
  it("reads both limits off one seating table", () => {
    expect([SEAT_FLOORS.KNOCKOUT_V2, SEAT_CAPS.KNOCKOUT_V2]).toEqual([3, 4]);
    expect([SEAT_FLOORS.SNOOKER_DARTS_V2, SEAT_CAPS.SNOOKER_DARTS_V2]).toEqual([
      2, 2,
    ]);
    expect([SEAT_FLOORS.TUOD_V1, SEAT_CAPS.TUOD_V1]).toEqual([1, 2]);
    expect(SEAT_CAPS.TACTICS_V1).toBeUndefined();
  });

  it("never sets a floor above its cap", () => {
    for (const [key, floor] of Object.entries(SEAT_FLOORS)) {
      expect([key, floor <= (SEAT_CAPS[key] ?? 1)]).toEqual([key, true]);
    }
  });

  it("seats every version of a guest game alike", () => {
    const seats = (key: string) => [SEAT_CAPS[key], SEAT_FLOORS[key]];
    const versions = Object.keys(SEAT_CAPS).filter(
      (key) => SEAT_FLOORS[key] > 1 && !key.endsWith("_V1"),
    );
    expect(versions).toEqual(
      expect.arrayContaining([
        "GOTCHA_V2",
        "KNOCKOUT_V2",
        "STEEPLECHASE_V2",
        "BINGO_DARTS_V2",
        "PRISONER_V2",
        "GOLF_DARTS_V2",
        "SNOOKER_DARTS_V2",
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
