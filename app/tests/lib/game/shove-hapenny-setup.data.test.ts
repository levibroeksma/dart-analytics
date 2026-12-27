import { describe, it, expect, vi, beforeEach } from "vitest";
import { shoveHapennySetup } from "@lib/game/shove-hapenny-setup.data";
import type { ShoveHapennySetupContext } from "@lib/types";
import * as sessionsApi from "@client/api/sessions";
import { singleSlotRecords } from "../../support/single-slot-records";

vi.mock("@client/api/sessions");
vi.mock("@client/api/configuration-templates");

const PRESET = {
  configurationTemplateId: "tmpl-shoveHapenny",
  gameTypeKey: "SHOVE_HAPENNY",
  name: "Shove Ha'penny",
  description: null,
  configuration: {},
  isSystemTemplate: true,
} as never;

const guests = (count: number) =>
  Array.from({ length: count }, (_, index) => ({ displayName: `G${index}` }));

describe("shoveHapennySetup", () => {
  let store: ShoveHapennySetupContext["$store"];

  beforeEach(() => {
    vi.clearAllMocks();
    store = {
      game: {
        ...singleSlotRecords(),
        sessionId: null,
        reset: vi.fn(),
        startSession: vi.fn(),
      },
      settings: {
        captureModeKey: "RECREATIONAL",
        inputModeKey: "DETAILED_DARTS",
      },
    } as never;
    vi.stubGlobal("location", { href: "" });
  });

  function createSetup(guestCount: number): ShoveHapennySetupContext {
    return {
      ...shoveHapennySetup(),
      $store: store,
      presets: [PRESET],
      guests: guests(guestCount),
    } as unknown as ShoveHapennySetupContext;
  }

  it("starts with exactly one guest seated", () => {
    expect(createSetup(0).canStart()).toBe(false);
    expect(createSetup(1).canStart()).toBe(true);
    expect(createSetup(2).canStart()).toBe(false);
  });

  it("starts a Shove Ha'penny session on nine beds with gifting", async () => {
    vi.mocked(sessionsApi.createSession).mockResolvedValue({
      sessionId: "sid",
      participants: [],
    } as never);
    const setup = createSetup(1);
    await setup.start();
    const call = vi.mocked(sessionsApi.createSession).mock
      .calls[0][0] as unknown as {
      rulesetVersionKey: string;
      config: { overrides?: unknown };
    };
    expect(call.rulesetVersionKey).toBe("SHOVE_HAPENNY_V2");
    expect(call.config.overrides).toEqual({
      beds: 9,
      surplus: "OPPONENT",
    });
  });

  it("seats one typed guest, no more", () => {
    const setup = shoveHapennySetup();
    const ctx = {
      ...setup,
      guests: guests(0),
      bot: null,
      newGuestName: "Alex",
      showAddGuestModal: true,
    } as unknown as ShoveHapennySetupContext;
    setup.addGuest.call(ctx);
    expect(ctx.guests).toHaveLength(1);
    ctx.newGuestName = "Sam";
    setup.addGuest.call(ctx);
    expect(ctx.guests).toHaveLength(1);
  });
});
