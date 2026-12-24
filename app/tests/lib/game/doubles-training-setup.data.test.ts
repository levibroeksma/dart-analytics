import { describe, it, expect, vi, beforeEach } from "vitest";
import { doublesTrainingSetup } from "@lib/game/doubles-training-setup.data";
import type { DoublesTrainingSetupContext } from "@lib/types";
import * as sessionsApi from "@client/api/sessions";
import * as presetsApi from "@client/api/configuration-templates";
import { singleSlotRecords } from "../../support/single-slot-records";

vi.mock("@client/api/sessions");
vi.mock("@client/api/configuration-templates");

const STANDARD_PRESET = {
  configurationTemplateId: "tmpl-doubles-standard",
  gameTypeKey: "DOUBLES_TRAINING",
  name: "Doubles Training — Easy, Low to High",
  description: null,
  configuration: {
    mode: "EASY",
    order_mode: "LOW_TO_HIGH",
    target_order: [
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 25,
    ],
  },
  isSystemTemplate: true,
} as any;

describe("doublesTrainingSetup", () => {
  let store: DoublesTrainingSetupContext["$store"];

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
    overrides: Partial<DoublesTrainingSetupContext> = {},
  ): DoublesTrainingSetupContext {
    return {
      ...doublesTrainingSetup(),
      $store: store,
      ...overrides,
    } as DoublesTrainingSetupContext;
  }

  describe("init", () => {
    it("loads the single seeded preset", async () => {
      const setup = createSetup();
      vi.mocked(presetsApi.fetchConfigurationPresets).mockResolvedValue([
        STANDARD_PRESET,
      ]);
      vi.mocked(sessionsApi.fetchActiveSessions).mockResolvedValue([]);

      await setup.init();

      expect(presetsApi.fetchConfigurationPresets).toHaveBeenCalledWith(
        "DOUBLES_TRAINING",
      );
      expect(setup.presets).toEqual([STANDARD_PRESET]);
      expect(setup.loadingReconciliation).toBe(false);
    });

    it("sets a visible error and clears loading when preset/active fetch throws", async () => {
      const setup = createSetup();
      vi.mocked(presetsApi.fetchConfigurationPresets).mockRejectedValue(
        new Error("Network error"),
      );
      vi.mocked(sessionsApi.fetchActiveSessions).mockResolvedValue([]);

      await setup.init();

      expect(setup.loadingReconciliation).toBe(false);
      expect(setup.error).toMatch(/connection/i);
      expect(setup.showActiveSessionModal).toBe(false);
    });
  });

  describe("reconciliation", () => {
    it('shows the active-session modal on "match"', async () => {
      const setup = createSetup();
      vi.mocked(presetsApi.fetchConfigurationPresets).mockResolvedValue([
        STANDARD_PRESET,
      ]);
      vi.mocked(sessionsApi.fetchActiveSessions).mockResolvedValue([
        { sessionId: "match-id", gameTypeKey: "DOUBLES_TRAINING" } as any,
      ]);
      store.game.sessionId = "match-id";

      await setup.init();

      expect(setup.showActiveSessionModal).toBe(true);
      expect(setup.activeSession).toEqual({
        sessionId: "match-id",
        gameTypeKey: "DOUBLES_TRAINING",
      });
    });

    it("shows the modal for a session held elsewhere, never abandoning it", async () => {
      const setup = createSetup();
      vi.mocked(presetsApi.fetchConfigurationPresets).mockResolvedValue([
        STANDARD_PRESET,
      ]);
      vi.mocked(sessionsApi.fetchActiveSessions).mockResolvedValue([
        { sessionId: "server-id", gameTypeKey: "DOUBLES_TRAINING" } as any,
      ]);
      store.game.sessionId = "different-local-id";

      await setup.init();

      expect(sessionsApi.completeSession).not.toHaveBeenCalled();
      expect(setup.showActiveSessionModal).toBe(true);
      expect(setup.activeSessionLocal).toBe(false);
      expect(store.game.reset).not.toHaveBeenCalled();
    });
  });

  describe("continueSession / abandonSession", () => {
    it("continueSession navigates to the play page", () => {
      const setup = createSetup({
        activeSession: {
          sessionId: "match-id",
          gameTypeKey: "DOUBLES_TRAINING",
        } as any,
      });
      const locationSpy = { href: "/games/doubles-training/setup" };
      vi.stubGlobal("location", locationSpy);

      setup.continueSession();

      expect(locationSpy.href).toBe("/games/doubles-training/play");
    });

    it("abandons session when user clicks Abandon", async () => {
      const setup = createSetup({
        activeSessionLocal: true,
        activeSession: {
          sessionId: "match-id",
          gameTypeKey: "DOUBLES_TRAINING",
        } as any,
      });
      vi.mocked(sessionsApi.completeSession).mockResolvedValue({
        sessionId: "match-id",
        statusKey: "ABANDONED",
        completedAt: "2026-08-13T10:00:00Z",
      });

      await setup.abandonSession();

      expect(sessionsApi.completeSession).toHaveBeenCalledWith(
        "match-id",
        "ABANDONED",
      );
      expect(store.game.reset).toHaveBeenCalled();
      expect(setup.showActiveSessionModal).toBe(false);
      expect(setup.loading).toBe(false);
    });
  });

  describe("start", () => {
    it("creates a session with the default order mode override and redirects", async () => {
      const setup = createSetup({ presets: [STANDARD_PRESET] });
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

      await setup.start();

      const ascending = [
        1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20,
        25,
      ];
      expect(sessionsApi.createSession).toHaveBeenCalledWith({
        gameTypeKey: "DOUBLES_TRAINING",
        rulesetVersionKey: "DOUBLES_TRAINING_V1",
        captureModeKey: "RECREATIONAL",
        inputModeKey: "DETAILED_DARTS",
        config: {
          source: "template",
          templateRef: "tmpl-doubles-standard",
          overrides: { order_mode: "LOW_TO_HIGH", target_order: ascending },
        },
      });
      expect(store.game.startSession).toHaveBeenCalledWith(
        expect.objectContaining({
          templateRef: "tmpl-doubles-standard",
          configSnapshot: expect.objectContaining({
            mode: "EASY",
            orderMode: "LOW_TO_HIGH",
            targetOrder: ascending,
          }),
        }),
      );
      expect(locationSpy.href).toBe("/games/doubles-training/play");
    });

    it("sends the selected order mode and its resolved target order", async () => {
      const setup = createSetup({
        presets: [STANDARD_PRESET],
        orderMode: "HIGH_TO_LOW",
      });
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
      vi.stubGlobal("location", { href: "" });

      await setup.start();

      const descending = [
        25, 20, 19, 18, 17, 16, 15, 14, 13, 12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2,
        1,
      ];
      expect(sessionsApi.createSession).toHaveBeenCalledWith(
        expect.objectContaining({
          config: expect.objectContaining({
            overrides: { order_mode: "HIGH_TO_LOW", target_order: descending },
          }),
        }),
      );
    });

    it("defaults to Easy", () => {
      expect(createSetup().mode).toBe("EASY");
    });

    it.each(["HARD", "CHALLENGE"] as const)(
      "starts a %s session on DOUBLES_TRAINING_V2 and sends its mode",
      async (mode) => {
        const setup = createSetup({ presets: [STANDARD_PRESET], mode });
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
        vi.stubGlobal("location", { href: "" });

        await setup.start();

        expect(sessionsApi.createSession).toHaveBeenCalledWith(
          expect.objectContaining({
            rulesetVersionKey: "DOUBLES_TRAINING_V2",
            config: expect.objectContaining({
              overrides: expect.objectContaining({
                mode,
                order_mode: "LOW_TO_HIGH",
              }),
            }),
          }),
        );
      },
    );

    it("falls back to Doubles Training's declared pair when settings holds a pair it does not declare", async () => {
      store.settings = {
        captureModeKey: "RECREATIONAL",
        inputModeKey: "QUICK_SCORE",
      };
      const setup = createSetup({ presets: [STANDARD_PRESET] });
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
      vi.stubGlobal("location", { href: "" });

      await setup.start();

      expect(sessionsApi.createSession).toHaveBeenCalledWith(
        expect.objectContaining({
          captureModeKey: "RECREATIONAL",
          inputModeKey: "DETAILED_DARTS",
        }),
      );
    });

    it("errors when no preset is available", async () => {
      const setup = createSetup({ presets: [] });
      await setup.start();
      expect(sessionsApi.createSession).not.toHaveBeenCalled();
      expect(setup.error).toBe("Could not find a preset for Doubles Training.");
    });

    it("rejects a preset whose configuration fails schema validation, before creating a session", async () => {
      const setup = createSetup({
        presets: [
          {
            ...STANDARD_PRESET,
            configuration: { mode: "HARD", order_mode: "LOW_TO_HIGH" },
          },
        ],
      });

      await setup.start();

      expect(sessionsApi.createSession).not.toHaveBeenCalled();
      expect(store.game.startSession).not.toHaveBeenCalled();
      expect(setup.error).toMatch(/Could not start the session/);
      expect(setup.loading).toBe(false);
    });

    it("re-reconciles into the active-session modal when create reports SESSION_ALREADY_ACTIVE", async () => {
      const setup = createSetup({ presets: [STANDARD_PRESET] });
      vi.mocked(sessionsApi.createSession).mockRejectedValue(
        Object.assign(new Error("already active"), {
          code: "SESSION_ALREADY_ACTIVE",
        }),
      );
      vi.mocked(sessionsApi.fetchActiveSessions).mockResolvedValue([
        { sessionId: "active-1", gameTypeKey: "DOUBLES_TRAINING" } as any,
      ]);
      store.game.sessionId = "active-1";

      await setup.start();

      expect(setup.showActiveSessionModal).toBe(true);
      expect(setup.activeSession).toMatchObject({ sessionId: "active-1" });
      expect(setup.loading).toBe(false);
    });
  });
});

describe("doublesTrainingSetup — Duration", () => {
  /** Starts a session from the form and returns what it asked the API for. */
  async function requestFrom(overrides: Partial<DoublesTrainingSetupContext>) {
    const setup = {
      ...doublesTrainingSetup(),
      $store: {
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
      },
      presets: [STANDARD_PRESET],
      ...overrides,
    } as DoublesTrainingSetupContext;
    vi.mocked(sessionsApi.createSession).mockReset();
    vi.mocked(sessionsApi.createSession).mockRejectedValue(new Error("stop"));
    await setup.start();
    const call = vi.mocked(sessionsApi.createSession).mock
      .calls[0][0] as unknown as {
      rulesetVersionKey: string;
      config: { overrides: Record<string, unknown> };
    };
    return { setup, key: call.rulesetVersionKey, ...call.config };
  }

  it.each(["EASY", "HARD"] as const)(
    "starts a timed %s session on DOUBLES_TRAINING_V3",
    async (mode) => {
      const { key, overrides } = await requestFrom({
        mode,
        durationType: "MINUTES",
        durationValue: 15,
      });
      expect(key).toBe("DOUBLES_TRAINING_V3");
      expect(overrides).toMatchObject({
        order_mode: "LOW_TO_HIGH",
        duration_type: "MINUTES",
        duration_value: 15,
      });
    },
  );

  it.each([
    [null, 10],
    [99, 30],
    [1, 3],
  ])("reads %s minutes as %i and writes it back", async (typed, sent) => {
    const { setup, overrides } = await requestFrom({
      durationType: "MINUTES",
      durationValue: typed,
    });
    expect(overrides.duration_value).toBe(sent);
    expect(setup.durationValue).toBe(sent);
  });

  it.each([
    ["Challenge", { mode: "CHALLENGE" as const }],
    ["a guest", { guests: [{ displayName: "Guest" }] }],
    ["a DartBot", { bot: { level: 5 } }],
  ])("hides the setting and starts untimed with %s", async (_, form) => {
    const { setup, key, overrides } = await requestFrom({
      ...form,
      durationType: "MINUTES",
      durationValue: 10,
    });
    expect(setup.showsDuration()).toBe(false);
    expect(key).not.toBe("DOUBLES_TRAINING_V3");
    expect(overrides).not.toHaveProperty("duration_type");
  });
});
