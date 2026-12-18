import { describe, it, expect, vi, beforeEach } from "vitest";
import { reconcileActiveSession } from "@lib/game/session-recovery";
import type { SessionActiveData } from "@client/api/sessions";
import * as api from "@client/api/sessions";

vi.mock("@client/api/sessions");

function activeSession(
  sessionId: string,
  gameTypeKey = "SCORE_TRAINING",
): SessionActiveData {
  return {
    sessionId,
    gameTypeKey,
    gameTypeName: "Score Training",
    captureModeKey: "RECREATIONAL",
    inputModeKey: "QUICK_SCORE",
    rulesetVersionKey: "SCORE_TRAINING_V1",
    isRoutineStep: false,
    progress: null,
    startedAt: "2026-07-17T10:00:00Z",
  };
}

/**
 * A training step session (`startTrainingStep`'s non-game path, D277/D281):
 * no game type, and for Warm-Up no capture pair or ruleset version either.
 * Visible in `v_active_sessions` since the read model stopped inner-joining
 * `game_types`, so every game's reconciliation now has to step over it.
 */
function nonGameSession(sessionId: string): SessionActiveData {
  return {
    sessionId,
    gameTypeKey: null,
    gameTypeName: null,
    captureModeKey: null,
    inputModeKey: null,
    rulesetVersionKey: null,
    isRoutineStep: false,
    progress: null,
    startedAt: "2026-09-16T10:00:00Z",
  };
}

/**
 * A device store holding `records` (session id → game type). `select` and
 * `drop` act on the map, so a test reads the outcome from `held()` and
 * `current`.
 */
function deviceStore(
  records: Record<string, string>,
  current: string | null = null,
) {
  const map = new Map(Object.entries(records));
  const store = {
    current,
    held: () => [...map.keys()],
    recordFor: (gameTypeKey: string) => {
      const hit = [...map].find(([, type]) => type === gameTypeKey);
      return hit ? { sessionId: hit[0] } : null;
    },
    select: (sessionId: string) => {
      if (!map.has(sessionId)) return false;
      store.current = sessionId;
      return true;
    },
    drop: (sessionId: string) => {
      map.delete(sessionId);
      if (store.current === sessionId) store.current = null;
    },
  };
  return store;
}

describe("reconcileActiveSession", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns "match" and selects the record when this device holds the server session', async () => {
    const store = deviceStore({ "match-id": "SCORE_TRAINING" });
    const server = [activeSession("match-id")];

    const result = await reconcileActiveSession(
      "SCORE_TRAINING",
      server,
      store,
    );

    expect(result).toEqual({ action: "match", activeSession: server[0] });
    expect(store.current).toBe("match-id");
    expect(store.held()).toEqual(["match-id"]);
  });

  it("selects this game's record even when another game's record is current", async () => {
    const store = deviceStore(
      { S1: "FIVE_OH_ONE", S2: "ONE_TWENTY_ONE" },
      "S2",
    );
    const server = [
      activeSession("S1", "FIVE_OH_ONE"),
      activeSession("S2", "ONE_TWENTY_ONE"),
    ];

    const result = await reconcileActiveSession("FIVE_OH_ONE", server, store);

    expect(result.action).toBe("match");
    expect(store.current).toBe("S1");
    expect(store.held()).toEqual(["S1", "S2"]);
  });

  it('returns "elsewhere" when this device holds another session of the game, never abandoning or touching records', async () => {
    const store = deviceStore(
      { "different-local-id": "SCORE_TRAINING" },
      "different-local-id",
    );
    const server = [activeSession("server-id")];

    const result = await reconcileActiveSession(
      "SCORE_TRAINING",
      server,
      store,
    );

    expect(api.completeSession).not.toHaveBeenCalled();
    expect(store.held()).toEqual(["different-local-id"]);
    expect(result).toEqual({ action: "elsewhere", activeSession: server[0] });
  });

  it('returns "elsewhere" for a server session when this device holds only other games', async () => {
    const store = deviceStore({ S2: "ONE_TWENTY_ONE" }, "S2");
    const server = [activeSession("server-id")];

    const result = await reconcileActiveSession(
      "SCORE_TRAINING",
      server,
      store,
    );

    expect(api.completeSession).not.toHaveBeenCalled();
    expect(store.held()).toEqual(["S2"]);
    expect(store.current).toBe("S2");
    expect(result).toEqual({ action: "elsewhere", activeSession: server[0] });
  });

  it('drops this game\'s record and returns "no_active" when the server holds none', async () => {
    const store = deviceStore({
      "stale-id": "SCORE_TRAINING",
      S2: "FIVE_OH_ONE",
    });

    const result = await reconcileActiveSession("SCORE_TRAINING", [], store);

    expect(store.held()).toEqual(["S2"]);
    expect(result).toEqual({ action: "no_active", activeSession: null });
  });

  it('keeps another game\'s record and returns "no_active"', async () => {
    const store = deviceStore(
      { "other-game-id": "FIVE_OH_ONE" },
      "other-game-id",
    );

    const result = await reconcileActiveSession("SCORE_TRAINING", [], store);

    expect(store.held()).toEqual(["other-game-id"]);
    expect(store.current).toBe("other-game-id");
    expect(result).toEqual({ action: "no_active", activeSession: null });
  });

  it('returns "no_active" with no store change when both are empty', async () => {
    const store = deviceStore({});

    const result = await reconcileActiveSession("SCORE_TRAINING", [], store);

    expect(store.held()).toEqual([]);
    expect(result).toEqual({ action: "no_active", activeSession: null });
  });

  it("filters on the caller's game type rather than a hardcoded one", async () => {
    const store = deviceStore({ "bobs-id": "BOBS27" });
    const server = [activeSession("bobs-id", "BOBS27")];

    const result = await reconcileActiveSession("BOBS27", server, store);

    expect(result).toEqual({ action: "match", activeSession: server[0] });
    expect(store.current).toBe("bobs-id");
  });

  it("ignores an ACTIVE session belonging to another game entirely", async () => {
    const store = deviceStore({});
    const server = [activeSession("other-game-id", "BOBS27")];

    const result = await reconcileActiveSession(
      "SCORE_TRAINING",
      server,
      store,
    );

    expect(api.completeSession).not.toHaveBeenCalled();
    expect(result).toEqual({ action: "no_active", activeSession: null });
  });

  it("picks this game's ACTIVE session out of a list holding several games", async () => {
    const store = deviceStore({ "score-id": "SCORE_TRAINING" });
    const server = [
      activeSession("bobs-id", "BOBS27"),
      activeSession("score-id"),
    ];

    const result = await reconcileActiveSession(
      "SCORE_TRAINING",
      server,
      store,
    );

    expect(result).toEqual({ action: "match", activeSession: server[1] });
  });

  it("never matches or auto-abandons a training step session with no game type", async () => {
    const store = deviceStore({});
    const server = [nonGameSession("training-step-id")];

    const result = await reconcileActiveSession(
      "SCORE_TRAINING",
      server,
      store,
    );

    expect(api.completeSession).not.toHaveBeenCalled();
    expect(result).toEqual({ action: "no_active", activeSession: null });
  });

  it("still finds this game's session when a training step session is in the list", async () => {
    const store = deviceStore({ "score-id": "SCORE_TRAINING" });
    const server = [
      nonGameSession("training-step-id"),
      activeSession("score-id"),
    ];

    const result = await reconcileActiveSession(
      "SCORE_TRAINING",
      server,
      store,
    );

    expect(result).toEqual({ action: "match", activeSession: server[1] });
  });
});
