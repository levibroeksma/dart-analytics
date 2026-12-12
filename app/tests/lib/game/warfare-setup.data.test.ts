import { describe, it, expect, vi } from "vitest";
import { warfareSetup } from "@lib/game/warfare-setup.data";
import type { WarfareSetupContext } from "@lib/types";

vi.mock("@client/api/sessions");
vi.mock("@client/api/configuration-templates");

describe("warfareSetup", () => {
  it("is the guest-required controller: Start waits for a guest", () => {
    const setup = warfareSetup();
    const ctx = (guests: unknown[]) =>
      ({ ...setup, guests }) as unknown as WarfareSetupContext;
    expect(setup.canStart.call(ctx([]))).toBe(false);
    expect(setup.canStart.call(ctx([{}]))).toBe(true);
  });

  it("starts the player on the top army", () => {
    expect(warfareSetup().playerArmy).toBe("TOP");
  });
});
