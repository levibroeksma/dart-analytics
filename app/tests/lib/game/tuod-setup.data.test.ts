import { describe, it, expect, vi, beforeEach } from "vitest";
import { tuodSetup } from "@lib/game/tuod-setup.data";
import type { TuodSetupContext } from "@lib/types";
import * as sessionsApi from "@client/api/sessions";
import * as presetsApi from "@client/api/configuration-templates";
import { singleSlotRecords } from "../../support/single-slot-records";

vi.mock("@client/api/sessions");
vi.mock("@client/api/configuration-templates");

const ROUND_PRESET = {
  configurationTemplateId: "tmpl-rounds",
  name: "TUOD — 10 Rounds",
  configuration: {
    starting_target: 41,
    finish_bonus: 10,
    miss_penalty: 1,
    duration_type: "ROUNDS",
    duration_value: 10,
    max_darts_per_turn: 3,
  },
} as any;

const MINUTES_PRESET = {
  configurationTemplateId: "tmpl-minutes",
  name: "TUOD — 10 Minutes",
  configuration: {
    starting_target: 41,
    finish_bonus: 10,
    miss_penalty: 1,
    duration_type: "MINUTES",
    duration_value: 10,
    max_darts_per_turn: 3,
  },
} as any;

describe("tuodSetup", () => {
  let store: TuodSetupContext["$store"];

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
        inputModeKey: "QUICK_SCORE",
      },
    };
  });

  function createSetup(
    overrides: Partial<TuodSetupContext> = {},
  ): TuodSetupContext {
    return {
      ...tuodSetup(),
      $store: store,
      $watch: () => {},
      ...overrides,
    } as TuodSetupContext;
  }

  describe("init", () => {
    it("starts on ROUNDS at TUOD's own fallbacks before init", () => {
      const setup = createSetup();
      expect(setup.durationType).toBe("ROUNDS");
      expect(setup.durationValue).toBe(10);
      setup.selectMode("MINUTES");
      expect(setup.durationValue).toBe(10);
    });

    it("loads both presets and defaults to ROUNDS", async () => {
      const setup = createSetup();
      vi.mocked(presetsApi.fetchConfigurationPresets).mockResolvedValue([
        ROUND_PRESET,
        MINUTES_PRESET,
      ]);
      vi.mocked(sessionsApi.fetchActiveSessions).mockResolvedValue([]);

      await setup.init();

      expect(setup.presets).toEqual([ROUND_PRESET, MINUTES_PRESET]);
      expect(setup.durationType).toBe("ROUNDS");
      expect(setup.durationValue).toBe(10);
      expect(presetsApi.fetchConfigurationPresets).toHaveBeenCalledWith("TUOD");
    });

    it("sets a visible error and clears loading when the fetch throws", async () => {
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

  describe("reconciliation on init", () => {
    it('shows modal on "match"', async () => {
      const setup = createSetup();
      vi.mocked(presetsApi.fetchConfigurationPresets).mockResolvedValue([]);
      vi.mocked(sessionsApi.fetchActiveSessions).mockResolvedValue([
        { sessionId: "match-id", gameTypeKey: "TUOD" } as any,
      ]);
      store.game.sessionId = "match-id";

      await setup.init();

      expect(setup.showActiveSessionModal).toBe(true);
      expect(setup.activeSession).toEqual({
        sessionId: "match-id",
        gameTypeKey: "TUOD",
      });
    });

    it("shows the modal for a session held elsewhere, never abandoning it", async () => {
      const setup = createSetup();
      vi.mocked(presetsApi.fetchConfigurationPresets).mockResolvedValue([]);
      vi.mocked(sessionsApi.fetchActiveSessions).mockResolvedValue([
        { sessionId: "server-id", gameTypeKey: "TUOD" } as any,
      ]);
      store.game.sessionId = "different-local-id";

      await setup.init();

      expect(sessionsApi.completeSession).not.toHaveBeenCalled();
      expect(setup.showActiveSessionModal).toBe(true);
      expect(setup.activeSessionLocal).toBe(false);
      expect(store.game.reset).not.toHaveBeenCalled();
    });
  });

  it("gives each controller its own guest and bot state", () => {
    const a = createSetup();
    const b = createSetup();

    a.guests.push({ displayName: "Sam" });
    a.bot = { level: 3 };

    expect(b.guests).toEqual([]);
    expect(b.bot).toBeNull();
  });

  describe("continueSession / abandonSession", () => {
    it("continues to the play route", () => {
      const setup = createSetup({
        activeSession: { sessionId: "match-id", gameTypeKey: "TUOD" } as any,
      });
      const locationSpy = { href: "/games/tuod/setup" };
      vi.stubGlobal("location", locationSpy);

      setup.continueSession();

      expect(locationSpy.href).toBe("/games/tuod/play");
    });

    it("abandons the active session", async () => {
      const setup = createSetup({
        activeSessionLocal: true,
        activeSession: { sessionId: "match-id", gameTypeKey: "TUOD" } as any,
      });
      vi.mocked(sessionsApi.completeSession).mockResolvedValue({
        sessionId: "match-id",
        statusKey: "ABANDONED",
        completedAt: "2026-08-20T10:00:00Z",
      });

      await setup.abandonSession();

      expect(sessionsApi.completeSession).toHaveBeenCalledWith(
        "match-id",
        "ABANDONED",
      );
      expect(store.game.reset).toHaveBeenCalled();
      expect(setup.showActiveSessionModal).toBe(false);
    });
  });

  describe("presetForMode", () => {
    it("finds the preset matching the requested duration type", () => {
      const setup = createSetup({ presets: [ROUND_PRESET, MINUTES_PRESET] });
      expect(setup.presetForMode("ROUNDS")).toBe(ROUND_PRESET);
      expect(setup.presetForMode("MINUTES")).toBe(MINUTES_PRESET);
    });
  });

  describe("selectMode", () => {
    it("switches mode, resets durationValue to that mode's preset default", () => {
      const setup = createSetup({
        presets: [ROUND_PRESET, MINUTES_PRESET],
        durationType: "ROUNDS",
        durationValue: 25,
      });

      setup.selectMode("MINUTES");

      expect(setup.durationType).toBe("MINUTES");
      expect(setup.durationValue).toBe(10);
    });

    it("falls back to the literal default when no preset matches the mode", () => {
      const setup = createSetup({
        presets: [ROUND_PRESET],
        durationType: "ROUNDS",
      });

      setup.selectMode("MINUTES");

      expect(setup.durationValue).toBe(10);
    });
  });

  describe("start", () => {
    it("creates a session from the selected preset's template, with the (unclamped) typed value as override", async () => {
      const setup = createSetup({
        presets: [ROUND_PRESET, MINUTES_PRESET],
        durationType: "MINUTES",
        durationValue: 10,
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
      const locationSpy = { href: "" };
      vi.stubGlobal("location", locationSpy);

      await setup.start();

      expect(sessionsApi.createSession).toHaveBeenCalledWith({
        gameTypeKey: "TUOD",
        rulesetVersionKey: "TUOD_V1",
        captureModeKey: "RECREATIONAL",
        inputModeKey: "QUICK_SCORE",
        config: {
          source: "template",
          templateRef: "tmpl-minutes",
          overrides: { duration_value: 10 },
        },
      });
      expect(store.game.startSession).toHaveBeenCalledWith(
        expect.objectContaining({
          templateRef: "tmpl-minutes",
          configSnapshot: expect.objectContaining({
            startingTarget: 41,
            finishBonus: 10,
            missPenalty: 1,
            durationType: "MINUTES",
            durationValue: 10,
            maxDartsPerTurn: 3,
          }),
        }),
      );
      expect(locationSpy.href).toBe("/games/tuod/play");
    });

    it("errors when no preset matches the selected mode", async () => {
      const setup = createSetup({
        presets: [ROUND_PRESET],
        durationType: "MINUTES",
      });

      await setup.start();

      expect(sessionsApi.createSession).not.toHaveBeenCalled();
      expect(setup.error).toBe("Could not find a preset for this mode.");
      expect(setup.loading).toBe(false);
    });

    it("ignores a second start call while the first is in flight", async () => {
      const setup = createSetup({
        presets: [ROUND_PRESET, MINUTES_PRESET],
        durationType: "ROUNDS",
        loading: true,
      });

      await setup.start();

      expect(sessionsApi.createSession).not.toHaveBeenCalled();
      expect(store.game.startSession).not.toHaveBeenCalled();
    });

    it("re-reconciles into the active-session modal when create reports SESSION_ALREADY_ACTIVE", async () => {
      const setup = createSetup({
        presets: [ROUND_PRESET, MINUTES_PRESET],
        durationType: "ROUNDS",
      });
      vi.mocked(sessionsApi.createSession).mockRejectedValue(
        Object.assign(new Error("already active"), {
          code: "SESSION_ALREADY_ACTIVE",
        }),
      );
      vi.mocked(sessionsApi.fetchActiveSessions).mockResolvedValue([
        { sessionId: "active-1", gameTypeKey: "TUOD" } as any,
      ]);
      store.game.sessionId = "active-1";

      await setup.start();

      expect(setup.showActiveSessionModal).toBe(true);
      expect(setup.activeSession).toMatchObject({ sessionId: "active-1" });
      expect(setup.loading).toBe(false);
    });

    it("sets the start error, clears loading and stays on setup when create fails for any other reason", async () => {
      const setup = createSetup({
        presets: [ROUND_PRESET, MINUTES_PRESET],
        durationType: "ROUNDS",
      });
      setup.error = "stale";
      vi.mocked(sessionsApi.createSession).mockRejectedValue(new Error("boom"));
      vi.stubGlobal("location", { href: "" });

      await setup.start();

      expect(sessionsApi.createSession).toHaveBeenCalledTimes(1);
      expect(sessionsApi.fetchActiveSessions).not.toHaveBeenCalled();
      expect(store.game.startSession).not.toHaveBeenCalled();
      expect(setup.error).toBe("Could not start the session. Try again.");
      expect(setup.loading).toBe(false);
      expect(location.href).toBe("");
    });

    it("sends the player's chosen supported pair from settings", async () => {
      store.settings = {
        captureModeKey: "ANALYTICS",
        inputModeKey: "VISUAL_BOARD",
      };
      const setup = createSetup({
        presets: [ROUND_PRESET, MINUTES_PRESET],
        durationType: "ROUNDS",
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

      expect(sessionsApi.createSession).toHaveBeenCalledWith(
        expect.objectContaining({
          captureModeKey: "ANALYTICS",
          inputModeKey: "VISUAL_BOARD",
        }),
      );
    });

    it("overrides duration_value with the clamped rounds count once a guest is added", async () => {
      const setup = createSetup({
        presets: [ROUND_PRESET, MINUTES_PRESET],
        durationType: "ROUNDS",
        durationValue: 25,
      });
      setup.newGuestName = "Guest 1";
      setup.addGuest();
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
            displayName: "Guest 1",
            participantTypeKey: "GUEST",
          },
        ],
      } as any);
      vi.stubGlobal("location", { href: "" });

      await setup.start();

      expect(sessionsApi.createSession).toHaveBeenCalledWith(
        expect.objectContaining({
          config: {
            source: "template",
            templateRef: "tmpl-rounds",
            overrides: { duration_value: 25 },
          },
        }),
      );
      expect(store.game.startSession).toHaveBeenCalledWith(
        expect.objectContaining({
          configSnapshot: expect.objectContaining({ durationValue: 25 }),
        }),
      );
    });

    it("clamps an out-of-range typed rounds count for a guested session", async () => {
      const setup = createSetup({
        presets: [ROUND_PRESET, MINUTES_PRESET],
        durationType: "ROUNDS",
        durationValue: 500,
      });
      setup.newGuestName = "Guest 1";
      setup.addGuest();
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
            displayName: "Guest 1",
            participantTypeKey: "GUEST",
          },
        ],
      } as any);
      vi.stubGlobal("location", { href: "" });

      await setup.start();

      expect(setup.durationValue).toBe(100);
    });

    it("clamps and overrides duration_value for a solo session too", async () => {
      const setup = createSetup({
        presets: [ROUND_PRESET, MINUTES_PRESET],
        durationType: "ROUNDS",
        durationValue: 25,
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

      expect(sessionsApi.createSession).toHaveBeenCalledWith(
        expect.objectContaining({
          config: {
            source: "template",
            templateRef: "tmpl-rounds",
            overrides: { duration_value: 25 },
          },
        }),
      );
    });

    it("clamps an out-of-range typed value for a solo MINUTES session", async () => {
      const setup = createSetup({
        presets: [ROUND_PRESET, MINUTES_PRESET],
        durationType: "MINUTES",
        durationValue: 45,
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

      expect(setup.durationValue).toBe(30);
    });

    it("threads a PLAYER seat A and the guest as seat B once a guest is added", async () => {
      const setup = createSetup({
        presets: [ROUND_PRESET, MINUTES_PRESET],
        durationType: "ROUNDS",
      });
      setup.newGuestName = "Guest 1";
      setup.addGuest();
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
            displayName: "Guest 1",
            participantTypeKey: "GUEST",
          },
        ],
      } as any);
      vi.stubGlobal("location", { href: "" });

      await setup.start();

      expect(sessionsApi.createSession).toHaveBeenCalledWith(
        expect.objectContaining({
          participants: [
            { participantTypeKey: "PLAYER", sideKey: "A" },
            {
              participantTypeKey: "GUEST",
              displayName: "Guest 1",
              sideKey: "B",
            },
          ],
        }),
      );
    });

    it("seats the guest first as side A when the guest won the starter step", async () => {
      const setup = createSetup({
        presets: [ROUND_PRESET, MINUTES_PRESET],
        durationType: "ROUNDS",
      });
      setup.newGuestName = "Guest 1";
      setup.addGuest();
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
            displayName: "Guest 1",
            participantTypeKey: "GUEST",
          },
        ],
      } as any);
      vi.stubGlobal("location", { href: "" });

      setup.starterIndex = 1;
      await setup.start();

      expect(sessionsApi.createSession).toHaveBeenCalledWith(
        expect.objectContaining({
          participants: [
            {
              participantTypeKey: "GUEST",
              displayName: "Guest 1",
              sideKey: "A",
            },
            { participantTypeKey: "PLAYER", sideKey: "B" },
          ],
        }),
      );
    });
  });
});

describe("tuodSetup — opponent-slot shape", () => {
  it('carries `bot` and `showOpponentChooser` so GuestSection.astro\'s Alpine expressions (`!bot`, `x-if="bot"`, `x-if="showOpponentChooser"`) never reference an undefined identifier', () => {
    const setup = tuodSetup();

    expect(setup).toHaveProperty("bot", null);
    expect(setup).toHaveProperty("showOpponentChooser", false);
  });
});

describe("tuodSetup — guests", () => {
  function makeSetup() {
    return {
      ...tuodSetup(),
      $store: {
        game: { sessionId: null, reset: vi.fn(), startSession: vi.fn() },
        settings: {
          captureModeKey: "RECREATIONAL",
          inputModeKey: "QUICK_SCORE",
        },
      },
    } as unknown as TuodSetupContext;
  }

  it("caps 1v1 at a single guest", () => {
    const setup = makeSetup();
    setup.newGuestName = "Guest 1";
    setup.addGuest();
    setup.newGuestName = "Guest 2";
    setup.addGuest();

    expect(setup.guests).toHaveLength(1);
    expect(setup.guests[0].displayName).toBe("Guest 1");
  });

  it("ignores a blank guest name", () => {
    const setup = makeSetup();
    setup.newGuestName = "   ";
    setup.addGuest();

    expect(setup.guests).toHaveLength(0);
  });

  it("trims the typed name, clears the field and closes the modal", () => {
    const setup = makeSetup();
    setup.showAddGuestModal = true;
    setup.newGuestName = "  Guest 1  ";
    setup.addGuest();

    expect(setup.guests[0].displayName).toBe("Guest 1");
    expect(setup.newGuestName).toBe("");
    expect(setup.showAddGuestModal).toBe(false);
  });

  it("leaves the modal open and the typed name intact when it refuses", () => {
    const setup = makeSetup();
    setup.newGuestName = "Guest 1";
    setup.addGuest();
    setup.showAddGuestModal = true;
    setup.newGuestName = "Guest 2";
    setup.addGuest();

    expect(setup.newGuestName).toBe("Guest 2");
    expect(setup.showAddGuestModal).toBe(true);
  });

  it("removeGuest drops the guest by index", () => {
    const setup = makeSetup();
    setup.newGuestName = "Guest 1";
    setup.addGuest();

    setup.removeGuest(0);

    expect(setup.guests).toHaveLength(0);
  });
});

describe("tuodSetup — 1v1 forces ROUNDS", () => {
  it("forceRoundsIfGuested resets MINUTES back to ROUNDS once a guest is added", () => {
    const ctx = tuodSetup() as unknown as {
      durationType: string;
      guests: { displayName: string }[];
      newGuestName: string;
      addGuest: () => void;
    };
    ctx.durationType = "MINUTES";
    ctx.newGuestName = "Guest 1";
    ctx.addGuest();
    expect(ctx.durationType).toBe("ROUNDS");
  });
});

describe("tuodSetup — bot wiring", () => {
  it("initializes the level picker to DEFAULT_BOT_LEVEL and no picker shown", () => {
    const setup = tuodSetup() as unknown as {
      pendingBotLevel: number;
      showBotLevelPicker: boolean;
    };
    expect(setup.pendingBotLevel).toBe(8);
    expect(setup.showBotLevelPicker).toBe(false);
  });

  it("addBot seats a level-8 DartBot and locks duration to ROUNDS, like a guest does", () => {
    const ctx = tuodSetup() as unknown as {
      durationType: string;
      bot: { level: number } | null;
      addBot: () => void;
    };
    ctx.durationType = "MINUTES";

    ctx.addBot();

    expect(ctx.bot).toEqual({ level: 8 });
    expect(ctx.durationType).toBe("ROUNDS");
  });

  it("addBot refuses when a guest is already seated, and vice versa", () => {
    const ctx = tuodSetup() as unknown as {
      guests: { displayName: string }[];
      newGuestName: string;
      bot: { level: number } | null;
      addGuest: () => void;
      addBot: () => void;
      removeGuest: (index: number) => void;
    };

    ctx.newGuestName = "Guest 1";
    ctx.addGuest();
    ctx.addBot();
    expect(ctx.bot).toBeNull();

    ctx.removeGuest(0);
    ctx.addBot();
    ctx.newGuestName = "Guest 2";
    ctx.addGuest();
    expect(ctx.guests).toEqual([]);
  });

  it("removeBot clears the seated bot", () => {
    const ctx = tuodSetup() as unknown as {
      bot: { level: number } | null;
      addBot: () => void;
      removeBot: () => void;
    };
    ctx.addBot();

    ctx.removeBot();

    expect(ctx.bot).toBeNull();
  });

  it("a seated bot starts a TUOD_V1 session with a 2-seat DARTBOT participants array", async () => {
    const setup = {
      ...tuodSetup(),
      $store: {
        game: { sessionId: null, reset: vi.fn(), startSession: vi.fn() },
        settings: {
          captureModeKey: "RECREATIONAL",
          inputModeKey: "QUICK_SCORE",
        },
      },
      $watch: () => {},
      presets: [ROUND_PRESET, MINUTES_PRESET],
      durationType: "ROUNDS",
    } as unknown as TuodSetupContext;
    (setup as unknown as { bot: { level: number } | null }).bot = {
      level: 8,
    };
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
          displayName: "DartBot",
          participantTypeKey: "DARTBOT",
          dartbot: { level: 8, seed: 1, levelSource: "MANUAL" },
        },
      ],
    } as any);
    vi.stubGlobal("location", { href: "" });

    await setup.start();

    expect(sessionsApi.createSession).toHaveBeenCalledWith(
      expect.objectContaining({
        rulesetVersionKey: "TUOD_V1",
        participants: [
          { participantTypeKey: "PLAYER", sideKey: "A" },
          { participantTypeKey: "DARTBOT", level: 8, sideKey: "B" },
        ],
      }),
    );
  });
});
