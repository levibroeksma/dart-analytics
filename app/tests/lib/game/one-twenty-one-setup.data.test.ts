import { describe, it, expect, vi, beforeEach } from "vitest";
import { oneTwentyOneSetup } from "@lib/game/one-twenty-one-setup.data";
import type { OneTwentyOneSetupContext } from "@lib/types";
import * as sessionsApi from "@client/api/sessions";
import * as presetsApi from "@client/api/configuration-templates";
import { shapeOf, sharedStateKeys } from "../../support/factory-shape";
import { singleSlotRecords } from "../../support/single-slot-records";

vi.mock("@client/api/sessions");
vi.mock("@client/api/configuration-templates");

const TARGET_PRESET = {
  configurationTemplateId: "tmpl-target",
  name: "121 — 170",
  configuration: { duration_type: "TARGET" },
} as any;

const ROUNDS_PRESET = {
  configurationTemplateId: "tmpl-rounds",
  name: "121 — 10 Rounds",
  configuration: { duration_type: "ROUNDS", duration_value: 10 },
} as any;

const MINUTES_PRESET = {
  configurationTemplateId: "tmpl-minutes",
  name: "121 — 5 Minutes",
  configuration: { duration_type: "MINUTES", duration_value: 5 },
} as any;

const DEFAULT_RULES = {
  dart_budget: 9,
  fail_rule: "EASY",
  safehouse: false,
};

describe("oneTwentyOneSetup", () => {
  let store: OneTwentyOneSetupContext["$store"];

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
    overrides: Partial<OneTwentyOneSetupContext> = {},
  ): OneTwentyOneSetupContext {
    watchers = [];
    return {
      ...oneTwentyOneSetup(),
      $store: store,
      $watch: (key: string, callback: (value: never) => void) => {
        watchers.push({ key, callback });
      },
      ...overrides,
    } as OneTwentyOneSetupContext;
  }

  describe("reconciliation on init", () => {
    it('shows modal on "match"', async () => {
      const setup = createSetup();

      vi.mocked(presetsApi.fetchConfigurationPresets).mockResolvedValue([]);
      vi.mocked(sessionsApi.fetchActiveSessions).mockResolvedValue([
        { sessionId: "match-id", gameTypeKey: "ONE_TWENTY_ONE" } as any,
      ]);
      store.game.sessionId = "match-id";

      await setup.init();

      expect(setup.showActiveSessionModal).toBe(true);
      expect(setup.activeSession).toEqual({
        sessionId: "match-id",
        gameTypeKey: "ONE_TWENTY_ONE",
      });
    });

    it("shows the modal for a session held elsewhere, never abandoning it", async () => {
      const setup = createSetup();

      vi.mocked(presetsApi.fetchConfigurationPresets).mockResolvedValue([]);
      vi.mocked(sessionsApi.fetchActiveSessions).mockResolvedValue([
        { sessionId: "server-id", gameTypeKey: "ONE_TWENTY_ONE" } as any,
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
          gameTypeKey: "ONE_TWENTY_ONE",
        } as any,
      });

      const locationSpy = { href: "/games/121/setup" };
      vi.stubGlobal("location", locationSpy);

      setup.continueSession();

      expect(locationSpy.href).toBe("/games/121/play");
    });

    it("abandons session when user clicks Abandon", async () => {
      const setup = createSetup({
        activeSessionLocal: true,
        activeSession: {
          sessionId: "match-id",
          gameTypeKey: "ONE_TWENTY_ONE",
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
    it("defaults to TARGET with no duration_value", async () => {
      const setup = createSetup();
      vi.mocked(presetsApi.fetchConfigurationPresets).mockResolvedValue([
        TARGET_PRESET,
        ROUNDS_PRESET,
        MINUTES_PRESET,
      ]);
      vi.mocked(sessionsApi.fetchActiveSessions).mockResolvedValue([]);
      await setup.init();
      expect(setup.durationType).toBe("TARGET");
      expect(setup.durationValue).toBeNull();
    });
  });

  describe("selectMode", () => {
    it("clears durationValue when switching to TARGET", () => {
      const setup = createSetup({
        presets: [TARGET_PRESET, ROUNDS_PRESET, MINUTES_PRESET],
        durationType: "ROUNDS",
        durationValue: 20,
      });
      setup.selectMode("TARGET");
      expect(setup.durationType).toBe("TARGET");
      expect(setup.durationValue).toBeNull();
    });

    it("resets durationValue to the mode preset default when switching to ROUNDS", () => {
      const setup = createSetup({
        presets: [TARGET_PRESET, ROUNDS_PRESET, MINUTES_PRESET],
        durationType: "TARGET",
        durationValue: null,
      });
      setup.selectMode("ROUNDS");
      expect(setup.durationType).toBe("ROUNDS");
      expect(setup.durationValue).toBe(10);
    });

    it("init registers a durationType watcher that runs selectMode", async () => {
      const setup = createSetup();

      vi.mocked(presetsApi.fetchConfigurationPresets).mockResolvedValue([
        TARGET_PRESET,
        ROUNDS_PRESET,
        MINUTES_PRESET,
      ]);
      vi.mocked(sessionsApi.fetchActiveSessions).mockResolvedValue([]);

      await setup.init();

      const watcher = watchers.find((w) => w.key === "durationType");
      expect(watcher).toBeDefined();

      watcher!.callback("MINUTES" as never);

      expect(setup.durationType).toBe("MINUTES");
      expect(setup.durationValue).toBe(5);
    });
  });

  describe("forceTargetIfGuested", () => {
    it("locks ROUNDS back to TARGET once a guest is added", () => {
      const ctx = oneTwentyOneSetup() as unknown as {
        durationType: string;
        guests: { displayName: string }[];
        newGuestName: string;
        addGuest: () => void;
      };
      ctx.durationType = "ROUNDS";
      ctx.newGuestName = "Guest 1";
      ctx.addGuest();
      expect(ctx.durationType).toBe("TARGET");
    });
  });

  describe("bot wiring", () => {
    it("initializes the level picker to DEFAULT_BOT_LEVEL and no picker shown", () => {
      const setup = oneTwentyOneSetup() as unknown as {
        pendingBotLevel: number;
        showBotLevelPicker: boolean;
      };
      expect(setup.pendingBotLevel).toBe(8);
      expect(setup.showBotLevelPicker).toBe(false);
    });

    it("addBot seats a level-8 DartBot and locks duration to TARGET, like a guest does", () => {
      const ctx = oneTwentyOneSetup() as unknown as {
        durationType: string;
        bot: { level: number } | null;
        addBot: () => void;
      };
      ctx.durationType = "ROUNDS";

      ctx.addBot();

      expect(ctx.bot).toEqual({ level: 8 });
      expect(ctx.durationType).toBe("TARGET");
    });

    it("addBot refuses when a guest is already seated, and vice versa", () => {
      const ctx = oneTwentyOneSetup() as unknown as {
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
      const ctx = oneTwentyOneSetup() as unknown as {
        bot: { level: number } | null;
        addBot: () => void;
        removeBot: () => void;
      };
      ctx.addBot();

      ctx.removeBot();

      expect(ctx.bot).toBeNull();
    });
  });

  describe("session creation", () => {
    it("creates a TARGET session with no duration_value override", async () => {
      const setup = createSetup({
        presets: [TARGET_PRESET, ROUNDS_PRESET, MINUTES_PRESET],
        durationType: "TARGET",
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

      expect(sessionsApi.createSession).toHaveBeenCalledWith(
        expect.objectContaining({
          gameTypeKey: "ONE_TWENTY_ONE",
          rulesetVersionKey: "121_V3",
          config: {
            source: "template",
            templateRef: "tmpl-target",
            overrides: { duration_type: "TARGET", ...DEFAULT_RULES },
          },
        }),
      );
      expect(store.game.startSession).toHaveBeenCalledWith(
        expect.objectContaining({
          configSnapshot: expect.objectContaining({ durationType: "TARGET" }),
        }),
      );
      expect(location.href).toBe("/games/121/play");
    });

    it("creates a ROUNDS session with a clamped duration_value override", async () => {
      const setup = createSetup({
        presets: [TARGET_PRESET, ROUNDS_PRESET, MINUTES_PRESET],
        durationType: "ROUNDS",
        durationValue: 999,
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

      expect(setup.durationValue).toBe(50);
      expect(sessionsApi.createSession).toHaveBeenCalledWith(
        expect.objectContaining({
          config: {
            source: "template",
            templateRef: "tmpl-rounds",
            overrides: {
              duration_type: "ROUNDS",
              duration_value: 50,
              ...DEFAULT_RULES,
            },
          },
        }),
      );
    });

    it("clamps a blank field to the mode minimum", async () => {
      const setup = createSetup({
        presets: [TARGET_PRESET, ROUNDS_PRESET, MINUTES_PRESET],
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
              duration_type: "MINUTES",
              duration_value: 3,
              ...DEFAULT_RULES,
            },
          }),
        }),
      );
    });

    it("sends the player's chosen supported pair from settings instead of a hardcoded one", async () => {
      store.settings = {
        captureModeKey: "ANALYTICS",
        inputModeKey: "VISUAL_BOARD",
      };
      const setup = createSetup({
        presets: [TARGET_PRESET, ROUNDS_PRESET, MINUTES_PRESET],
        durationType: "TARGET",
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

      expect(sessionsApi.createSession).toHaveBeenCalledWith(
        expect.objectContaining({
          captureModeKey: "ANALYTICS",
          inputModeKey: "VISUAL_BOARD",
        }),
      );
    });

    it.each([
      ["HARD", true, true],
      ["EXTREME", false, false],
      ["EASY", true, false],
    ] as const)(
      "sends the chosen rules: %s with safehouse %s goes out as %s",
      async (failRule, safehouse, sent) => {
        const setup = createSetup({
          presets: [TARGET_PRESET],
          dartBudget: "3",
          failRule,
          safehouse,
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
            config: expect.objectContaining({
              overrides: {
                duration_type: "TARGET",
                dart_budget: 3,
                fail_rule: failRule,
                safehouse: sent,
              },
            }),
          }),
        );
      },
    );

    it("errors when no preset matches the mode", async () => {
      const setup = createSetup({
        presets: [TARGET_PRESET],
        durationType: "MINUTES",
        durationValue: 5,
      });
      await setup.start();
      expect(sessionsApi.createSession).not.toHaveBeenCalled();
      expect(setup.error).toBe("Could not find a preset for this mode.");
    });

    it("rejects a preset carrying a key the schema does not model, before creating a session", async () => {
      const setup = createSetup({
        presets: [
          {
            configurationTemplateId: "template-1",
            name: "Broken",
            configuration: { duration_type: "ROUNDS", extra_field: 123 },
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
        presets: [TARGET_PRESET, ROUNDS_PRESET, MINUTES_PRESET],
        durationType: "TARGET",
        durationValue: null,
        loading: true,
      });

      await setup.start();

      expect(sessionsApi.createSession).not.toHaveBeenCalled();
      expect(store.game.startSession).not.toHaveBeenCalled();
    });

    it("re-reconciles into the active-session modal when create reports SESSION_ALREADY_ACTIVE", async () => {
      const setup = createSetup({
        presets: [TARGET_PRESET, ROUNDS_PRESET, MINUTES_PRESET],
        durationType: "TARGET",
        durationValue: null,
      });

      vi.mocked(sessionsApi.createSession).mockRejectedValue(
        Object.assign(new Error("already active"), {
          code: "SESSION_ALREADY_ACTIVE",
        }),
      );
      vi.mocked(sessionsApi.fetchActiveSessions).mockResolvedValue([
        { sessionId: "active-1", gameTypeKey: "ONE_TWENTY_ONE" } as any,
      ]);
      store.game.sessionId = "active-1";

      await setup.start();

      expect(setup.showActiveSessionModal).toBe(true);
      expect(setup.activeSession).toMatchObject({ sessionId: "active-1" });
      expect(setup.loading).toBe(false);
    });

    it("sets the start error, clears loading and stays on setup when create fails for any other reason", async () => {
      const setup = createSetup({
        presets: [TARGET_PRESET, ROUNDS_PRESET, MINUTES_PRESET],
        durationType: "TARGET",
        durationValue: null,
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
        presets: [
          {
            configurationTemplateId: "tmpl-v1-standard",
            name: "121 — Standard",
            configuration: {},
          } as any,
          TARGET_PRESET,
          ROUNDS_PRESET,
          MINUTES_PRESET,
        ],
        durationType: "TARGET",
        durationValue: null,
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
  });

  describe("guested 1v1 stays on the 170 target", () => {
    it("locks a rounds choice back to the 170 target once a guest is added", async () => {
      const setup = createSetup({
        presets: [TARGET_PRESET, ROUNDS_PRESET, MINUTES_PRESET],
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
          rulesetVersionKey: "121_V3",
          config: {
            source: "template",
            templateRef: "tmpl-target",
            overrides: { duration_type: "TARGET", ...DEFAULT_RULES },
          },
        }),
      );
      expect(store.game.startSession).toHaveBeenCalledWith(
        expect.objectContaining({
          configSnapshot: expect.objectContaining({}),
        }),
      );
      expect(location.href).toBe("/games/121/play");
    });

    it("seats the guest first as side A when the guest won the starter step", async () => {
      const setup = createSetup({
        presets: [TARGET_PRESET, ROUNDS_PRESET, MINUTES_PRESET],
        durationType: "ROUNDS",
        durationValue: 20,
      });
      setup.newGuestName = "Guest 1";
      setup.addGuest();
      vi.mocked(sessionsApi.createSession).mockResolvedValue({
        sessionId: "new-session-id",
        participants: [
          {
            ref: "participant-2",
            displayName: "Guest 1",
            participantTypeKey: "GUEST",
          },
          {
            ref: "participant-1",
            displayName: "Player",
            participantTypeKey: "PLAYER",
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
      expect(store.game.startSession).toHaveBeenCalledWith(
        expect.objectContaining({
          configSnapshot: expect.objectContaining({}),
        }),
      );
      expect(location.href).toBe("/games/121/play");
    });

    it("a seated bot starts a 121_V3 session with a 2-seat DARTBOT participants array", async () => {
      const setup = createSetup({
        presets: [TARGET_PRESET, ROUNDS_PRESET, MINUTES_PRESET],
        durationType: "TARGET",
        durationValue: null,
      });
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
          rulesetVersionKey: "121_V3",
          participants: [
            { participantTypeKey: "PLAYER", sideKey: "A" },
            { participantTypeKey: "DARTBOT", level: 8, sideKey: "B" },
          ],
        }),
      );
    });
  });
});

describe("oneTwentyOneSetup — opponent-slot shape", () => {
  it('carries `bot` and `showOpponentChooser` so GuestSection.astro\'s Alpine expressions (`!bot`, `x-if="bot"`, `x-if="showOpponentChooser"`) never reference an undefined identifier', () => {
    const setup = oneTwentyOneSetup();

    expect(setup).toHaveProperty("bot", null);
    expect(setup).toHaveProperty("showOpponentChooser", false);
  });
});

describe("oneTwentyOneSetup — opponent-slot shape", () => {
  it('carries `bot` and `showOpponentChooser` so GuestSection.astro\'s Alpine expressions (`!bot`, `x-if="bot"`, `x-if="showOpponentChooser"`) never reference an undefined identifier', () => {
    const setup = oneTwentyOneSetup();

    expect(setup).toHaveProperty("bot", null);
    expect(setup).toHaveProperty("showOpponentChooser", false);
  });
});

describe("oneTwentyOneSetup — guests", () => {
  function makeSetup() {
    return {
      ...oneTwentyOneSetup(),
      $store: {
        game: { sessionId: null, reset: vi.fn(), startSession: vi.fn() },
        settings: {
          captureModeKey: "RECREATIONAL",
          inputModeKey: "QUICK_SCORE",
        },
      },
      $watch: () => {},
    } as unknown as OneTwentyOneSetupContext;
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

describe("oneTwentyOneSetup shape", () => {
  it("keeps its keys, in order", () => {
    expect(shapeOf(oneTwentyOneSetup())).toMatchSnapshot();
  });

  it("shares no per-instance state between two instances", () => {
    expect(
      sharedStateKeys(oneTwentyOneSetup(), oneTwentyOneSetup()),
    ).toMatchInlineSnapshot(`[]`);
  });
});
