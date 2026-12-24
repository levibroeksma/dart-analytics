import { describe, it, expect, vi, beforeEach } from "vitest";
import { baseballSetup } from "@lib/game/baseball-setup.data";
import type { BaseballSetupContext } from "@lib/types";
import * as sessionsApi from "@client/api/sessions";
import * as presetsApi from "@client/api/configuration-templates";
import { singleSlotRecords } from "../../support/single-slot-records";

vi.mock("@client/api/sessions");
vi.mock("@client/api/configuration-templates");

const PRESET = {
  configurationTemplateId: "tmpl-baseball",
  gameTypeKey: "BASEBALL",
  name: "Baseball Darts — Nine Innings",
  description: null,
  configuration: {},
  isSystemTemplate: true,
} as any;

describe("baseballSetup", () => {
  let store: BaseballSetupContext["$store"];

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
  });

  function createSetup(
    overrides: Partial<BaseballSetupContext> = {},
  ): BaseballSetupContext {
    return {
      ...baseballSetup(),
      $store: store,
      ...overrides,
    } as BaseballSetupContext;
  }

  it("loads the BASEBALL presets", async () => {
    vi.mocked(presetsApi.fetchConfigurationPresets).mockResolvedValue([PRESET]);
    vi.mocked(sessionsApi.fetchActiveSessions).mockResolvedValue([]);
    const setup = createSetup();
    await setup.init();
    expect(presetsApi.fetchConfigurationPresets).toHaveBeenCalledWith(
      "BASEBALL",
    );
    expect(setup.presets).toEqual([PRESET]);
  });

  it("starts BASEBALL_V1 from the seeded preset and opens the play page", async () => {
    vi.mocked(sessionsApi.createSession).mockResolvedValue({
      sessionId: "new-session-id",
      participants: [
        {
          ref: "participant-1",
          displayName: "Player",
          participantTypeKey: "PLAYER",
        },
      ],
    } as any);
    const locationSpy = { href: "" };
    vi.stubGlobal("location", locationSpy);
    const setup = createSetup({ presets: [PRESET] });

    await setup.start();

    expect(sessionsApi.createSession).toHaveBeenCalledWith({
      gameTypeKey: "BASEBALL",
      rulesetVersionKey: "BASEBALL_V1",
      captureModeKey: "RECREATIONAL",
      inputModeKey: "DETAILED_DARTS",
      config: { source: "template", templateRef: "tmpl-baseball" },
    });
    expect(locationSpy.href).toBe("/games/baseball/play");
  });

  it("defaults to nine innings, with no minutes typed", () => {
    const setup = createSetup();
    expect(setup.durationType).toBe("UNTIMED");
    expect(setup.durationValue).toBeNull();
    expect(setup.isTimed()).toBe(false);
  });

  it.each([
    [12, 12],
    [1, 3],
    [45, 30],
    [null, 10],
  ])(
    "starts BASEBALL_V2 for a timed game of %s minutes as %s",
    async (typed, sent) => {
      vi.mocked(sessionsApi.createSession).mockResolvedValue({
        sessionId: "new-session-id",
        participants: [],
      } as any);
      vi.stubGlobal("location", { href: "" });
      const setup = createSetup({
        presets: [PRESET],
        durationType: "MINUTES",
        durationValue: typed,
      });

      await setup.start();

      expect(sessionsApi.createSession).toHaveBeenCalledWith(
        expect.objectContaining({
          rulesetVersionKey: "BASEBALL_V2",
          config: {
            source: "template",
            templateRef: "tmpl-baseball",
            overrides: { duration_type: "MINUTES", duration_value: sent },
          },
        }),
      );
      expect(store.game.startSession).toHaveBeenCalledWith(
        expect.objectContaining({
          configSnapshot: expect.objectContaining({
            durationType: "MINUTES",
            durationValue: sent,
          }),
        }),
      );
    },
  );

  it("plays nine innings once a guest is seated, whatever the duration", async () => {
    vi.mocked(sessionsApi.createSession).mockResolvedValue({
      sessionId: "new-session-id",
      participants: [],
    } as any);
    vi.stubGlobal("location", { href: "" });
    const setup = createSetup({ presets: [PRESET], durationType: "MINUTES" });
    setup.newGuestName = "Friend";
    setup.addGuest();

    await setup.start();

    const [input] = vi.mocked(sessionsApi.createSession).mock.calls[0];
    expect(input.rulesetVersionKey).toBe("BASEBALL_V1");
    expect(input.config).not.toHaveProperty("overrides");
  });

  it("adds a guest and still creates BASEBALL_V1", async () => {
    const setup = createSetup({ presets: [PRESET] });
    setup.newGuestName = "Friend";
    setup.addGuest();
    expect(setup.guests).toHaveLength(1);
    vi.mocked(sessionsApi.createSession).mockResolvedValue({
      sessionId: "new-session-id",
      participants: [
        {
          ref: "participant-1",
          displayName: "Player",
          participantTypeKey: "PLAYER",
        },
        {
          ref: "participant-2",
          displayName: "Friend",
          participantTypeKey: "GUEST",
        },
      ],
    } as any);
    vi.stubGlobal("location", { href: "" });
    await setup.start();
    expect(sessionsApi.createSession).toHaveBeenCalledWith(
      expect.objectContaining({ rulesetVersionKey: "BASEBALL_V1" }),
    );
  });
});
