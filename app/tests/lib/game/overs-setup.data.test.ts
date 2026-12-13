import { describe, it, expect, vi } from "vitest";
import { oversSetup } from "@lib/game/overs-setup.data";
import type { OversSetupContext } from "@lib/types";

vi.mock("@client/api/sessions");
vi.mock("@client/api/configuration-templates");

describe("oversSetup", () => {
  it("locks every rule: Start waits only for a guest", () => {
    const setup = oversSetup();
    const ctx = (guests: unknown[]) =>
      ({ ...setup, guests }) as unknown as OversSetupContext;
    expect(setup.canStart.call(ctx([]))).toBe(false);
    expect(setup.canStart.call(ctx([{}]))).toBe(true);
  });
});
