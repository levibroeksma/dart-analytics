import { describe, expect, it } from "vitest";
import {
  BOBS27_MINUTES_MAX,
  BOBS27_MINUTES_MIN,
} from "@lib/game/bobs27-duration";
import { ROUTINE_GAME_STEPS } from "@services/routines/game-step";

describe("the Bob's 27 clock range", () => {
  it("is the range a routine step may set", () => {
    expect(ROUTINE_GAME_STEPS.BOBS27_V3.minuteBounds).toEqual({
      min: BOBS27_MINUTES_MIN,
      max: BOBS27_MINUTES_MAX,
    });
  });
});
