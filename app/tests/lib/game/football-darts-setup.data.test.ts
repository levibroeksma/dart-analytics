import { describe, it, expect, vi } from "vitest";
import { footballDartsSetup } from "@lib/game/football-darts-setup.data";
import type { FootballDartsSetupContext } from "@lib/types";

vi.mock("@client/api/sessions");
vi.mock("@client/api/configuration-templates");

describe("footballDartsSetup", () => {
  it("is the guest-required controller: Start waits for a guest", () => {
    const setup = footballDartsSetup();
    const ctx = (guests: unknown[]) =>
      ({ ...setup, guests }) as unknown as FootballDartsSetupContext;
    expect(setup.canStart.call(ctx([]))).toBe(false);
    expect(setup.canStart.call(ctx([{}]))).toBe(true);
  });
});
