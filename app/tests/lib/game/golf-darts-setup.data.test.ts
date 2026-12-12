import { describe, it, expect, vi } from "vitest";
import { golfDartsSetup } from "@lib/game/golf-darts-setup.data";
import type { GolfDartsSetupContext } from "@lib/types";

vi.mock("@client/api/sessions");
vi.mock("@client/api/configuration-templates");

describe("golfDartsSetup", () => {
  it("is the guest-required controller: Start waits for a guest", () => {
    const setup = golfDartsSetup();
    const ctx = (guests: unknown[]) =>
      ({ ...setup, guests }) as unknown as GolfDartsSetupContext;
    expect(setup.canStart.call(ctx([]))).toBe(false);
    expect(setup.canStart.call(ctx([{}]))).toBe(true);
  });
});
