import { describe, it, expect, vi } from "vitest";
import { castleSetup } from "@lib/game/castle-setup.data";
import type { CastleSetupContext } from "@lib/types";

vi.mock("@client/api/sessions");
vi.mock("@client/api/configuration-templates");

describe("castleSetup", () => {
  it("is the seat-numbers controller for Castle", () => {
    const setup = castleSetup();
    const ctx = { ...setup, guests: [] } as unknown as CastleSetupContext;
    expect(setup.seatNumbers).toEqual([20, 19]);
    expect(setup.startBlockedReason.call(ctx)).toBe(
      "Add a guest to play Castle.",
    );
    expect(setup.canStart.call(ctx)).toBe(false);
  });
});
