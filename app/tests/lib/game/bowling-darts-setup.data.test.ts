import { describe, it, expect, vi } from "vitest";
import { bowlingDartsSetup } from "@lib/game/bowling-darts-setup.data";
import type { BowlingDartsSetupContext } from "@lib/types";

vi.mock("@client/api/sessions");
vi.mock("@client/api/configuration-templates");

describe("bowlingDartsSetup", () => {
  const setup = bowlingDartsSetup();
  const ctx = (guests: unknown[], alleyNumber: number | null) =>
    ({ ...setup, guests, alleyNumber }) as unknown as BowlingDartsSetupContext;

  it("starts with no alley number picked", () => {
    expect(setup.alleyNumber).toBeNull();
  });

  it("starts only with a guest seated and an alley number picked", () => {
    expect(setup.canStart.call(ctx([], 17))).toBe(false);
    expect(setup.canStart.call(ctx([{}], null))).toBe(false);
    expect(setup.canStart.call(ctx([{}], 17))).toBe(true);
  });
});
