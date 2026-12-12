import { describe, it, expect, vi } from "vitest";
import { englishCricketSetup } from "@lib/game/english-cricket-setup.data";
import type { EnglishCricketSetupContext } from "@lib/types";

vi.mock("@client/api/sessions");
vi.mock("@client/api/configuration-templates");

describe("englishCricketSetup", () => {
  it("is the guest-required controller: Start waits for a guest", () => {
    const setup = englishCricketSetup();
    const ctx = (guests: unknown[]) =>
      ({ ...setup, guests }) as unknown as EnglishCricketSetupContext;
    expect(setup.canStart.call(ctx([]))).toBe(false);
    expect(setup.canStart.call(ctx([{}]))).toBe(true);
  });
});
