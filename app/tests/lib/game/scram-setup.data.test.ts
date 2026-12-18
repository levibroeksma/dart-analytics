import { describe, it, expect, vi } from "vitest";
import { scramSetup } from "@lib/game/scram-setup.data";
import type { ScramSetupContext } from "@lib/types";

vi.mock("@client/api/sessions");
vi.mock("@client/api/configuration-templates");

describe("scramSetup", () => {
  it("starts only with a guest seated", () => {
    const setup = scramSetup();
    const ctx = (count: number) =>
      ({
        ...setup,
        guests: Array.from({ length: count }, (_, i) => ({
          displayName: `G${i}`,
        })),
      }) as unknown as ScramSetupContext;
    expect(setup.canStart.call(ctx(0))).toBe(false);
    expect(setup.canStart.call(ctx(1))).toBe(true);
  });

  it("does not start while no guest is seated", async () => {
    const setup = scramSetup();
    const ctx = {
      ...setup,
      guests: [],
      presets: [],
      error: "",
    } as unknown as ScramSetupContext;
    await setup.start.call(ctx);
    expect(ctx.error).toBe("");
  });
});
