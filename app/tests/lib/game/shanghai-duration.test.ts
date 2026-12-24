import { describe, expect, it } from "vitest";
import {
  SHANGHAI_DEFAULT_MINUTES,
  SHANGHAI_MINUTES,
} from "@lib/game/shanghai-duration";

describe("Shanghai's clock", () => {
  it("runs 3 to 30 minutes, the bounds every GAME step shares", () => {
    expect(SHANGHAI_MINUTES).toEqual({ min: 3, max: 30 });
  });

  it("defaults to minutes inside its own bounds", () => {
    expect(SHANGHAI_DEFAULT_MINUTES).toBeGreaterThanOrEqual(
      SHANGHAI_MINUTES.min,
    );
    expect(SHANGHAI_DEFAULT_MINUTES).toBeLessThanOrEqual(SHANGHAI_MINUTES.max);
  });
});
