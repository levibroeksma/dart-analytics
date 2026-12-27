import { describe, it, expect, vi, beforeEach } from "vitest";
import { noughtsAndCrossesSetup } from "@lib/game/noughts-and-crosses-setup.data";
import type { NoughtsAndCrossesSetupContext } from "@lib/types";
import * as sessionsApi from "@client/api/sessions";
import { singleSlotRecords } from "../../support/single-slot-records";

vi.mock("@client/api/sessions");
vi.mock("@client/api/configuration-templates");

const PRESET = {
  configurationTemplateId: "tmpl-noughtsAndCrosses",
  gameTypeKey: "NOUGHTS_AND_CROSSES",
  name: "Noughts and Crosses",
  description: null,
  configuration: {},
  isSystemTemplate: true,
} as never;

const guests = (count: number) =>
  Array.from({ length: count }, (_, index) => ({ displayName: `G${index}` }));

describe("noughtsAndCrossesSetup", () => {
  let store: NoughtsAndCrossesSetupContext["$store"];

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

  function createSetup(guestCount: number): NoughtsAndCrossesSetupContext {
    return {
      ...noughtsAndCrossesSetup(),
      $store: store,
      presets: [PRESET],
      guests: guests(guestCount),
    } as unknown as NoughtsAndCrossesSetupContext;
  }

  it("starts with exactly one guest seated", () => {
    expect(createSetup(0).canStart()).toBe(false);
    expect(createSetup(1).canStart()).toBe(true);
    expect(createSetup(2).canStart()).toBe(false);
  });

  it("starts a Noughts and Crosses session on the mixed grid", async () => {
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
    expect(call.rulesetVersionKey).toBe("NOUGHTS_AND_CROSSES_V2");
    expect(call.config.overrides).toEqual({ grid: "MIXED" });
  });

  it("seats one typed guest, no more", () => {
    const setup = noughtsAndCrossesSetup();
    const ctx = {
      ...setup,
      guests: guests(0),
      bot: null,
      newGuestName: "Alex",
      showAddGuestModal: true,
    } as unknown as NoughtsAndCrossesSetupContext;
    setup.addGuest.call(ctx);
    expect(ctx.guests).toHaveLength(1);
    ctx.newGuestName = "Sam";
    setup.addGuest.call(ctx);
    expect(ctx.guests).toHaveLength(1);
  });
});
