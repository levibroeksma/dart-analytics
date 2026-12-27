import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  clampRoundCount,
  createGuestRequiredSetupController,
  createSeatNumbersSetupController,
  createSeatOrderCountSetupController,
  createSeatOrderSetupController,
  createPresetSetupController,
  startPresetSession,
} from "@lib/game/setup-controller";
import type { PresetSetupContext, SeatNumbersSetupContext } from "@lib/types";
import * as sessionsApi from "@client/api/sessions";
import * as presetsApi from "@client/api/configuration-templates";
import { singleSlotRecords } from "../../support/single-slot-records";

vi.mock("@client/api/sessions");
vi.mock("@client/api/configuration-templates");

/**
 * Shanghai's config schema is a genuinely empty `.strict()` object, so an
 * empty configuration is the only valid one — `toSnapshot` parses for real
 * here, it is not mocked.
 */
const PRESET = {
  configurationTemplateId: "tmpl-1",
  gameTypeKey: "SHANGHAI",
  name: "Shanghai — Standard",
  description: null,
  configuration: {},
  isSystemTemplate: true,
} as any;

/** A complete, schema-valid Singles Training config, for the overrides seam. */
const SINGLES_PRESET = {
  configurationTemplateId: "tmpl-1",
  gameTypeKey: "SINGLES_TRAINING",
  name: "Singles Training — Standard",
  description: null,
  configuration: {
    order_mode: "LOW_TO_HIGH",
    target_order: [...Array.from({ length: 20 }, (_, i) => i + 1), 25],
    difficulty: "EASY",
  },
  isSystemTemplate: true,
} as any;

const SESSION = {
  sessionId: "sess-1",
  participants: [{ ref: "p1" }],
} as any;

type OrderCtx = PresetSetupContext & { orderMode: string };

describe("createPresetSetupController", () => {
  let store: PresetSetupContext["$store"];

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
    Object.defineProperty(globalThis, "location", {
      value: { href: "" },
      writable: true,
      configurable: true,
    });
  });

  function plain(): PresetSetupContext {
    return {
      ...createPresetSetupController<PresetSetupContext>({
        gameTypeKey: "SHANGHAI",
        rulesetVersionKey: "SHANGHAI_V1",
        playHref: "/games/shanghai/play",
        label: "Shanghai",
      }),
      $store: store,
    } as PresetSetupContext;
  }

  function withOverrides(): OrderCtx {
    return {
      ...createPresetSetupController<OrderCtx>({
        gameTypeKey: "SINGLES_TRAINING",
        rulesetVersionKey: "SINGLES_V1",
        playHref: "/games/singles-training/play",
        label: "Singles Training",
        configOverrides: (ctx) => ({ order_mode: ctx.orderMode }),
      }),
      orderMode: "HIGH_TO_LOW",
      $store: store,
    } as OrderCtx;
  }

  it("continueSession navigates to the controller's own play route", () => {
    const setup = plain();
    setup.showActiveSessionModal = true;

    setup.continueSession();

    expect(setup.showActiveSessionModal).toBe(false);
    expect(globalThis.location.href).toBe("/games/shanghai/play");
  });

  it("gives each controller its own guest and bot state", () => {
    const a = plain();
    const b = plain();

    a.guests.push({ displayName: "Sam" });
    a.bot = { level: 3 };

    expect(b.guests).toEqual([]);
    expect(b.bot).toBeNull();
  });

  it("loads presets for its own game type", async () => {
    const setup = plain();
    vi.mocked(presetsApi.fetchConfigurationPresets).mockResolvedValue([PRESET]);
    vi.mocked(sessionsApi.fetchActiveSessions).mockResolvedValue([]);

    await setup.init();

    expect(presetsApi.fetchConfigurationPresets).toHaveBeenCalledWith(
      "SHANGHAI",
    );
    expect(setup.presets).toEqual([PRESET]);
    expect(setup.loadingReconciliation).toBe(false);
  });

  it("names the game in the missing-preset error, using label verbatim", async () => {
    const setup = plain();
    setup.presets = [];

    await setup.start();

    expect(setup.error).toBe("Could not find a preset for Shanghai.");
    expect(sessionsApi.createSession).not.toHaveBeenCalled();
  });

  it("navigates to its own play route on a successful start", async () => {
    const setup = plain();
    setup.presets = [PRESET];
    vi.mocked(sessionsApi.createSession).mockResolvedValue(SESSION);

    await setup.start();

    expect(globalThis.location.href).toBe("/games/shanghai/play");
    expect(store.game.startSession).toHaveBeenCalledTimes(1);
  });

  it("omits the overrides key entirely when no configOverrides hook is given", async () => {
    const setup = plain();
    setup.presets = [PRESET];
    vi.mocked(sessionsApi.createSession).mockResolvedValue(SESSION);

    await setup.start();

    const body = vi.mocked(sessionsApi.createSession).mock.calls[0][0];
    expect(body.config).toEqual({
      source: "template",
      templateRef: "tmpl-1",
    });
    expect("overrides" in (body.config as object)).toBe(false);
  });

  it("sends the hook's fields as createSession overrides when one is given", async () => {
    const setup = withOverrides();
    setup.presets = [SINGLES_PRESET];
    vi.mocked(sessionsApi.createSession).mockResolvedValue(SESSION);

    await setup.start();

    const body = vi.mocked(sessionsApi.createSession).mock.calls[0][0];
    expect(body.config).toEqual({
      source: "template",
      templateRef: "tmpl-1",
      overrides: { order_mode: "HIGH_TO_LOW" },
    });
  });

  it("sends its settings as wire keys, a number read back from the form's string", async () => {
    const setup = {
      ...createPresetSetupController<PresetSetupContext & { settings: object }>(
        {
          gameTypeKey: "GOTCHA",
          rulesetVersionKey: "GOTCHA_V2",
          settings: { target: 301, finish: "ANY", kill: "RESET" },
          playHref: "",
          label: "Gotcha",
        },
      ),
      $store: store,
      presets: [PRESET],
    } as unknown as PresetSetupContext & { settings: object };
    setup.settings = { target: "501", finish: "DOUBLE", kill: "RESET" };
    vi.mocked(sessionsApi.createSession).mockResolvedValue(SESSION);

    await setup.start();

    const body = vi.mocked(sessionsApi.createSession).mock.calls[0][0];
    expect(body.config).toEqual({
      source: "template",
      templateRef: "tmpl-1",
      overrides: { target: 501, finish: "DOUBLE", kill: "RESET" },
    });
  });

  it("starts every controller on its own copy of the settings", () => {
    const settings = { rounds: 8 };
    const make = () =>
      createPresetSetupController({
        gameTypeKey: "ACE",
        rulesetVersionKey: "ACE_V2",
        settings,
        playHref: "",
        label: "",
      } as never) as unknown as { settings: { rounds: number } };
    make().settings.rounds = 3;
    expect(make().settings.rounds).toBe(8);
    expect(plain()).not.toHaveProperty("settings");
  });

  it("retries reconciliation instead of erroring on SESSION_ALREADY_ACTIVE", async () => {
    const setup = plain();
    setup.presets = [PRESET];
    vi.mocked(sessionsApi.createSession).mockRejectedValue(
      Object.assign(new Error("active"), { code: "SESSION_ALREADY_ACTIVE" }),
    );
    vi.mocked(sessionsApi.fetchActiveSessions).mockResolvedValue([]);

    await setup.start();

    expect(sessionsApi.fetchActiveSessions).toHaveBeenCalled();
    expect(setup.error).toBe("");
  });

  it("clears the modal and abandons an active session", async () => {
    const setup = plain();
    setup.activeSession = { sessionId: "sess-old" } as any;
    setup.activeSessionLocal = true;
    setup.showActiveSessionModal = true;
    vi.mocked(sessionsApi.completeSession).mockResolvedValue(undefined as any);

    await setup.abandonSession();

    expect(sessionsApi.completeSession).toHaveBeenCalledWith(
      "sess-old",
      "ABANDONED",
    );
    expect(store.game.reset).toHaveBeenCalled();
    expect(setup.showActiveSessionModal).toBe(false);
    expect(setup.activeSession).toBeNull();
  });

  describe("guest wiring", () => {
    /** Bob's 27's config schema defaults every field, so `{}` is valid. */
    const BOBS27_PRESET = {
      configurationTemplateId: "tmpl-1",
      gameTypeKey: "BOBS27",
      name: "Bob's 27 — Standard",
      description: null,
      configuration: {},
      isSystemTemplate: true,
    } as any;

    function bobs27(): PresetSetupContext {
      return {
        ...createPresetSetupController<PresetSetupContext>({
          gameTypeKey: "BOBS27",
          rulesetVersionKey: "BOBS27_V1",
          playHref: "/games/bobs27/play",
          label: "Bob's 27",
        }),
        $store: store,
      } as PresetSetupContext;
    }

    it("addGuest caps at one guest and start() sends a 2-seat participants array", async () => {
      const setup = bobs27();
      setup.presets = [BOBS27_PRESET];
      vi.mocked(sessionsApi.createSession).mockResolvedValue(SESSION);

      setup.newGuestName = "Guest 1";
      setup.addGuest();
      setup.newGuestName = "Guest 2";
      setup.addGuest();
      expect(setup.guests).toHaveLength(1);
      expect(setup.guests[0].displayName).toBe("Guest 1");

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

    it("start() seats the guest first when the guest won the starter step", async () => {
      const setup = bobs27();
      setup.presets = [BOBS27_PRESET];
      vi.mocked(sessionsApi.createSession).mockResolvedValue(SESSION);

      setup.newGuestName = "Guest 1";
      setup.addGuest();
      setup.newGuestName = "Guest 2";
      setup.addGuest();
      expect(setup.guests).toHaveLength(1);
      expect(setup.guests[0].displayName).toBe("Guest 1");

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

    it("start() omits participants entirely when no guest was added", async () => {
      const setup = bobs27();
      setup.presets = [BOBS27_PRESET];
      vi.mocked(sessionsApi.createSession).mockResolvedValue(SESSION);

      await setup.start();

      const body = vi.mocked(sessionsApi.createSession).mock.calls[0][0];
      expect(body.participants).toBeUndefined();
    });

    it("never sends a displayName for the owning PLAYER seat", async () => {
      const setup = bobs27();
      setup.presets = [BOBS27_PRESET];
      vi.mocked(sessionsApi.createSession).mockResolvedValue(SESSION);

      setup.newGuestName = "Guest 1";
      setup.addGuest();
      await setup.start();

      const body = vi.mocked(sessionsApi.createSession).mock.calls[0][0];
      expect(body.participants?.[0]).toEqual({
        participantTypeKey: "PLAYER",
        sideKey: "A",
      });
    });

    it("removeGuest drops the guest by index", () => {
      const setup = bobs27();
      setup.newGuestName = "Guest 1";
      setup.addGuest();

      setup.removeGuest(0);

      expect(setup.guests).toHaveLength(0);
    });
  });

  describe("bot wiring", () => {
    const BOBS27_PRESET = {
      configurationTemplateId: "tmpl-1",
      gameTypeKey: "BOBS27",
      name: "Bob's 27 — Standard",
      description: null,
      configuration: {},
      isSystemTemplate: true,
    } as any;

    function bobs27(): PresetSetupContext {
      return {
        ...createPresetSetupController<PresetSetupContext>({
          gameTypeKey: "BOBS27",
          rulesetVersionKey: "BOBS27_V1",
          playHref: "/games/bobs27/play",
          label: "Bob's 27",
        }),
        $store: store,
      } as PresetSetupContext;
    }

    it("addBot seats a level-8 DartBot and start() sends a 2-seat DARTBOT participants array", async () => {
      const setup = bobs27();
      setup.presets = [BOBS27_PRESET];
      vi.mocked(sessionsApi.createSession).mockResolvedValue(SESSION);

      setup.addBot();
      expect(setup.bot).toEqual({ level: 8 });

      await setup.start();

      expect(sessionsApi.createSession).toHaveBeenCalledWith(
        expect.objectContaining({
          participants: [
            { participantTypeKey: "PLAYER", sideKey: "A" },
            { participantTypeKey: "DARTBOT", level: 8, sideKey: "B" },
          ],
        }),
      );
    });

    it("addBot refuses when a guest is already seated", () => {
      const setup = bobs27();
      setup.newGuestName = "Guest 1";
      setup.addGuest();

      setup.addBot();

      expect(setup.bot).toBeNull();
    });

    it("addGuest refuses when a bot is already seated", () => {
      const setup = bobs27();
      setup.addBot();

      setup.newGuestName = "Guest 1";
      setup.addGuest();

      expect(setup.guests).toEqual([]);
    });

    it("removeBot clears the seated bot", () => {
      const setup = bobs27();
      setup.addBot();

      setup.removeBot();

      expect(setup.bot).toBeNull();
    });

    it("initializes the level picker to DEFAULT_BOT_LEVEL and no picker shown", () => {
      const setup = bobs27();

      expect(setup.pendingBotLevel).toBe(8);
      expect(setup.showBotLevelPicker).toBe(false);
    });
  });

  describe("dynamic rulesetVersionKey", () => {
    function dynamicRuleset(): OrderCtx {
      return {
        ...createPresetSetupController<OrderCtx>({
          gameTypeKey: "SINGLES_TRAINING",
          rulesetVersionKey: (ctx) =>
            ctx.guests.length > 0 ? "SINGLES_V1" : "SINGLES_V2",
          playHref: "/games/singles-training/play",
          label: "Singles Training",
        }),
        orderMode: "LOW_TO_HIGH",
        $store: store,
      } as OrderCtx;
    }

    it("resolves the ruleset key from a function of the current context, evaluated fresh on every start() call", async () => {
      const setup = dynamicRuleset();
      setup.presets = [SINGLES_PRESET];
      vi.mocked(sessionsApi.createSession).mockResolvedValue(SESSION);

      await setup.start();
      expect(sessionsApi.createSession).toHaveBeenCalledWith(
        expect.objectContaining({ rulesetVersionKey: "SINGLES_V2" }),
      );

      setup.guests = [{ displayName: "Guest 1" }];
      await setup.start();
      expect(sessionsApi.createSession).toHaveBeenLastCalledWith(
        expect.objectContaining({ rulesetVersionKey: "SINGLES_V1" }),
      );
    });
  });

  describe("startPresetSession", () => {
    const spec = {
      gameTypeKey: "SINGLES_TRAINING",
      rulesetVersionKey: "SINGLES_V1",
      playHref: "/games/singles-training/play",
      preset: SINGLES_PRESET,
      overrides: { order_mode: "HIGH_TO_LOW" },
    } as const;

    it("creates the session with the overrides, starts the store and navigates", async () => {
      const setup = plain();
      vi.mocked(sessionsApi.createSession).mockResolvedValue(SESSION);

      await startPresetSession(setup, spec);

      const body = vi.mocked(sessionsApi.createSession).mock.calls[0][0];
      expect(body).toEqual(
        expect.objectContaining({
          gameTypeKey: "SINGLES_TRAINING",
          rulesetVersionKey: "SINGLES_V1",
          config: {
            source: "template",
            templateRef: "tmpl-1",
            overrides: { order_mode: "HIGH_TO_LOW" },
          },
        }),
      );
      expect(store.game.startSession).toHaveBeenCalledTimes(1);
      const input = vi.mocked(store.game.startSession).mock.calls[0][0] as {
        configSnapshot: { orderMode: string };
      };
      expect(input.configSnapshot.orderMode).toBe("HIGH_TO_LOW");
      expect(globalThis.location.href).toBe("/games/singles-training/play");
      expect(setup.loading).toBe(false);
      expect(setup.error).toBe("");
    });

    it("uses the spec's mode pair instead of the settings when one is given", async () => {
      vi.mocked(sessionsApi.createSession).mockResolvedValue(SESSION);

      await startPresetSession(plain(), {
        ...spec,
        modePair: {
          captureModeKey: "ANALYTICS",
          inputModeKey: "VISUAL_BOARD",
        },
      });

      expect(sessionsApi.createSession).toHaveBeenCalledWith(
        expect.objectContaining({
          captureModeKey: "ANALYTICS",
          inputModeKey: "VISUAL_BOARD",
        }),
      );
      expect(store.game.startSession).toHaveBeenCalledWith(
        expect.objectContaining({
          captureModeKey: "ANALYTICS",
          inputModeKey: "VISUAL_BOARD",
        }),
      );
    });

    it("omits the overrides key when none are given", async () => {
      const setup = plain();
      vi.mocked(sessionsApi.createSession).mockResolvedValue(SESSION);

      await startPresetSession(setup, {
        gameTypeKey: "SHANGHAI",
        rulesetVersionKey: "SHANGHAI_V1",
        playHref: "/games/shanghai/play",
        preset: PRESET,
      });

      const body = vi.mocked(sessionsApi.createSession).mock.calls[0][0];
      expect("overrides" in (body.config as object)).toBe(false);
      expect(body.config).toEqual({
        source: "template",
        templateRef: PRESET.configurationTemplateId,
      });
      expect(setup.loading).toBe(false);
    });

    it("retries reconciliation and sets no error on SESSION_ALREADY_ACTIVE", async () => {
      const setup = plain();
      setup.error = "stale";
      const retry = vi.fn().mockResolvedValue(undefined);
      setup.retryReconciliation = retry;
      vi.mocked(sessionsApi.createSession).mockRejectedValue(
        Object.assign(new Error("active"), { code: "SESSION_ALREADY_ACTIVE" }),
      );

      await startPresetSession(setup, spec);

      expect(retry).toHaveBeenCalledTimes(1);
      expect(setup.error).toBe("");
      expect(setup.loading).toBe(false);
      expect(globalThis.location.href).toBe("");
    });

    it("sets the start error on any other failure", async () => {
      const setup = plain();
      const retry = vi.fn();
      setup.retryReconciliation = retry;
      vi.mocked(sessionsApi.createSession).mockRejectedValue(new Error("boom"));

      await startPresetSession(setup, spec);

      expect(retry).not.toHaveBeenCalled();
      expect(setup.error).toBe("Could not start the session. Try again.");
      expect(setup.loading).toBe(false);
      expect(store.game.startSession).not.toHaveBeenCalled();
    });

    it("holds loading true while createSession is in flight", async () => {
      const setup = plain();
      let seen: boolean | undefined;
      vi.mocked(sessionsApi.createSession).mockImplementation(async () => {
        seen = setup.loading;
        return SESSION;
      });

      await startPresetSession(setup, spec);

      expect(seen).toBe(true);
      expect(setup.loading).toBe(false);
    });
  });
});

describe("createGuestRequiredSetupController", () => {
  type GuestCtx = PresetSetupContext & { canStart(): boolean };
  const options = {
    gameTypeKey: "FIVES",
    rulesetVersionKey: "FIVES_V1",
    playHref: "/games/fives/play",
    label: "Fives",
  } as const;

  it("blocks Start until a guest is seated", () => {
    const controller = createGuestRequiredSetupController<GuestCtx>(options);
    expect(
      controller.canStart.call({ guests: [] } as unknown as GuestCtx),
    ).toBe(false);
    expect(
      controller.canStart.call({ guests: [{}] } as unknown as GuestCtx),
    ).toBe(true);
  });

  it("does nothing on start while blocked", async () => {
    const controller = createGuestRequiredSetupController<GuestCtx>(options);
    const ctx = { canStart: () => false, $store: {} } as unknown as GuestCtx;
    await controller.start.call(ctx);
    expect(sessionsApi.createSession).not.toHaveBeenCalled();
  });
});

describe("createSeatOrderSetupController", () => {
  type GuestCtx = PresetSetupContext & { canStart(): boolean };
  const controller = createSeatOrderSetupController<GuestCtx>(
    {
      gameTypeKey: "KNOCKOUT",
      rulesetVersionKey: "KNOCKOUT_V1",
      playHref: "/games/knockout/play",
      label: "Knockout",
    },
    { min: 2, max: 3 },
  );
  const withGuests = (count: number) =>
    ({
      guests: Array.from({ length: count }, () => ({})),
    }) as unknown as GuestCtx;

  it("allows Start only between the minimum and maximum guests", () => {
    expect(controller.canStart.call(withGuests(1))).toBe(false);
    expect(controller.canStart.call(withGuests(2))).toBe(true);
    expect(controller.canStart.call(withGuests(3))).toBe(true);
    expect(controller.canStart.call(withGuests(4))).toBe(false);
  });

  it("seats typed guests up to the maximum", () => {
    const ctx = {
      guests: [{}, {}, {}],
      newGuestName: "Jo",
      bot: null,
    } as unknown as GuestCtx;
    controller.addGuest.call(ctx);
    expect(ctx.guests).toHaveLength(3);
  });

  it("does nothing on Start while blocked", async () => {
    const ctx = { canStart: () => false, $store: {} } as unknown as GuestCtx;
    await controller.beginStart.call(ctx);
    expect(sessionsApi.createSession).not.toHaveBeenCalled();
  });
});

describe("createSeatOrderCountSetupController", () => {
  type CountCtx = PresetSetupContext & { canStart(): boolean; target: number };
  const controller = createSeatOrderCountSetupController<CountCtx, "target">(
    {
      gameTypeKey: "BOWLS_DARTS",
      rulesetVersionKey: "BOWLS_DARTS_V1",
      playHref: "/games/bowls-darts/play",
      label: "Bowls Darts",
    },
    { min: 1, max: 1 },
    { key: "target", min: 1, max: 99, fallback: 21 },
  );

  it("starts the setting on its fallback and keeps the seat-order guest bounds", () => {
    expect(controller.target).toBe(21);
    const withGuests = (count: number) =>
      ({
        guests: Array.from({ length: count }, () => ({})),
      }) as unknown as CountCtx;
    expect(controller.canStart.call(withGuests(1))).toBe(true);
    expect(controller.canStart.call(withGuests(2))).toBe(false);
  });
});

describe("createSeatNumbersSetupController", () => {
  const controller = createSeatNumbersSetupController<SeatNumbersSetupContext>({
    gameTypeKey: "CASTLE",
    rulesetVersionKey: "CASTLE_V1",
    playHref: "/games/castle/play",
    label: "Castle",
  });
  const reasonFor = (guests: unknown[], seatNumbers: [number, number]) => {
    const ctx = { ...controller, guests, seatNumbers };
    return controller.startBlockedReason.call(
      ctx as unknown as SeatNumbersSetupContext,
    );
  };

  it("names the game in the guest blockers, then asks for distinct numbers", () => {
    expect(controller.seatNumbers).toEqual([20, 19]);
    expect(reasonFor([], [20, 19])).toBe("Add a guest to play Castle.");
    expect(reasonFor([{}, {}], [20, 19])).toBe(
      "Castle is 1v1: keep one guest.",
    );
    expect(reasonFor([{}], [7, 7])).toBe("Pick different numbers.");
    expect(reasonFor([{}], [7, 8])).toBe("");
  });

  it("does nothing on start while blocked", async () => {
    const ctx = { canStart: () => false, $store: {} };
    await controller.start.call(ctx as unknown as SeatNumbersSetupContext);
    expect(sessionsApi.createSession).not.toHaveBeenCalled();
  });
});

describe("clampRoundCount", () => {
  it("clamps to whole rounds within the range and falls back on a non-number", () => {
    expect(clampRoundCount(2, 3, 12, 8)).toBe(3);
    expect(clampRoundCount(15, 3, 12, 8)).toBe(12);
    expect(clampRoundCount(6.9, 3, 12, 8)).toBe(6);
    expect(clampRoundCount("x", 3, 12, 8)).toBe(8);
    expect(clampRoundCount(Number.NaN, 3, 12, 8)).toBe(8);
  });
});
