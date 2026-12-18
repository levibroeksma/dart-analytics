import { describe, it, expect, vi, beforeEach } from "vitest";
import { createSetupSession } from "@lib/game/setup-session";
import type { SetupSessionContext } from "@lib/types";
import * as sessionsApi from "@client/api/sessions";
import * as recovery from "@lib/game/session-recovery";
import { singleSlotRecords } from "../../support/single-slot-records";

vi.mock("@client/api/sessions");
vi.mock("@lib/game/session-recovery");

describe("createSetupSession", () => {
  let store: SetupSessionContext["$store"];

  beforeEach(() => {
    vi.clearAllMocks();
    store = {
      game: {
        ...singleSlotRecords(),
        sessionId: "local-id",
        reset: vi.fn(),
        startSession: vi.fn(),
      },
      settings: { captureModeKey: "RECREATIONAL", inputModeKey: "QUICK_SCORE" },
    };
  });

  function create(): SetupSessionContext {
    return {
      ...createSetupSession({
        gameTypeKey: "TEST",
        playHref: "/games/test/play",
      }),
      $store: store,
    } as SetupSessionContext;
  }

  it("lists its state first, then the starter, active-session and leave methods, in a fixed order", () => {
    expect(
      Object.keys(createSetupSession({ gameTypeKey: "TEST", playHref: "/p" })),
    ).toEqual([
      "loading",
      "error",
      "activeSession",
      "activeSessionLocal",
      "showActiveSessionModal",
      "loadingReconciliation",
      "guests",
      "showAddGuestModal",
      "newGuestName",
      "bot",
      "showOpponentChooser",
      "pendingBotLevel",
      "showBotLevelPicker",
      "starterOpen",
      "starterIndex",
      "beginStart",
      "resolveStarter",
      "cancelStarter",
      "starterOptions",
      "reconcile",
      "retryReconciliation",
      "continueSession",
      "leaveSetup",
      "abandonSession",
      "removeGuest",
      "removeBot",
    ]);
  });

  it("returns fresh state per call", () => {
    const a = create();
    const b = create();
    a.guests.push({ displayName: "Sam" });
    a.bot = { level: 3 };
    expect(b.guests).toEqual([]);
    expect(b.bot).toBeNull();
  });

  it("starts idle", () => {
    const s = create();
    expect(s.loading).toBe(false);
    expect(s.error).toBe("");
    expect(s.activeSession).toBeNull();
    expect(s.showActiveSessionModal).toBe(false);
    expect(s.loadingReconciliation).toBe(false);
    expect(s).not.toHaveProperty("reconciliationFailed");
  });

  describe("reconcile", () => {
    it("passes the game key and the store's records to recovery", async () => {
      vi.mocked(recovery.reconcileActiveSession).mockResolvedValue({
        action: "no_active",
      } as any);
      const s = create();
      const active = [{ sessionId: "x" } as any];
      await s.reconcile(active);
      expect(recovery.reconcileActiveSession).toHaveBeenCalledWith(
        "TEST",
        active,
        store.game,
      );
    });

    it("shows the modal on match", async () => {
      const active = { sessionId: "x" } as any;
      vi.mocked(recovery.reconcileActiveSession).mockResolvedValue({
        action: "match",
        activeSession: active,
      } as any);
      const s = create();
      await s.reconcile([active]);
      expect(s.activeSession).toBe(active);
      expect(s.activeSessionLocal).toBe(true);
      expect(s.showActiveSessionModal).toBe(true);
    });

    it("shows the modal for a session held elsewhere, marked not local", async () => {
      const active = { sessionId: "srv-id" } as any;
      vi.mocked(recovery.reconcileActiveSession).mockResolvedValue({
        action: "elsewhere",
        activeSession: active,
      } as any);
      const s = create();
      await s.reconcile([active]);
      expect(s.activeSession).toBe(active);
      expect(s.activeSessionLocal).toBe(false);
      expect(s.showActiveSessionModal).toBe(true);
      expect(sessionsApi.completeSession).not.toHaveBeenCalled();
    });

    describe("an open session of this game with no dart thrown here", () => {
      const active = {
        sessionId: "local-id",
        isRoutineStep: false,
      } as any;

      beforeEach(() => {
        vi.mocked(recovery.reconcileActiveSession).mockResolvedValue({
          action: "match",
          activeSession: active,
        } as any);
      });

      function withTurns(count: number) {
        store.game.records = {
          "local-id": {
            sessionId: "local-id",
            rulesetVersionKey: null,
            configSnapshot: null,
            stages: [],
            turns: Array.from({ length: count }, () => ({}) as any),
          },
        };
        store.game.drop = vi.fn();
      }

      it("is abandoned and dropped without the modal", async () => {
        withTurns(0);
        vi.mocked(sessionsApi.completeSession).mockResolvedValue({} as any);
        const s = create();
        await s.reconcile([active]);
        expect(sessionsApi.completeSession).toHaveBeenCalledWith(
          "local-id",
          "ABANDONED",
        );
        expect(store.game.drop).toHaveBeenCalledWith("local-id");
        expect(s.showActiveSessionModal).toBe(false);
      });

      it("asks as before when it has turns here", async () => {
        withTurns(1);
        const s = create();
        await s.reconcile([active]);
        expect(sessionsApi.completeSession).not.toHaveBeenCalled();
        expect(s.showActiveSessionModal).toBe(true);
        expect(s.activeSessionLocal).toBe(true);
      });

      it("asks as before and keeps the record when the abandon fails", async () => {
        withTurns(0);
        vi.mocked(sessionsApi.completeSession).mockRejectedValue(
          new Error("offline"),
        );
        const s = create();
        await s.reconcile([active]);
        expect(store.game.drop).not.toHaveBeenCalled();
        expect(s.showActiveSessionModal).toBe(true);
        expect(s.activeSession).toBe(active);
      });
    });

    it("closes the modal on no_active", async () => {
      vi.mocked(recovery.reconcileActiveSession).mockResolvedValue({
        action: "no_active",
      } as any);
      const s = create();
      s.showActiveSessionModal = true;
      await s.reconcile([]);
      expect(s.showActiveSessionModal).toBe(false);
    });
  });

  describe("retryReconciliation", () => {
    it("refetches, reconciles and clears loading", async () => {
      vi.mocked(sessionsApi.fetchActiveSessions).mockResolvedValue([]);
      vi.mocked(recovery.reconcileActiveSession).mockResolvedValue({
        action: "no_active",
      } as any);
      const s = create();
      const pending = s.retryReconciliation();
      expect(s.loadingReconciliation).toBe(true);
      await pending;
      expect(s.loadingReconciliation).toBe(false);
      expect(sessionsApi.fetchActiveSessions).toHaveBeenCalledTimes(1);
    });

    it("clears loading when the fetch throws", async () => {
      vi.mocked(sessionsApi.fetchActiveSessions).mockRejectedValue(
        new Error("offline"),
      );
      const s = create();
      await expect(s.retryReconciliation()).rejects.toThrow("offline");
      expect(s.loadingReconciliation).toBe(false);
    });
  });

  describe("continueSession", () => {
    it("hides the modal and navigates to playHref", () => {
      const loc = { href: "/games/test/setup" };
      vi.stubGlobal("location", loc);
      const s = create();
      s.showActiveSessionModal = true;
      s.continueSession();
      expect(s.showActiveSessionModal).toBe(false);
      expect(loc.href).toBe("/games/test/play");
    });
  });

  describe("leaveSetup", () => {
    it("navigates to the games list without ending the session", () => {
      const loc = { href: "/games/test/setup" };
      vi.stubGlobal("location", loc);
      const s = create();
      s.showActiveSessionModal = true;
      s.leaveSetup();
      expect(loc.href).toBe("/games");
      expect(sessionsApi.completeSession).not.toHaveBeenCalled();
    });
  });

  describe("abandonSession", () => {
    it("completes as ABANDONED, resets the store and clears the session", async () => {
      vi.mocked(sessionsApi.completeSession).mockResolvedValue({} as any);
      const s = create();
      s.activeSession = { sessionId: "srv-id" } as any;
      s.activeSessionLocal = true;
      s.showActiveSessionModal = true;
      await s.abandonSession();
      expect(sessionsApi.completeSession).toHaveBeenCalledWith(
        "srv-id",
        "ABANDONED",
      );
      expect(store.game.reset).toHaveBeenCalled();
      expect(s.showActiveSessionModal).toBe(false);
      expect(s.activeSession).toBeNull();
      expect(s.loading).toBe(false);
    });

    it("leaves the store alone when the abandoned session was held elsewhere", async () => {
      vi.mocked(sessionsApi.completeSession).mockResolvedValue({} as any);
      const s = create();
      s.activeSession = { sessionId: "srv-id" } as any;
      s.activeSessionLocal = false;
      s.showActiveSessionModal = true;
      await s.abandonSession();
      expect(sessionsApi.completeSession).toHaveBeenCalledWith(
        "srv-id",
        "ABANDONED",
      );
      expect(store.game.reset).not.toHaveBeenCalled();
      expect(s.showActiveSessionModal).toBe(false);
      expect(s.activeSession).toBeNull();
    });

    it("sets an error and keeps the session when completion fails", async () => {
      vi.mocked(sessionsApi.completeSession).mockRejectedValue(new Error("x"));
      const s = create();
      s.activeSession = { sessionId: "srv-id" } as any;
      s.showActiveSessionModal = true;
      await s.abandonSession();
      expect(s.error).toBe("Could not abandon session. Try again.");
      expect(s.activeSession).not.toBeNull();
      expect(s.showActiveSessionModal).toBe(true);
      expect(s.loading).toBe(false);
    });

    it("is a no-op without an active session", async () => {
      const s = create();
      await s.abandonSession();
      expect(sessionsApi.completeSession).not.toHaveBeenCalled();
    });

    it("is a no-op while loading", async () => {
      const s = create();
      s.activeSession = { sessionId: "srv-id" } as any;
      s.loading = true;
      await s.abandonSession();
      expect(sessionsApi.completeSession).not.toHaveBeenCalled();
    });
  });

  it("removeGuest drops the guest at the index", () => {
    const s = create();
    s.guests.push({ displayName: "A" }, { displayName: "B" });
    s.removeGuest(0);
    expect(s.guests).toEqual([{ displayName: "B" }]);
  });

  it("removeBot clears the bot", () => {
    const s = create();
    s.bot = { level: 2 };
    s.removeBot();
    expect(s.bot).toBeNull();
  });
});

describe("createSetupSession starter step", () => {
  function create(start = vi.fn()) {
    return {
      ...createSetupSession({ gameTypeKey: "TEST", playHref: "/p" }),
      $store: {
        game: { sessionId: null, reset: vi.fn(), startSession: vi.fn() },
        settings: {
          captureModeKey: "RECREATIONAL",
          inputModeKey: "QUICK_SCORE",
        },
        profile: { displayName: "Levi" },
      },
      start,
    } as unknown as SetupSessionContext & { start: ReturnType<typeof vi.fn> };
  }

  it("beginStart starts straight away when solo", () => {
    const s = create();
    s.beginStart();
    expect(s.start).toHaveBeenCalled();
    expect(s.starterOpen).toBe(false);
  });

  it("beginStart opens the step with an opponent", () => {
    const s = create();
    s.bot = { level: 5 };
    s.beginStart();
    expect(s.start).not.toHaveBeenCalled();
    expect(s.starterOpen).toBe(true);
  });

  it("resolving the step records the starter and starts", () => {
    const s = create();
    s.guests = [{ displayName: "Rosa" }];
    s.beginStart();
    s.resolveStarter(1);
    expect(s.starterIndex).toBe(1);
    expect(s.starterOpen).toBe(false);
    expect(s.start).toHaveBeenCalled();
  });

  it("cancelling closes the step without starting", () => {
    const s = create();
    s.bot = { level: 5 };
    s.beginStart();
    s.cancelStarter();
    expect(s.starterOpen).toBe(false);
    expect(s.start).not.toHaveBeenCalled();
  });

  it("names the sides player first, then the guest or Dartbot", () => {
    const s = create();
    s.guests = [{ displayName: "Rosa" }];
    expect(s.starterOptions().sides()).toEqual(["Levi", "Rosa"]);
    expect(s.starterOptions().opponentIsBot()).toBe(false);
    s.guests = [];
    s.bot = { level: 5 };
    expect(s.starterOptions().sides()).toEqual(["Levi", "Dartbot"]);
    expect(s.starterOptions().opponentIsBot()).toBe(true);
  });

  it("falls back to You before the profile loads", () => {
    const s = create();
    (
      s.$store as unknown as { profile: { displayName: string } }
    ).profile.displayName = "";
    s.bot = { level: 5 };
    expect(s.starterOptions().sides()[0]).toBe("You");
  });
});
