import { describe, it, expect, vi, beforeEach } from "vitest";
import { blackjackDartsSetup } from "@lib/game/blackjack-darts-setup.data";
import type { BlackjackDartsSetupContext } from "@lib/types";
import * as sessionsApi from "@client/api/sessions";
import { singleSlotRecords } from "../../support/single-slot-records";

vi.mock("@client/api/sessions");
vi.mock("@client/api/configuration-templates");

const PRESET = {
  configurationTemplateId: "tmpl-blackjack",
  gameTypeKey: "BLACKJACK_DARTS",
  name: "Blackjack Darts",
  description: null,
  configuration: {},
  isSystemTemplate: true,
} as never;

const guests = (count: number) =>
  Array.from({ length: count }, (_, index) => ({ displayName: `G${index}` }));

describe("blackjackDartsSetup", () => {
  let store: BlackjackDartsSetupContext["$store"];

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

  function createSetup(guestCount: number): BlackjackDartsSetupContext {
    return {
      ...blackjackDartsSetup(),
      $store: store,
      presets: [PRESET],
      guests: guests(guestCount),
    } as unknown as BlackjackDartsSetupContext;
  }

  it("starts with one to three guests seated, never none or more", () => {
    expect(createSetup(0).canStart()).toBe(false);
    expect(createSetup(1).canStart()).toBe(true);
    expect(createSetup(3).canStart()).toBe(true);
    expect(createSetup(4).canStart()).toBe(false);
  });

  it("starts a V2 session with the chosen rounds", async () => {
    vi.mocked(sessionsApi.createSession).mockResolvedValue({
      sessionId: "sid",
      participants: [],
    } as never);
    const setup = createSetup(2);
    setup.settings.rounds = "3" as never;
    await setup.start();
    const call = vi.mocked(sessionsApi.createSession).mock
      .calls[0][0] as unknown as {
      rulesetVersionKey: string;
      config: { overrides?: unknown };
    };
    expect(call.rulesetVersionKey).toBe("BLACKJACK_DARTS_V2");
    expect(call.config.overrides).toEqual({ rounds: 3 });
  });

  it("seats up to three typed guests", () => {
    const setup = blackjackDartsSetup();
    const ctx = {
      ...setup,
      guests: guests(2),
      bot: null,
      newGuestName: "Alex",
      showAddGuestModal: true,
    } as unknown as BlackjackDartsSetupContext;
    setup.addGuest.call(ctx);
    expect(ctx.guests).toHaveLength(3);
    ctx.newGuestName = "Sam";
    setup.addGuest.call(ctx);
    expect(ctx.guests).toHaveLength(3);
  });
});
