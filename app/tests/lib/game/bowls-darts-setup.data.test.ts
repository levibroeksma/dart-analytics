import { describe, it, expect, vi, beforeEach } from "vitest";
import { bowlsDartsSetup } from "@lib/game/bowls-darts-setup.data";
import type { BowlsDartsSetupContext } from "@lib/types";
import * as sessionsApi from "@client/api/sessions";
import { singleSlotRecords } from "../../support/single-slot-records";

vi.mock("@client/api/sessions");
vi.mock("@client/api/configuration-templates");

const PRESET = {
  configurationTemplateId: "tmpl-bowlsDarts",
  gameTypeKey: "BOWLS_DARTS",
  name: "Bowls Darts",
  description: null,
  configuration: { target: 21 },
  isSystemTemplate: true,
} as never;

const guests = (count: number) =>
  Array.from({ length: count }, (_, index) => ({ displayName: `G${index}` }));

describe("bowlsDartsSetup", () => {
  let store: BowlsDartsSetupContext["$store"];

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

  function createSetup(guestCount: number): BowlsDartsSetupContext {
    return {
      ...bowlsDartsSetup(),
      $store: store,
      presets: [PRESET],
      guests: guests(guestCount),
    } as unknown as BowlsDartsSetupContext;
  }

  it("starts with exactly one guest seated", () => {
    expect(createSetup(0).canStart()).toBe(false);
    expect(createSetup(1).canStart()).toBe(true);
    expect(createSetup(2).canStart()).toBe(false);
  });

  it("starts a Bowls Darts session on its target and scoring, 21 and Closest by default", async () => {
    vi.mocked(sessionsApi.createSession).mockResolvedValue({
      sessionId: "sid",
      participants: [],
    } as never);
    const overridesAfterStart = async (chosen: object = {}) => {
      vi.mocked(sessionsApi.createSession).mockClear();
      const setup = createSetup(1);
      setup.settings = { ...setup.settings };
      Object.assign(setup.settings, chosen);
      await setup.start();
      const call = vi.mocked(sessionsApi.createSession).mock
        .calls[0][0] as unknown as {
        rulesetVersionKey: string;
        config: { overrides?: unknown };
      };
      expect(call.rulesetVersionKey).toBe("BOWLS_DARTS_V2");
      return call.config.overrides;
    };
    expect(await overridesAfterStart()).toEqual({
      target: 21,
      scoring: "CLOSEST",
    });
    expect(
      await overridesAfterStart({ target: "99", scoring: "EXACT" }),
    ).toEqual({ target: 99, scoring: "EXACT" });
  });

  it("seats one typed guest, no more", () => {
    const setup = bowlsDartsSetup();
    const ctx = {
      ...setup,
      guests: guests(0),
      bot: null,
      newGuestName: "Alex",
      showAddGuestModal: true,
    } as unknown as BowlsDartsSetupContext;
    setup.addGuest.call(ctx);
    expect(ctx.guests).toHaveLength(1);
    ctx.newGuestName = "Sam";
    setup.addGuest.call(ctx);
    expect(ctx.guests).toHaveLength(1);
  });
});
