import { describe, it, expect, vi, beforeEach } from "vitest";
import { aceSetup } from "@lib/game/ace-setup.data";
import type { AceSetupContext } from "@lib/types";
import * as sessionsApi from "@client/api/sessions";
import { singleSlotRecords } from "../../support/single-slot-records";

vi.mock("@client/api/sessions");
vi.mock("@client/api/configuration-templates");

const PRESET = {
  configurationTemplateId: "tmpl-ace",
  gameTypeKey: "ACE",
  name: "Ace",
  description: null,
  configuration: { rounds: 6 },
  isSystemTemplate: true,
} as any;

describe("aceSetup", () => {
  let store: AceSetupContext["$store"];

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
    };
    vi.stubGlobal("location", { href: "" });
  });

  function createSetup(
    overrides: Partial<AceSetupContext> = {},
  ): AceSetupContext {
    return {
      ...aceSetup(),
      $store: store,
      presets: [PRESET],
      ...overrides,
    } as AceSetupContext;
  }

  function withGuest(setup: AceSetupContext) {
    setup.newGuestName = "Friend";
    setup.addGuest();
  }

  function mockCreated() {
    vi.mocked(sessionsApi.createSession).mockResolvedValue({
      sessionId: "sid",
      participants: [
        { ref: "p1", displayName: "Player", participantTypeKey: "PLAYER" },
        { ref: "p2", displayName: "Friend", participantTypeKey: "GUEST" },
      ],
    } as any);
  }

  it("blocks start until a guest is seated", async () => {
    const setup = createSetup();
    expect(setup.canStart()).toBe(false);
    await setup.start();
    expect(sessionsApi.createSession).not.toHaveBeenCalled();
    withGuest(setup);
    expect(setup.canStart()).toBe(true);
  });

  it("starts with the chosen rounds and a minted draw seed as overrides", async () => {
    mockCreated();
    const setup = createSetup({
      settings: { rounds: 10, equalTotals: "EXTRA_ROUND" },
    });
    withGuest(setup);

    await setup.start();

    const call = vi.mocked(sessionsApi.createSession).mock.calls[0][0] as any;
    expect(call.rulesetVersionKey).toBe("ACE_V2");
    expect(call.config.overrides.rounds).toBe(10);
    expect(Number.isInteger(call.config.overrides.draw_seed)).toBe(true);
    const started = vi.mocked(store.game.startSession).mock.calls[0][0] as any;
    expect(started.configSnapshot).toMatchObject({
      rounds: 10,
      equalTotals: "EXTRA_ROUND",
    });
    expect(started.configSnapshot.drawSeed).toBe(
      call.config.overrides.draw_seed,
    );
    expect(globalThis.location.href).toBe("/games/ace/play");
  });

  it("starts on eight rounds with a shared win", async () => {
    mockCreated();
    const setup = createSetup();
    withGuest(setup);
    await setup.start();
    const call = vi.mocked(sessionsApi.createSession).mock.calls[0][0] as any;
    expect(call.config.overrides).toMatchObject({
      rounds: 8,
      equal_totals: "SHARED",
    });
  });
});
