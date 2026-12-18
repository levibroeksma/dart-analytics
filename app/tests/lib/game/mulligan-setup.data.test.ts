import { describe, it, expect, vi } from "vitest";
import { mulliganSetup } from "@lib/game/mulligan-setup.data";
import type { MulliganSetupContext } from "@lib/types";

vi.mock("@client/api/sessions");
vi.mock("@client/api/configuration-templates");

const guests = (count: number) =>
  Array.from({ length: count }, (_, index) => ({ displayName: `G${index}` }));

function context(count: number, numbers?: number[]) {
  const setup = mulliganSetup();
  return {
    ...setup,
    guests: guests(count),
    ...(numbers ? { numbers } : {}),
  } as unknown as MulliganSetupContext;
}

describe("mulliganSetup", () => {
  it("presets the six numbers 20 down to 15", () => {
    expect(mulliganSetup().numbers).toEqual([20, 19, 18, 17, 16, 15]);
  });

  it("starts with one to three guests seated, never none or more", () => {
    const setup = mulliganSetup();
    expect(setup.canStart.call(context(0))).toBe(false);
    expect(setup.canStart.call(context(1))).toBe(true);
    expect(setup.canStart.call(context(3))).toBe(true);
    expect(setup.canStart.call(context(4))).toBe(false);
  });

  it("blocks Start while a number repeats, and reads select strings as numbers", () => {
    const setup = mulliganSetup();
    const repeated = context(1, [17, 14, 17, 9, 11, 3]);
    expect(setup.numbersValid.call(repeated)).toBe(false);
    expect(setup.canStart.call(repeated)).toBe(false);
    const strings = context(1, ["17", "14", "20", "9", "11", "3"] as never);
    expect(setup.numbersValid.call(strings)).toBe(true);
  });

  it("seats up to three typed guests", () => {
    const setup = mulliganSetup();
    const ctx = {
      ...setup,
      guests: guests(2),
      bot: null,
      newGuestName: "Alex",
      showAddGuestModal: true,
    } as unknown as MulliganSetupContext;
    setup.addGuest.call(ctx);
    expect(ctx.guests).toHaveLength(3);
    ctx.newGuestName = "Sam";
    setup.addGuest.call(ctx);
    expect(ctx.guests).toHaveLength(3);
  });
});
