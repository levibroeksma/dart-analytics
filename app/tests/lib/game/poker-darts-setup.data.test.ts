import { describe, it, expect, vi, beforeEach } from "vitest";
import { pokerDartsSetup } from "@lib/game/poker-darts-setup.data";
import type { PokerDartsSetupContext } from "@lib/types";
import * as sessionsApi from "@client/api/sessions";
import { singleSlotRecords } from "../../support/single-slot-records";

vi.mock("@client/api/sessions");
vi.mock("@client/api/configuration-templates");

const PRESET = {
  configurationTemplateId: "tmpl-poker",
  gameTypeKey: "POKER_DARTS",
  name: "Poker Darts",
  description: null,
  configuration: {},
  isSystemTemplate: true,
} as never;

const guests = (count: number) =>
  Array.from({ length: count }, (_, index) => ({ displayName: `G${index}` }));

describe("pokerDartsSetup", () => {
  let store: PokerDartsSetupContext["$store"];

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

  function createSetup(guestCount: number): PokerDartsSetupContext {
    return {
      ...pokerDartsSetup(),
      $store: store,
      presets: [PRESET],
      guests: guests(guestCount),
    } as unknown as PokerDartsSetupContext;
  }

  it("starts with one to three guests seated, never none or more", () => {
    expect(createSetup(0).canStart()).toBe(false);
    expect(createSetup(1).canStart()).toBe(true);
    expect(createSetup(3).canStart()).toBe(true);
    expect(createSetup(4).canStart()).toBe(false);
  });

  it("starts a Poker Darts session with the clamped round count", async () => {
    vi.mocked(sessionsApi.createSession).mockResolvedValue({
      sessionId: "sid",
      participants: [],
    } as never);
    const setup = createSetup(2);
    expect(setup.rounds).toBe(5);
    setup.rounds = 40;
    await setup.start();
    const call = vi.mocked(sessionsApi.createSession).mock
      .calls[0][0] as unknown as {
      rulesetVersionKey: string;
      config: { overrides?: unknown };
    };
    expect(call.rulesetVersionKey).toBe("POKER_DARTS_V1");
    expect(call.config.overrides).toEqual({ rounds: 20 });
  });

  it("seats up to three typed guests", () => {
    const setup = pokerDartsSetup();
    const ctx = {
      ...setup,
      guests: guests(2),
      bot: null,
      newGuestName: "Alex",
      showAddGuestModal: true,
    } as unknown as PokerDartsSetupContext;
    setup.addGuest.call(ctx);
    expect(ctx.guests).toHaveLength(3);
    ctx.newGuestName = "Sam";
    setup.addGuest.call(ctx);
    expect(ctx.guests).toHaveLength(3);
  });
});
