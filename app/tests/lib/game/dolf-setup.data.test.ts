import { describe, it, expect, vi } from "vitest";
import { dolfSetup } from "@lib/game/dolf-setup.data";
import type { DolfSetupContext } from "@lib/types";

vi.mock("@client/api/sessions");
vi.mock("@client/api/configuration-templates");

describe("dolfSetup", () => {
  it("locks every rule: Start waits only for a guest", () => {
    const setup = dolfSetup();
    const ctx = (guests: unknown[]) =>
      ({ ...setup, guests }) as unknown as DolfSetupContext;
    expect(setup.canStart.call(ctx([]))).toBe(false);
    expect(setup.canStart.call(ctx([{}]))).toBe(true);
    expect("alleyNumber" in setup).toBe(false);
  });
});
