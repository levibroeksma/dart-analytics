import { describe, it, expect, vi } from "vitest";
import {
  clampGoldHuntRounds,
  goldHuntSetup,
} from "@lib/game/gold-hunt-setup.data";
import type { GoldHuntSetupContext } from "@lib/types";

vi.mock("@client/api/sessions");
vi.mock("@client/api/configuration-templates");

describe("goldHuntSetup", () => {
  it("is the guest-required controller: Start waits for a guest", () => {
    const setup = goldHuntSetup();
    const ctx = (guests: unknown[]) =>
      ({ ...setup, guests }) as unknown as GoldHuntSetupContext;
    expect(setup.canStart.call(ctx([]))).toBe(false);
    expect(setup.canStart.call(ctx([{}]))).toBe(true);
  });

  it("starts on ten rounds", () => {
    expect(goldHuntSetup().rounds).toBe(10);
  });

  it("clamps the round count to whole rounds within 5–20", () => {
    expect(clampGoldHuntRounds(3)).toBe(5);
    expect(clampGoldHuntRounds(25)).toBe(20);
    expect(clampGoldHuntRounds(12.7)).toBe(12);
    expect(clampGoldHuntRounds("x")).toBe(10);
  });
});
