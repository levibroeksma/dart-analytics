import { describe, it, expect, vi, beforeEach } from "vitest";
import { snookerDartsSetup } from "@lib/game/snooker-darts-setup.data";
import type { SnookerDartsSetupContext } from "@lib/types";
import * as sessionsApi from "@client/api/sessions";
import { singleSlotRecords } from "../../support/single-slot-records";

vi.mock("@client/api/sessions");
vi.mock("@client/api/configuration-templates");

const PRESET = {
  configurationTemplateId: "tmpl-snookerDarts",
  gameTypeKey: "SNOOKER_DARTS",
  name: "Snooker Darts",
  description: null,
  configuration: {},
  isSystemTemplate: true,
} as never;

const guests = (count: number) =>
  Array.from({ length: count }, (_, index) => ({ displayName: `G${index}` }));

describe("snookerDartsSetup", () => {
  let store: SnookerDartsSetupContext["$store"];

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

  function createSetup(guestCount: number): SnookerDartsSetupContext {
    return {
      ...snookerDartsSetup(),
      $store: store,
      presets: [PRESET],
      guests: guests(guestCount),
    } as unknown as SnookerDartsSetupContext;
  }

  it("starts with exactly one guest seated", () => {
    expect(createSetup(0).canStart()).toBe(false);
    expect(createSetup(1).canStart()).toBe(true);
    expect(createSetup(2).canStart()).toBe(false);
  });

  it("starts a Snooker Darts session on its default settings", async () => {
    vi.mocked(sessionsApi.createSession).mockResolvedValue({
      sessionId: "sid",
      participants: [],
    } as never);
    await createSetup(1).start();
    const call = vi.mocked(sessionsApi.createSession).mock
      .calls[0][0] as unknown as {
      rulesetVersionKey: string;
      config: { overrides: object };
    };
    expect(call.rulesetVersionKey).toBe("SNOOKER_DARTS_V2");
    expect(call.config.overrides).toEqual({ reds: 15 });
  });

  it("seats one typed guest, no more", () => {
    const setup = snookerDartsSetup();
    const ctx = {
      ...setup,
      guests: guests(0),
      bot: null,
      newGuestName: "Alex",
      showAddGuestModal: true,
    } as unknown as SnookerDartsSetupContext;
    setup.addGuest.call(ctx);
    expect(ctx.guests).toHaveLength(1);
    ctx.newGuestName = "Sam";
    setup.addGuest.call(ctx);
    expect(ctx.guests).toHaveLength(1);
  });
});
