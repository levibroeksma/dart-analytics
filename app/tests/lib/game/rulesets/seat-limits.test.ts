import { describe, expect, it } from "vitest";
import { SEAT_CAPS, SEAT_FLOORS } from "@lib/game/rulesets/seat-limits";
import { RULESET_DARTBOT } from "@lib/game/rulesets/capabilities";

describe("seat limits", () => {
  it("never sets a floor above its cap", () => {
    for (const [key, floor] of Object.entries(SEAT_FLOORS)) {
      expect([key, floor <= (SEAT_CAPS[key] ?? 1)]).toEqual([key, true]);
    }
  });

  it("gives every DartBot ruleset a second seat for the bot", () => {
    for (const key of Object.keys(RULESET_DARTBOT)) {
      expect([key, (SEAT_CAPS[key] ?? 1) >= 2]).toEqual([key, true]);
    }
  });
});
