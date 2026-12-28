import { describe, it, expect, vi } from "vitest";
import type { Alpine } from "alpinejs";
import type { Persist } from "@alpinejs/persist";
import { registerStores } from "@lib/client/alpine/register-stores";

function fakeAlpine(): { alpine: Alpine; stores: Record<string, unknown> } {
  const stores: Record<string, unknown> = {};
  const persist = ((initial: unknown) => ({ as: () => initial })) as Persist;
  const alpine = {
    store: vi.fn((name: string, value?: unknown) => {
      if (value === undefined) return stores[name];
      stores[name] = value;
    }),
    $persist: persist,
  } as unknown as Alpine;

  return { alpine, stores };
}

describe("registerStores", () => {
  it("registers every store, including checkoutHints defaulted to enabled", () => {
    const { alpine, stores } = fakeAlpine();

    registerStores(alpine);

    expect(Object.keys(stores)).toEqual([
      "auth",
      "settings",
      "profile",
      "routineStats",
      "replay",
      "trainingSession",
      "activeSessions",
      "x01Quality",
      "game",
      "boardInput",
      "checkoutAnswers",
      "checkoutHints",
      "statsVariation",
    ]);
    expect(stores.checkoutHints).toEqual({ enabled: true });
    expect((stores.statsVariation as { value: number }).value).toBe(501);
  });
});

describe("registerStores device-record sync", () => {
  it("drops records held when the fetch began that the server no longer lists", async () => {
    vi.doMock("@client/api/sessions", async (importOriginal) => ({
      ...(await importOriginal<object>()),
      fetchActiveSessions: vi.fn(async () => [{ sessionId: "kept" }]),
    }));
    vi.resetModules();
    const { registerStores: register } =
      await import("@lib/client/alpine/register-stores");
    const { alpine, stores } = fakeAlpine();
    register(alpine);
    const game = stores.game as {
      records: Record<string, unknown>;
      startSession(input: Record<string, unknown>): void;
    };
    const start = (sessionId: string, gameTypeKey: string) =>
      game.startSession({
        sessionId,
        gameTypeKey,
        rulesetVersionKey: "X",
        templateRef: null,
        configSnapshot: { seats: [] },
        captureModeKey: "RECREATIONAL",
        inputModeKey: "QUICK_SCORE",
      });
    start("kept", "A");
    start("closed", "B");
    const activeSessions = stores.activeSessions as { load(): Promise<void> };

    const loading = activeSessions.load();
    start("started-meanwhile", "C");
    await loading;

    expect(Object.keys(game.records).sort()).toEqual([
      "kept",
      "started-meanwhile",
    ]);
    vi.doUnmock("@client/api/sessions");
  });

  it("abandons and drops an empty record older than 12 hours", async () => {
    const completeSession = vi.fn(async () => ({}));
    vi.doMock("@client/api/sessions", async (importOriginal) => ({
      ...(await importOriginal<object>()),
      fetchActiveSessions: vi.fn(async () => [
        {
          sessionId: "empty",
          isRoutineStep: false,
          startedAt: "2020-01-01T00:00:00.000Z",
        },
      ]),
      completeSession,
    }));
    vi.resetModules();
    const { registerStores: register } =
      await import("@lib/client/alpine/register-stores");
    const { alpine, stores } = fakeAlpine();
    register(alpine);
    const game = stores.game as {
      records: Record<string, unknown>;
      startSession(input: Record<string, unknown>): void;
    };
    game.startSession({
      sessionId: "empty",
      gameTypeKey: "A",
      rulesetVersionKey: "X",
      templateRef: null,
      configSnapshot: { seats: [] },
      captureModeKey: "RECREATIONAL",
      inputModeKey: "QUICK_SCORE",
    });
    const activeSessions = stores.activeSessions as {
      sessions: unknown[];
      load(): Promise<void>;
    };

    await activeSessions.load();

    expect(completeSession).toHaveBeenCalledWith("empty", "ABANDONED");
    expect(game.records).toEqual({});
    expect(activeSessions.sessions).toEqual([]);
    vi.doUnmock("@client/api/sessions");
  });
});
