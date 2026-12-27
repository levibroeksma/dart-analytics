import { describe, it, expect, vi, beforeEach } from "vitest";
import { neighboursSetup } from "@lib/game/neighbours-setup.data";
import type { NeighboursSetupContext } from "@lib/types";
import * as sessionsApi from "@client/api/sessions";
import { singleSlotRecords } from "../../support/single-slot-records";

vi.mock("@client/api/sessions");
vi.mock("@client/api/configuration-templates");

const PRESET = {
  configurationTemplateId: "tmpl-neighbours",
  gameTypeKey: "NEIGHBOURS",
  name: "Neighbours",
  description: null,
  configuration: {},
  isSystemTemplate: true,
} as never;

const guests = (count: number) =>
  Array.from({ length: count }, (_, index) => ({ displayName: `G${index}` }));

describe("neighboursSetup", () => {
  let store: NeighboursSetupContext["$store"];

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

  function createSetup(guestCount: number): NeighboursSetupContext {
    return {
      ...neighboursSetup(),
      $store: store,
      presets: [PRESET],
      guests: guests(guestCount),
    } as unknown as NeighboursSetupContext;
  }

  it("starts solo or with up to three guests", () => {
    expect(createSetup(0).canStart()).toBe(true);
    expect(createSetup(3).canStart()).toBe(true);
    expect(createSetup(4).canStart()).toBe(false);
  });

  it("starts a V2 session with the chosen bull rule", async () => {
    vi.mocked(sessionsApi.createSession).mockResolvedValue({
      sessionId: "sid",
      participants: [],
    } as never);
    const setup = createSetup(1);
    setup.settings.bulls = "PICKS_ONLY";
    await setup.start();
    const call = vi.mocked(sessionsApi.createSession).mock
      .calls[0][0] as unknown as {
      rulesetVersionKey: string;
      config: { overrides?: unknown };
    };
    expect(call.rulesetVersionKey).toBe("NEIGHBOURS_V2");
    expect(call.config.overrides).toEqual({ bulls: "PICKS_ONLY" });
  });

  it("seats three typed guests, no more", () => {
    const setup = neighboursSetup();
    const ctx = {
      ...setup,
      guests: guests(0),
      bot: null,
      newGuestName: "Alex",
      showAddGuestModal: true,
    } as unknown as NeighboursSetupContext;
    for (const name of ["Alex", "Sam", "Kim", "Jo"]) {
      ctx.newGuestName = name;
      ctx.showAddGuestModal = true;
      setup.addGuest.call(ctx);
    }
    expect(ctx.guests).toHaveLength(3);
  });
});
