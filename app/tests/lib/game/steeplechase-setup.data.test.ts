import { describe, it, expect, vi } from "vitest";
import { steeplechaseSetup } from "@lib/game/steeplechase-setup.data";
import type { SteeplechaseSetupContext } from "@lib/types";

vi.mock("@client/api/sessions");
vi.mock("@client/api/configuration-templates");

const guests = (count: number) =>
  Array.from({ length: count }, (_, index) => ({ displayName: `G${index}` }));

describe("steeplechaseSetup", () => {
  it("starts with one to three guests seated, never none or more", () => {
    const setup = steeplechaseSetup();
    const ctx = (count: number) =>
      ({
        ...setup,
        guests: guests(count),
      }) as unknown as SteeplechaseSetupContext;
    expect(setup.canStart.call(ctx(0))).toBe(false);
    expect(setup.canStart.call(ctx(1))).toBe(true);
    expect(setup.canStart.call(ctx(3))).toBe(true);
    expect(setup.canStart.call(ctx(4))).toBe(false);
  });

  it("seats up to three typed guests", () => {
    const setup = steeplechaseSetup();
    const ctx = {
      ...setup,
      guests: guests(2),
      bot: null,
      newGuestName: "Alex",
      showAddGuestModal: true,
    } as unknown as SteeplechaseSetupContext;
    setup.addGuest.call(ctx);
    expect(ctx.guests).toHaveLength(3);
    ctx.newGuestName = "Sam";
    setup.addGuest.call(ctx);
    expect(ctx.guests).toHaveLength(3);
  });

  it("skips the starter step: Start goes straight to start, only when allowed", async () => {
    const setup = steeplechaseSetup();
    const start = vi.fn();
    const blocked = { ...setup, guests: guests(1), start } as never;
    await setup.beginStart.call(blocked);
    expect(start).not.toHaveBeenCalled();
    const ready = { ...setup, guests: guests(2), start } as never;
    await setup.beginStart.call(ready);
    expect(ready).not.toHaveProperty("starterOpen", true);
  });
});
