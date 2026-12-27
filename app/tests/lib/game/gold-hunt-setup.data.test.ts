import { describe, it, expect, vi } from "vitest";
import { goldHuntSetup } from "@lib/game/gold-hunt-setup.data";
import * as sessionsApi from "@client/api/sessions";
import { singleSlotRecords } from "../../support/single-slot-records";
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

  it("starts on ten rounds with equal gold a draw", () => {
    expect(goldHuntSetup().settings).toEqual({
      rounds: 10,
      equalGold: "DRAW",
    });
  });

  it("starts a V2 session with the chosen rounds and equal-gold rule", async () => {
    vi.mocked(sessionsApi.createSession).mockResolvedValue({
      sessionId: "sid",
      participants: [{ ref: "p1" }, { ref: "p2" }],
    } as never);
    vi.stubGlobal("location", { href: "" });
    const setup = goldHuntSetup();
    await setup.start.call({
      ...setup,
      guests: [{ displayName: "Friend" }],
      presets: [
        {
          configurationTemplateId: "tmpl",
          configuration: { rounds: 10, target: 181, gold_per_hit: 3 },
        },
      ],
      settings: { rounds: "15", equalGold: "EXTRA_ROUND" },
      $store: {
        game: {
          ...singleSlotRecords(),
          reset: vi.fn(),
          startSession: vi.fn(),
        },
        settings: {
          captureModeKey: "RECREATIONAL",
          inputModeKey: "DETAILED_DARTS",
        },
      },
    } as unknown as GoldHuntSetupContext);
    expect(sessionsApi.createSession).toHaveBeenCalledWith(
      expect.objectContaining({
        rulesetVersionKey: "GOLD_HUNT_V2",
        config: expect.objectContaining({
          overrides: { rounds: 15, equal_gold: "EXTRA_ROUND" },
        }),
      }),
    );
  });
});
