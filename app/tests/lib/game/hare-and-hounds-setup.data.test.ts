import { describe, it, expect, vi } from "vitest";
import { hareAndHoundsSetup } from "@lib/game/hare-and-hounds-setup.data";
import type { HareAndHoundsSetupContext } from "@lib/types";

vi.mock("@client/api/sessions");
vi.mock("@client/api/configuration-templates");

describe("hareAndHoundsSetup", () => {
  it("is the guest-required controller: Start waits for a guest", () => {
    const setup = hareAndHoundsSetup();
    const ctx = (guests: unknown[]) =>
      ({ ...setup, guests }) as unknown as HareAndHoundsSetupContext;
    expect(setup.canStart.call(ctx([]))).toBe(false);
    expect(setup.canStart.call(ctx([{}]))).toBe(true);
  });
});
