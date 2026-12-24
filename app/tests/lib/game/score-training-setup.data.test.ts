import { describe, it, expect, vi, beforeEach } from "vitest";
import { scoreTrainingSetup } from "@lib/game/score-training-setup.data";
import type { ScoreTrainingSetupContext } from "@lib/types";
import * as sessionsApi from "@client/api/sessions";
import * as presetsApi from "@client/api/configuration-templates";
import { singleSlotRecords } from "../../support/single-slot-records";

vi.mock("@client/api/sessions");
vi.mock("@client/api/configuration-templates");

const ROUND_PRESET = {
  configurationTemplateId: "tmpl-rounds",
  name: "Score Training — 10 Rounds",
  configuration: {
    duration_type: "ROUNDS",
    duration_value: 10,
    max_darts_per_turn: 3,
  },
} as any;

const MINUTES_PRESET = {
  configurationTemplateId: "tmpl-minutes",
  name: "Score Training — 5 Minutes",
  configuration: {
    duration_type: "MINUTES",
    duration_value: 5,
    max_darts_per_turn: 3,
  },
} as any;

describe("scoreTrainingSetup", () => {
  let store: ScoreTrainingSetupContext["$store"];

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

  let watchers: Array<{
    key: string;
    callback: (value: never) => void;
  }>;

  function createSetup(
    overrides: Partial<ScoreTrainingSetupContext> = {},
  ): ScoreTrainingSetupContext {
    watchers = [];
    return {
      ...scoreTrainingSetup(),
      $store: store,
      $watch: (key: string, callback: (value: never) => void) => {
        watchers.push({ key, callback });
      },
      ...overrides,
    } as ScoreTrainingSetupContext;
  }

  describe("reconciliation on init", () => {
    it('shows modal on "match"', async () => {
      const setup = createSetup();

      vi.mocked(presetsApi.fetchConfigurationPresets).mockResolvedValue([]);
      vi.mocked(sessionsApi.fetchActiveSessions).mockResolvedValue([
        { sessionId: "match-id", gameTypeKey: "SCORE_TRAINING" } as any,
      ]);
      store.game.sessionId = "match-id";

      await setup.init();

      expect(setup.showActiveSessionModal).toBe(true);
      expect(setup.activeSession).toEqual({
        sessionId: "match-id",
        gameTypeKey: "SCORE_TRAINING",
      });
    });

    it("shows the modal for a session held elsewhere, never abandoning it", async () => {
      const setup = createSetup();

      vi.mocked(presetsApi.fetchConfigurationPresets).mockResolvedValue([]);
      vi.mocked(sessionsApi.fetchActiveSessions).mockResolvedValue([
        { sessionId: "server-id", gameTypeKey: "SCORE_TRAINING" } as any,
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
    it("continues matched session", async () => {
      const setup = createSetup({
        activeSession: {
          sessionId: "match-id",
          gameTypeKey: "SCORE_TRAINING",
        } as any,
      });

      const locationSpy = { href: "/games/score-training/setup" };
      vi.stubGlobal("location", locationSpy);

      setup.continueSession();

      expect(locationSpy.href).toBe("/games/score-training/play");
    });

    it("abandons session when user clicks Abandon", async () => {
      const setup = createSetup({
        activeSessionLocal: true,
        activeSession: {
          sessionId: "match-id",
          gameTypeKey: "SCORE_TRAINING",
        } as any,
      });

      vi.mocked(sessionsApi.completeSession).mockResolvedValue({
        sessionId: "match-id",
        statusKey: "ABANDONED",
        completedAt: "2026-07-17T10:00:00Z",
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

    it("sets loading while abandonSession PATCH is in flight and clears it afterward", async () => {
      const setup = createSetup({
        activeSession: {
          sessionId: "match-id",
          gameTypeKey: "SCORE_TRAINING",
        } as any,
      });

      let resolveComplete!: (
        value: Awaited<ReturnType<typeof sessionsApi.completeSession>>,
      ) => void;
      vi.mocked(sessionsApi.completeSession).mockImplementation(
        () =>
          new Promise((resolve) => {
            resolveComplete = resolve;
          }),
      );

      const pending = setup.abandonSession();
      expect(setup.loading).toBe(true);

      resolveComplete({
        sessionId: "match-id",
        statusKey: "ABANDONED",
        completedAt: "2026-07-17T10:00:00Z",
      });
      await pending;

      expect(setup.loading).toBe(false);
    });

    it("ignores a second abandonSession call while the first is in flight", async () => {
      const setup = createSetup({
        activeSession: {
          sessionId: "match-id",
          gameTypeKey: "SCORE_TRAINING",
        } as any,
      });

      let resolveComplete!: (
        value: Awaited<ReturnType<typeof sessionsApi.completeSession>>,
      ) => void;
      vi.mocked(sessionsApi.completeSession).mockImplementation(
        () =>
          new Promise((resolve) => {
            resolveComplete = resolve;
          }),
      );

      const first = setup.abandonSession();
      const second = setup.abandonSession();
      expect(sessionsApi.completeSession).toHaveBeenCalledTimes(1);

      resolveComplete({
        sessionId: "match-id",
        statusKey: "ABANDONED",
        completedAt: "2026-07-17T10:00:00Z",
      });
      await Promise.all([first, second]);

      expect(sessionsApi.completeSession).toHaveBeenCalledTimes(1);
    });
  });

  describe("init fetch failure", () => {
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

  describe("init duration defaults", () => {
    it("starts on ROUNDS at Score Training's own fallbacks before init", () => {
      const setup = createSetup();
      expect(setup.durationType).toBe("ROUNDS");
      expect(setup.durationValue).toBe(10);
      setup.selectMode("MINUTES");
      expect(setup.durationValue).toBe(5);
    });

    it("defaults to ROUNDS and the rounds preset duration_value", async () => {
      const setup = createSetup();
      vi.mocked(presetsApi.fetchConfigurationPresets).mockResolvedValue([
        ROUND_PRESET,
        MINUTES_PRESET,
      ]);
      vi.mocked(sessionsApi.fetchActiveSessions).mockResolvedValue([]);
      await setup.init();
      expect(setup.durationType).toBe("ROUNDS");
      expect(setup.durationValue).toBe(10);
    });
  });

  describe("selectMode", () => {
    it("resets durationValue to the mode preset default", () => {
      const setup = createSetup({
        presets: [ROUND_PRESET, MINUTES_PRESET],
        durationType: "ROUNDS",
        durationValue: 20,
      });
      setup.selectMode("MINUTES");
      expect(setup.durationType).toBe("MINUTES");
      expect(setup.durationValue).toBe(5);
    });

    it("init registers a durationType watcher that runs selectMode", async () => {
      const setup = createSetup();

      vi.mocked(presetsApi.fetchConfigurationPresets).mockResolvedValue([
        ROUND_PRESET,
        MINUTES_PRESET,
      ]);
      vi.mocked(sessionsApi.fetchActiveSessions).mockResolvedValue([]);

      await setup.init();

      const watcher = watchers.find((w) => w.key === "durationType");
      expect(watcher).toBeDefined();

      setup.durationType = "MINUTES";
      watcher!.callback("MINUTES" as never);

      expect(setup.durationValue).toBe(5);
    });
  });

  describe("session creation", () => {
    it("creates with template + duration_value override after clamp", async () => {
      const setup = createSetup({
        presets: [ROUND_PRESET, MINUTES_PRESET],
        durationType: "ROUNDS",
        durationValue: 20,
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
        gameTypeKey: "SCORE_TRAINING",
        rulesetVersionKey: "SCORE_TRAINING_V2",
        captureModeKey: "RECREATIONAL",
        inputModeKey: "QUICK_SCORE",
        config: {
          source: "template",
          templateRef: "tmpl-rounds",
          overrides: {
            duration_value: 20,
            variant: "STANDARD",
            target_score: null,
          },
        },
      });
      expect(store.game.startSession).toHaveBeenCalledWith(
        expect.objectContaining({
          templateRef: "tmpl-rounds",
          configSnapshot: expect.objectContaining({
            durationType: "ROUNDS",
            durationValue: 20,
            maxDartsPerTurn: 3,
          }),
        }),
      );
      expect(locationSpy.href).toBe("/games/score-training/play");
    });

    it("sends the player's chosen supported pair from settings instead of a hardcoded one", async () => {
      store.settings = {
        captureModeKey: "ANALYTICS",
        inputModeKey: "VISUAL_BOARD",
      };
      const setup = createSetup({
        presets: [ROUND_PRESET, MINUTES_PRESET],
        durationType: "ROUNDS",
        durationValue: 20,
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

    it("falls back to quick score when settings holds a pair score training does not declare", async () => {
      store.settings = {
        captureModeKey: "RECREATIONAL",
        inputModeKey: "DETAILED_DARTS",
      };
      const setup = createSetup({
        presets: [ROUND_PRESET, MINUTES_PRESET],
        durationType: "ROUNDS",
        durationValue: 20,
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
          captureModeKey: "RECREATIONAL",
          inputModeKey: "QUICK_SCORE",
        }),
      );
    });

    it("defaults to quick score when settings has not loaded", async () => {
      store.settings = {} as any;
      const setup = createSetup({
        presets: [ROUND_PRESET, MINUTES_PRESET],
        durationType: "ROUNDS",
        durationValue: 20,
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
          captureModeKey: "RECREATIONAL",
          inputModeKey: "QUICK_SCORE",
        }),
      );
    });

    it("clamps out-of-range values and still creates", async () => {
      const setup = createSetup({
        presets: [ROUND_PRESET, MINUTES_PRESET],
        durationType: "ROUNDS",
        durationValue: 250,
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

      expect(setup.durationValue).toBe(100);
      expect(sessionsApi.createSession).toHaveBeenCalledWith(
        expect.objectContaining({
          config: expect.objectContaining({
            overrides: {
              duration_value: 100,
              variant: "STANDARD",
              target_score: null,
            },
          }),
        }),
      );
    });

    it("clamps a blank field to the mode minimum", async () => {
      const setup = createSetup({
        presets: [ROUND_PRESET, MINUTES_PRESET],
        durationType: "MINUTES",
        durationValue: null,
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

      expect(setup.durationValue).toBe(3);
      expect(sessionsApi.createSession).toHaveBeenCalledWith(
        expect.objectContaining({
          config: expect.objectContaining({
            overrides: {
              duration_value: 3,
              variant: "STANDARD",
              target_score: null,
            },
          }),
        }),
      );
    });

    it("errors when no preset matches the mode", async () => {
      const setup = createSetup({
        presets: [ROUND_PRESET],
        durationType: "MINUTES",
        durationValue: 5,
      });
      await setup.start();
      expect(sessionsApi.createSession).not.toHaveBeenCalled();
      expect(setup.error).toBe("Could not find a preset for this mode.");
      expect(setup.loading).toBe(false);
    });

    it("rejects a preset whose configuration is missing required fields, before creating a session", async () => {
      const setup = createSetup({
        presets: [
          {
            configurationTemplateId: "template-1",
            name: "Broken",
            configuration: { duration_type: "ROUNDS" },
          } as any,
        ],
        durationType: "ROUNDS",
        durationValue: 20,
      });

      await setup.start();

      expect(sessionsApi.createSession).not.toHaveBeenCalled();
      expect(store.game.startSession).not.toHaveBeenCalled();
      expect(setup.error).toMatch(/Could not start the session/);
      expect(setup.loading).toBe(false);
    });

    it("ignores a second start call while the first is in flight", async () => {
      const setup = createSetup({
        presets: [ROUND_PRESET, MINUTES_PRESET],
        durationType: "ROUNDS",
        durationValue: 20,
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
        durationValue: 20,
      });

      vi.mocked(sessionsApi.createSession).mockRejectedValue(
        Object.assign(new Error("already active"), {
          code: "SESSION_ALREADY_ACTIVE",
        }),
      );
      vi.mocked(sessionsApi.fetchActiveSessions).mockResolvedValue([
        { sessionId: "active-1", gameTypeKey: "SCORE_TRAINING" } as any,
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
        durationValue: 20,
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

    it("threads a PLAYER seat A and the guest as seat B once a guest is added", async () => {
      const setup = createSetup({
        presets: [ROUND_PRESET, MINUTES_PRESET],
        durationType: "ROUNDS",
        durationValue: 20,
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
        durationValue: 20,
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

describe("scoreTrainingSetup — opponent-slot shape", () => {
  it('carries `bot` and `showOpponentChooser` so GuestSection.astro\'s Alpine expressions (`!bot`, `x-if="bot"`, `x-if="showOpponentChooser"`) never reference an undefined identifier', () => {
    const setup = scoreTrainingSetup();

    expect(setup).toHaveProperty("bot", null);
    expect(setup).toHaveProperty("showOpponentChooser", false);
  });
});

describe("scoreTrainingSetup — guests", () => {
  function makeSetup() {
    return {
      ...scoreTrainingSetup(),
      $store: {
        game: { sessionId: null, reset: vi.fn(), startSession: vi.fn() },
        settings: {
          captureModeKey: "RECREATIONAL",
          inputModeKey: "QUICK_SCORE",
        },
      },
      $watch: () => {},
    } as unknown as ScoreTrainingSetupContext;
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

  it("removeGuest drops the guest by index", () => {
    const setup = makeSetup();
    setup.newGuestName = "Guest 1";
    setup.addGuest();

    setup.removeGuest(0);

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
});

describe("scoreTrainingSetup — 1v1 forces ROUNDS", () => {
  it("forceRoundsIfGuested resets MINUTES back to ROUNDS once a guest is added", () => {
    const ctx = scoreTrainingSetup() as unknown as {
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

describe("scoreTrainingSetup — bot wiring", () => {
  it("initializes the level picker to DEFAULT_BOT_LEVEL and no picker shown", () => {
    const setup = scoreTrainingSetup() as unknown as {
      pendingBotLevel: number;
      showBotLevelPicker: boolean;
    };
    expect(setup.pendingBotLevel).toBe(8);
    expect(setup.showBotLevelPicker).toBe(false);
  });

  it("addBot seats a level-8 DartBot and locks duration to ROUNDS, like a guest does", () => {
    const ctx = scoreTrainingSetup() as unknown as {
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
    const ctx = scoreTrainingSetup() as unknown as {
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
    const ctx = scoreTrainingSetup() as unknown as {
      bot: { level: number } | null;
      addBot: () => void;
      removeBot: () => void;
    };
    ctx.addBot();

    ctx.removeBot();

    expect(ctx.bot).toBeNull();
  });

  it("a seated bot starts a SCORE_TRAINING_V2 session with a 2-seat DARTBOT participants array", async () => {
    const setup = {
      ...scoreTrainingSetup(),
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
      durationValue: 20,
    } as unknown as ScoreTrainingSetupContext;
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
        rulesetVersionKey: "SCORE_TRAINING_V2",
        participants: [
          { participantTypeKey: "PLAYER", sideKey: "A" },
          { participantTypeKey: "DARTBOT", level: 8, sideKey: "B" },
        ],
      }),
    );
  });
});

describe("scoreTrainingSetup — variants and target score", () => {
  type Setup = ScoreTrainingSetupContext;

  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal("location", { href: "" });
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
  });

  function setupWith(overrides: Record<string, unknown> = {}): Setup {
    return {
      ...scoreTrainingSetup(),
      $store: {
        game: { sessionId: null, reset: vi.fn(), startSession: vi.fn() },
        settings: {
          captureModeKey: "RECREATIONAL",
          inputModeKey: "QUICK_SCORE",
        },
      },
      $watch: () => {},
      presets: [ROUND_PRESET, MINUTES_PRESET],
      ...overrides,
    } as unknown as Setup;
  }

  async function sentBy(setup: Setup) {
    await setup.start();
    const request = vi.mocked(sessionsApi.createSession).mock.calls[0][0];
    return {
      ...(request.config as { overrides: Record<string, unknown> }).overrides,
      mode: request.inputModeKey,
      capture: request.captureModeKey,
    };
  }

  const guest = { guests: [{ displayName: "Sam" }] };

  it("starts on the standard variant without a target", () => {
    const setup = setupWith();
    expect(setup.variant).toBe("STANDARD");
    expect(setup.targetOn).toBe(false);
  });

  it.each([
    ["EAGLES_EYE", 8],
    ["STREAK", 20],
    ["UP_DOWN", 10],
  ] as const)("%s leaves Time and offers %i visits", (variant, visits) => {
    const setup = setupWith({ durationType: "MINUTES", durationValue: 5 });
    setup.variant = variant;
    setup.selectVariant();
    expect(setup.durationType).toBe("ROUNDS");
    expect(setup.durationValue).toBe(visits);
  });

  it("keeps the variant's visits when the format watcher runs afterwards", () => {
    const setup = setupWith({ variant: "EAGLES_EYE" });
    setup.selectMode("ROUNDS");
    expect(setup.durationValue).toBe(8);
  });

  it.each(["BIG_BULL", "MULTIPLE_COUNT_UP"] as const)(
    "%s keeps Time",
    (variant) => {
      const setup = setupWith({ durationType: "MINUTES", variant });
      setup.selectVariant();
      expect(setup.durationType).toBe("MINUTES");
      expect(setup.durationValue).toBe(5);
    },
  );

  it("returns to the preset's rounds when the player goes back to standard", () => {
    const setup = setupWith({ variant: "STANDARD", durationValue: 8 });
    setup.selectVariant();
    expect(setup.durationValue).toBe(10);
  });

  it("registers a variant watcher on init", async () => {
    vi.mocked(presetsApi.fetchConfigurationPresets).mockResolvedValue([
      ROUND_PRESET,
    ]);
    vi.mocked(sessionsApi.fetchActiveSessions).mockResolvedValue([]);
    const watched: Record<string, (value: never) => void> = {};
    const setup = setupWith({
      $watch: (key: string, run: (value: never) => void) => {
        watched[key] = run;
      },
    });
    await setup.init();
    setup.variant = "STREAK";
    watched.variant("STREAK" as never);
    expect(setup.durationValue).toBe(20);
  });

  it.each(["BIG_BULL", "MULTIPLE_COUNT_UP", "EAGLES_EYE"] as const)(
    "%s starts on the visual board whatever the settings say",
    async (variant) => {
      const sent = await sentBy(setupWith({ variant }));
      expect(sent).toMatchObject({
        variant,
        capture: "ANALYTICS",
        mode: "VISUAL_BOARD",
      });
    },
  );

  it("keeps the player's input for a variant that allows it", async () => {
    const sent = await sentBy(setupWith({ variant: "STREAK" }));
    expect(sent).toMatchObject({ mode: "QUICK_SCORE" });
  });

  it("always sends 20 visits for Streak", async () => {
    const sent = await sentBy(
      setupWith({ variant: "STREAK", durationValue: 7 }),
    );
    expect(sent).toMatchObject({ duration_value: 20 });
  });

  it.each([
    [7, 8],
    [8, 8],
    [99, 100],
  ])("rounds an Up Down of %i visits to %i", async (typed, visits) => {
    const sent = await sentBy(
      setupWith({ variant: "UP_DOWN", durationValue: typed, ...guest }),
    );
    expect(sent).toMatchObject({ duration_value: visits });
  });

  it("does not start Up Down without an opponent", async () => {
    const setup = setupWith({ variant: "UP_DOWN" });
    expect(setup.canStart()).toBe(false);
    await setup.start();
    expect(sessionsApi.createSession).not.toHaveBeenCalled();
    expect(setupWith({ variant: "UP_DOWN", ...guest }).canStart()).toBe(true);
    expect(
      setupWith({ variant: "UP_DOWN", bot: { level: 3 } }).canStart(),
    ).toBe(true);
    expect(setupWith().canStart()).toBe(true);
  });

  it.each([
    [500, 500],
    ["600", 600],
    [" 36000 ", 36000],
    ["1", 1],
  ])("sends a typed target of '%s' as %i", async (typed, target) => {
    const setup = setupWith({ targetOn: true, targetScore: typed });
    expect(setup.startHint()).toBeNull();
    expect(await sentBy(setup)).toMatchObject({ target_score: target });
  });

  it.each(["1,000", "5.000", "", "abc", "0", "-5", "450.7", "1e3", "36001"])(
    "does not start on a typed target of '%s'",
    async (typed) => {
      const setup = setupWith({ targetOn: true, targetScore: typed });
      expect(setup.canStart()).toBe(false);
      expect(setup.startHint()).toBe(
        "Enter a target from 1 to 36000, digits only.",
      );
      await setup.start();
      expect(sessionsApi.createSession).not.toHaveBeenCalled();
    },
  );

  it("ignores an unusable target while the target is off or an opponent is seated", () => {
    expect(setupWith({ targetScore: "1,000" }).canStart()).toBe(true);
    expect(
      setupWith({ targetOn: true, targetScore: "1,000", ...guest }).canStart(),
    ).toBe(true);
  });

  it("keeps the visits of a variant chosen before the presets load", async () => {
    vi.mocked(presetsApi.fetchConfigurationPresets).mockResolvedValue([
      ROUND_PRESET,
      MINUTES_PRESET,
    ]);
    const setup = setupWith({ reconcile: vi.fn() });
    const loaded = setup.init();
    setup.variant = "EAGLES_EYE";
    setup.selectVariant();
    await loaded;
    expect(setup.durationValue).toBe(8);
  });

  it("asks for an opponent before an Up Down", () => {
    expect(setupWith({ variant: "UP_DOWN" }).startHint()).toBe(
      "Add a guest or DartBot to play Up Down.",
    );
  });

  it("sends no target once an opponent is seated", async () => {
    const sent = await sentBy(
      setupWith({ targetOn: true, targetScore: 600, ...guest }),
    );
    expect(sent).toMatchObject({ target_score: null });
  });

  it("offers Rounds or Time only for the variants not defined by a visit count", () => {
    const timed = (variant: Setup["variant"]) =>
      setupWith({ variant }).isTimed();
    expect(timed("STANDARD")).toBe(true);
    expect(timed("BIG_BULL")).toBe(true);
    expect(timed("MULTIPLE_COUNT_UP")).toBe(true);
    expect(timed("EAGLES_EYE")).toBe(false);
    expect(timed("STREAK")).toBe(false);
    expect(timed("UP_DOWN")).toBe(false);
  });

  it("offers a target to a solo player only", () => {
    expect(setupWith().canSetTarget()).toBe(true);
    expect(setupWith(guest).canSetTarget()).toBe(false);
    expect(setupWith({ variant: "UP_DOWN" }).canSetTarget()).toBe(false);
  });
});
