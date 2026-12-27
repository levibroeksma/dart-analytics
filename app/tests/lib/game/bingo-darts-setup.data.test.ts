import { describe, it, expect, vi, beforeEach } from "vitest";
import { bingoDartsSetup } from "@lib/game/bingo-darts-setup.data";
import type { BingoDartsSetupContext } from "@lib/types";
import * as sessionsApi from "@client/api/sessions";
import { singleSlotRecords } from "../../support/single-slot-records";

vi.mock("@client/api/sessions");
vi.mock("@client/api/configuration-templates");

const PRESET = {
  configurationTemplateId: "tmpl-bingo",
  gameTypeKey: "BINGO_DARTS",
  name: "Bingo Darts",
  description: null,
  configuration: {
    cards: [
      [1, 2, 3, 4, 5],
      [6, 7, 8, 9, 10],
    ],
  },
  isSystemTemplate: true,
} as never;

const guests = (count: number) =>
  Array.from({ length: count }, (_, index) => ({ displayName: `G${index}` }));

describe("bingoDartsSetup", () => {
  let store: BingoDartsSetupContext["$store"];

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

  function createSetup(guestCount: number): BingoDartsSetupContext {
    return {
      ...bingoDartsSetup(),
      $store: store,
      presets: [PRESET],
      guests: guests(guestCount),
    } as unknown as BingoDartsSetupContext;
  }

  it("starts with one to three guests seated, never none or more", () => {
    expect(createSetup(0).canStart()).toBe(false);
    expect(createSetup(1).canStart()).toBe(true);
    expect(createSetup(3).canStart()).toBe(true);
    expect(createSetup(4).canStart()).toBe(false);
  });

  it("deals one card per seat at Start, sent as overrides", async () => {
    vi.mocked(sessionsApi.createSession).mockResolvedValue({
      sessionId: "sid",
      participants: [],
    } as never);
    const setup = createSetup(2);
    await setup.start();
    const call = vi.mocked(sessionsApi.createSession).mock
      .calls[0][0] as unknown as {
      rulesetVersionKey: string;
      config: { overrides: { cards: number[][] } };
    };
    expect(call.rulesetVersionKey).toBe("BINGO_DARTS_V2");
    const { cards } = call.config.overrides;
    expect(cards).toHaveLength(3);
    expect(cards.every((card) => card.length === 5)).toBe(true);
    expect(new Set(cards.flat()).size).toBe(15);
  });

  it("deals every seat the same card, in the order drawn, when set so", async () => {
    vi.mocked(sessionsApi.createSession).mockResolvedValue({
      sessionId: "sid",
      participants: [],
    } as never);
    const setup = createSetup(3);
    setup.cardDeal = "SAME";
    setup.cardSize = 9;
    setup.settings = { order: "AS_DEALT" };
    await setup.start();
    const { overrides } = vi.mocked(sessionsApi.createSession).mock.calls[0][0]
      .config as unknown as {
      overrides: { cards: number[][]; order: string };
    };
    expect(overrides.order).toBe("AS_DEALT");
    expect(overrides.cards).toHaveLength(4);
    expect(new Set(overrides.cards.map((card) => card.join())).size).toBe(1);
    expect(new Set(overrides.cards[0]).size).toBe(9);
  });

  it("blocks Start while 1–20 cannot fill the cards", () => {
    const setup = createSetup(2);
    setup.cardSize = 7;
    expect(setup.cardLimit()).toBe(6);
    expect(setup.canStart()).toBe(false);
    setup.cardDeal = "SAME";
    expect(setup.canStart()).toBe(true);
  });

  it("seats up to three typed guests", () => {
    const setup = bingoDartsSetup();
    const ctx = {
      ...setup,
      guests: guests(2),
      bot: null,
      newGuestName: "Alex",
      showAddGuestModal: true,
    } as unknown as BingoDartsSetupContext;
    setup.addGuest.call(ctx);
    expect(ctx.guests).toHaveLength(3);
    ctx.newGuestName = "Sam";
    setup.addGuest.call(ctx);
    expect(ctx.guests).toHaveLength(3);
  });
});
