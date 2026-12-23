import { describe, it, expect, vi, beforeEach } from "vitest";
import { battleshipDartsSetup } from "@lib/game/battleship-darts-setup.data";
import type { BattleshipDartsSetupContext } from "@lib/types";
import * as sessionsApi from "@client/api/sessions";
import { singleSlotRecords } from "../../support/single-slot-records";

vi.mock("@client/api/sessions");
vi.mock("@client/api/configuration-templates");

const PRESET = {
  configurationTemplateId: "tmpl-battleshipDarts",
  gameTypeKey: "BATTLESHIP_DARTS",
  name: "Battleship Darts",
  description: null,
  configuration: {},
  isSystemTemplate: true,
} as never;

const guests = (count: number) =>
  Array.from({ length: count }, (_, index) => ({ displayName: `G${index}` }));

describe("battleshipDartsSetup", () => {
  let store: BattleshipDartsSetupContext["$store"];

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

  function createSetup(guestCount: number): BattleshipDartsSetupContext {
    return {
      ...battleshipDartsSetup(),
      $store: store,
      presets: [PRESET],
      guests: guests(guestCount),
    } as unknown as BattleshipDartsSetupContext;
  }

  it("starts with exactly one guest seated", () => {
    expect(createSetup(0).canStart()).toBe(false);
    expect(createSetup(1).canStart()).toBe(true);
    expect(createSetup(2).canStart()).toBe(false);
  });

  it("starts a Battleship Darts session with no overrides", async () => {
    vi.mocked(sessionsApi.createSession).mockResolvedValue({
      sessionId: "sid",
      participants: [],
    } as never);
    await createSetup(1).start();
    const call = vi.mocked(sessionsApi.createSession).mock
      .calls[0][0] as unknown as { rulesetVersionKey: string };
    expect(call.rulesetVersionKey).toBe("BATTLESHIP_DARTS_V1");
  });

  it("seats one typed guest, no more", () => {
    const setup = battleshipDartsSetup();
    const ctx = {
      ...setup,
      guests: guests(0),
      bot: null,
      newGuestName: "Alex",
      showAddGuestModal: true,
    } as unknown as BattleshipDartsSetupContext;
    setup.addGuest.call(ctx);
    expect(ctx.guests).toHaveLength(1);
    ctx.newGuestName = "Sam";
    setup.addGuest.call(ctx);
    expect(ctx.guests).toHaveLength(1);
  });
});
