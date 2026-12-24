import { describe, it, expect } from "vitest";
import type { Persist } from "@alpinejs/persist";
import { gameStore } from "@stores/game.store";
import type { EngineFacts } from "@modules/types";
import { shapeOf, sharedStateKeys } from "../support/factory-shape";

/**
 * Mirrors @alpinejs/persist: one persist() closure shares `alias` across .as()
 * calls; interceptors read alias when initialized (after all .as() calls).
 */
function createSharedAliasPersist() {
  let alias: string | undefined;
  const pendingInits: Array<() => string> = [];

  const persist = ((initial: unknown) => {
    pendingInits.push(() => alias ?? "");
    return {
      as(key: string) {
        alias = key;
        return initial;
      },
    };
  }) as Persist;

  return {
    persist,
    /** Simulate Alpine initializing interceptors after the store object is built */
    resolveAliases() {
      return pendingInits.map((fn) => fn());
    },
  };
}

function stubPersistFactory(): () => Persist {
  return () => ((initial: unknown) => ({ as: () => initial })) as Persist;
}

/**
 * Mirrors Alpine's rehydration: a field whose alias is present in localStorage
 * comes back with the stored value, everything else falls back to its default.
 */
function rehydratingPersistFactory(
  stored: Record<string, unknown>,
): () => Persist {
  return () =>
    ((initial: unknown) => ({
      as: (alias: string) => (alias in stored ? stored[alias] : initial),
    })) as Persist;
}

/** A Storage stand-in holding raw JSON strings under their keys. */
function memoryStorage(entries: Record<string, string>) {
  const map = new Map(Object.entries(entries));
  return {
    getItem: (key: string) => map.get(key) ?? null,
    removeItem: (key: string) => {
      map.delete(key);
    },
    keys: () => [...map.keys()],
  };
}

const SESSION_INPUT = {
  gameTypeKey: "SCORE_TRAINING",
  rulesetVersionKey: "SCORE_TRAINING_V1",
  sessionId: "s1",
  templateRef: "tpl-1",
  configSnapshot: {
    durationType: "ROUNDS",
    durationValue: 10,
    maxDartsPerTurn: 3,
    maxVisitScore: 180,
    seats: [
      {
        participantRef: "p1",
        displayName: "Levi",
        sideKey: "A",
        participantTypeKey: "PLAYER",
      },
    ],
  },
  captureModeKey: "RECREATIONAL",
  inputModeKey: "QUICK_SCORE",
} as const;

const RECORD = {
  ...SESSION_INPUT,
  stages: [],
  turns: [],
  timerRemainingMs: null,
  timerStartedAt: null,
  timerExpired: false,
  timerExpiredAtVisit: null,
  timerPaused: false,
  idempotencyKey: null,
};

const FACTS: EngineFacts = {
  stages: [
    {
      clientKey: "block-1",
      stageTypeKey: "EXERCISE_BLOCK",
      parentClientKey: null,
      sequence: 1,
    },
  ],
  turns: [
    {
      clientKey: "t1",
      stageClientKey: "block-1",
      participantRef: "participant-1",
      sequence: 1,
      completedAt: "2026-07-25T10:00:00.000Z",
      totalScore: 60,
      darts: [],
    },
  ],
};

describe("gameStore", () => {
  it("starts with an empty fact log and no session", () => {
    const store = gameStore(stubPersistFactory());
    expect(store.sessionId).toBeNull();
    expect(store.rulesetVersionKey).toBeNull();
    expect(store.templateRef).toBeNull();
    expect(store.stages).toEqual([]);
    expect(store.turns).toEqual([]);
  });

  it("stores the ruleset version alongside the config snapshot", () => {
    const store = gameStore(stubPersistFactory());
    store.startSession({ ...SESSION_INPUT });

    expect(store.gameTypeKey).toBe("SCORE_TRAINING");
    expect(store.rulesetVersionKey).toBe("SCORE_TRAINING_V1");
    expect(store.sessionId).toBe("s1");
    expect(store.seats[0].participantRef).toBe("p1");
    expect(store.templateRef).toBe("tpl-1");
    expect(store.configSnapshot).toEqual(SESSION_INPUT.configSnapshot);
    expect(store.turns).toEqual([]);
    expect(store.stages).toEqual([]);
  });

  it("startSession clears any fact log and upload state left by a prior session", () => {
    const store = gameStore(stubPersistFactory());
    store.startSession({ ...SESSION_INPUT, sessionId: "s0" });
    store.recordFacts(FACTS);
    store.idempotencyKey = "old-key";
    store.timerRemainingMs = 1000;
    store.timerStartedAt = "2026-07-25T09:00:00.000Z";
    store.timerExpired = true;
    store.timerPaused = true;

    store.startSession({ ...SESSION_INPUT });

    expect(store.stages).toEqual([]);
    expect(store.turns).toEqual([]);
    expect(store.idempotencyKey).toBeNull();
    expect(store.timerRemainingMs).toBeNull();
    expect(store.timerStartedAt).toBeNull();
    expect(store.timerExpired).toBe(false);
    expect(store.timerPaused).toBe(false);
  });

  it("recordFacts persists the engine's stages and turns", () => {
    const store = gameStore(stubPersistFactory());
    store.startSession({ ...SESSION_INPUT });
    store.recordFacts(FACTS);

    expect(store.stages).toEqual(FACTS.stages);
    expect(store.turns).toEqual(FACTS.turns);
  });

  it("replaces the fact log wholesale so engine and store cannot diverge", () => {
    const store = gameStore(stubPersistFactory());
    store.startSession({ ...SESSION_INPUT });
    store.recordFacts(FACTS);
    store.recordFacts({ stages: [], turns: [] });

    expect(store.turns).toEqual([]);
    expect(store.stages).toEqual([]);
  });

  it("detaches the recorded log from the engine's arrays", () => {
    const store = gameStore(stubPersistFactory());
    const facts: EngineFacts = {
      stages: [...FACTS.stages],
      turns: [...FACTS.turns],
    };
    store.startSession({ ...SESSION_INPUT });
    store.recordFacts(facts);

    facts.turns.push(FACTS.turns[0]);

    expect(store.turns).toHaveLength(1);
  });

  it("clears every field on reset", () => {
    const store = gameStore(stubPersistFactory());
    store.startSession({ ...SESSION_INPUT });
    store.recordFacts(FACTS);
    store.idempotencyKey = "key";
    store.timerRemainingMs = 5000;
    store.timerStartedAt = "2026-07-25T09:00:00.000Z";
    store.timerExpired = true;
    store.timerPaused = true;

    store.reset();

    expect(store.gameTypeKey).toBeNull();
    expect(store.sessionId).toBeNull();
    expect(store.rulesetVersionKey).toBeNull();
    expect(store.seats).toEqual([]);
    expect(store.templateRef).toBeNull();
    expect(store.configSnapshot).toBeNull();
    expect(store.stages).toEqual([]);
    expect(store.turns).toEqual([]);
    expect(store.timerRemainingMs).toBeNull();
    expect(store.timerStartedAt).toBeNull();
    expect(store.timerExpired).toBe(false);
    expect(store.timerPaused).toBe(false);
    expect(store.idempotencyKey).toBeNull();
  });

  it("defaults loading to false and clears it on reset", () => {
    const store = gameStore(stubPersistFactory());
    expect(store.loading).toBe(false);
    store.loading = true;
    store.reset();
    expect(store.loading).toBe(false);
  });

  describe("D91 store version", () => {
    /**
     * Real Alpine resolves every `$persist` field before calling `init()`;
     * at factory time `_v` is still an interceptor, so the version check
     * must not run eagerly.
     */
    it("does not touch persisted state until init() runs", () => {
      const store = gameStore(
        rehydratingPersistFactory({
          "game._v": 1,
          "game.records": { S1: { ...RECORD, sessionId: "S1" } },
          "game.currentSessionId": "S1",
        }),
        null,
      );

      expect(store.sessionId).toBe("S1");
      expect(store._v).toBe(1);
    });

    it("discards state written by a version older than the v3 slot", () => {
      const legacy = memoryStorage({ "game.sessionId": '"stale"' });
      const store = gameStore(
        rehydratingPersistFactory({ "game._v": 2 }),
        legacy,
      );

      store.init();

      expect(store.records).toEqual({});
      expect(store.sessionId).toBeNull();
      expect(store.turns).toEqual([]);
      expect(store._v).toBe(4);
    });

    it("migrates a v3 slot into the first record, keeping its turns", () => {
      const legacy = memoryStorage({
        "game.sessionId": '"S9"',
        "game.gameTypeKey": '"SCORE_TRAINING"',
        "game.rulesetVersionKey": '"SCORE_TRAINING_V1"',
        "game.configSnapshot": JSON.stringify(SESSION_INPUT.configSnapshot),
        "game.stages": JSON.stringify(FACTS.stages),
        "game.turns": JSON.stringify(FACTS.turns),
        "game.timerPaused": "true",
        "game.idempotencyKey": '"key-1"',
      });
      const store = gameStore(
        rehydratingPersistFactory({ "game._v": 3 }),
        legacy,
      );

      store.init();

      expect(store.currentSessionId).toBe("S9");
      expect(store.records.S9.turns).toEqual(FACTS.turns);
      expect(store.records.S9.stages).toEqual(FACTS.stages);
      expect(store.gameTypeKey).toBe("SCORE_TRAINING");
      expect(store.timerPaused).toBe(true);
      expect(store.idempotencyKey).toBe("key-1");
      expect(store._v).toBe(4);
      expect(legacy.keys()).toEqual([]);
    });

    it("migrates an empty v3 slot to no records", () => {
      const legacy = memoryStorage({ "game.sessionId": "null" });
      const store = gameStore(
        rehydratingPersistFactory({ "game._v": 3 }),
        legacy,
      );

      store.init();

      expect(store.records).toEqual({});
      expect(store.currentSessionId).toBeNull();
      expect(legacy.keys()).toEqual([]);
    });

    it("starts empty when the v3 slot holds corrupt JSON", () => {
      const legacy = memoryStorage({
        "game.sessionId": '"S9"',
        "game.turns": "{not json",
      });
      const store = gameStore(
        rehydratingPersistFactory({ "game._v": 3 }),
        legacy,
      );

      expect(() => store.init()).not.toThrow();
      expect(store.records.S9.turns).toEqual([]);
      expect(legacy.keys()).toEqual([]);
    });

    it("rehydrates state written by the current version untouched", () => {
      const store = gameStore(
        rehydratingPersistFactory({
          "game._v": 4,
          "game.records": {
            S1: { ...RECORD, sessionId: "S1", turns: FACTS.turns },
          },
          "game.currentSessionId": "S1",
        }),
        null,
      );

      store.init();

      expect(store.sessionId).toBe("S1");
      expect(store.turns).toEqual(FACTS.turns);
    });
  });

  it("regression: reusing one Alpine persist() collapses every .as() key to the last one", () => {
    const { persist, resolveAliases } = createSharedAliasPersist();
    persist([]).as("game.turns");
    persist(null).as("game.idempotencyKey");
    expect(resolveAliases()).toEqual([
      "game.idempotencyKey",
      "game.idempotencyKey",
    ]);
  });

  it("obtains a fresh persist() per field so .as() keys stay isolated", () => {
    let factoryCalls = 0;
    const aliasesAtInit: string[] = [];
    const pendingInits: Array<() => void> = [];

    const factory = () => {
      factoryCalls++;
      let alias: string | undefined;
      return ((initial: unknown) => {
        pendingInits.push(() => {
          aliasesAtInit.push(alias ?? "");
        });
        return {
          as(key: string) {
            alias = key;
            return initial;
          },
        };
      }) as Persist;
    };

    gameStore(factory, null);
    for (const init of pendingInits) init();

    expect(factoryCalls).toBe(3);
    expect(aliasesAtInit).toEqual([
      "game._v",
      "game.records",
      "game.currentSessionId",
    ]);
  });
});

describe("one record per open session", () => {
  const CRICKET = {
    ...SESSION_INPUT,
    gameTypeKey: "CRICKET",
    rulesetVersionKey: "CRICKET_V1",
    sessionId: "S2",
  } as const;

  function storeWith501() {
    const store = gameStore(stubPersistFactory(), null);
    store.startSession({ ...SESSION_INPUT, sessionId: "S1" });
    store.recordFacts({
      stages: FACTS.stages,
      turns: [FACTS.turns[0], { ...FACTS.turns[0], clientKey: "t2" }],
    });
    return store;
  }

  it("starting a second game keeps the first", () => {
    const store = storeWith501();
    store.startSession({ ...CRICKET });

    expect(store.holds("S1")).toBe(true);
    expect(store.holds("S2")).toBe(true);
    expect(store.records.S1.turns).toHaveLength(2);
    expect(store.sessionId).toBe("S2");
  });

  it("fields read the current record", () => {
    const store = storeWith501();
    store.startSession({ ...CRICKET });

    expect(store.select("S1")).toBe(true);
    expect(store.turns).toHaveLength(2);
    expect(store.select("S2")).toBe(true);
    expect(store.turns).toHaveLength(0);
    expect(store.select("nope")).toBe(false);
    expect(store.sessionId).toBe("S2");
  });

  it("a same game type replaces only its own record", () => {
    const store = storeWith501();
    store.startSession({ ...CRICKET });
    store.startSession({ ...SESSION_INPUT, sessionId: "S3" });

    expect(store.holds("S1")).toBe(false);
    expect(store.holds("S2")).toBe(true);
    expect(store.recordFor("SCORE_TRAINING")?.sessionId).toBe("S3");
  });

  it("reset drops only the current record", () => {
    const store = storeWith501();
    store.startSession({ ...CRICKET });
    store.reset();

    expect(store.holds("S2")).toBe(false);
    expect(store.holds("S1")).toBe(true);
    expect(store.sessionId).toBeNull();
  });

  it("setters with no current record are no-ops", () => {
    const store = storeWith501();
    store.reset();
    store.idempotencyKey = "k";
    store.turns = [];

    expect(Object.keys(store.records)).toEqual([]);
    expect(store.idempotencyKey).toBeNull();
  });

  it("writing sessionId re-keys the current record", () => {
    const store = storeWith501();
    store.sessionId = "S5";

    expect(store.holds("S1")).toBe(false);
    expect(store.records.S5.turns).toHaveLength(2);
    expect(store.currentSessionId).toBe("S5");
  });

  it("dropExcept keeps only listed sessions", () => {
    const store = storeWith501();
    store.startSession({ ...CRICKET });
    store.dropExcept(["S1"]);

    expect(Object.keys(store.records)).toEqual(["S1"]);
    expect(store.currentSessionId).toBeNull();
  });
});

describe("setSessionModes", () => {
  it("adopts the server's capture/input pair", () => {
    const store = gameStore(stubPersistFactory());
    store.startSession({ ...SESSION_INPUT });
    store.setSessionModes({
      captureModeKey: "ANALYTICS",
      inputModeKey: "VISUAL_BOARD",
    });
    expect(store.captureModeKey).toBe("ANALYTICS");
    expect(store.inputModeKey).toBe("VISUAL_BOARD");
  });

  it("adopts a null pair from a session that captures no darts", () => {
    const store = gameStore(stubPersistFactory());
    store.startSession({ ...SESSION_INPUT });
    store.setSessionModes({
      captureModeKey: "ANALYTICS",
      inputModeKey: "VISUAL_BOARD",
    });
    store.setSessionModes({ captureModeKey: null, inputModeKey: null });
    expect(store.captureModeKey).toBeNull();
    expect(store.inputModeKey).toBeNull();
  });

  it("contextRow folds the stored log", () => {
    const store = gameStore(stubPersistFactory());
    store.startSession({ ...SESSION_INPUT });
    store.recordFacts({
      stages: FACTS.stages,
      turns: [{ ...FACTS.turns[0], participantRef: "p1" }],
    });

    expect(store.contextRow()).toEqual({
      title: "Score training",
      stage: null,
      round: "Round 2 of 10",
      value: "60",
    });
  });

  it("contextRow with a different expected session returns the fallback title only", () => {
    const store = gameStore(stubPersistFactory());
    store.startSession({ ...SESSION_INPUT });
    store.recordFacts(FACTS);

    expect(store.contextRow("other", "Score training")).toEqual({
      title: "Score training",
      stage: null,
      round: null,
      value: null,
    });
    expect(store.contextRow("other")).toBeNull();
  });

  it("contextRowParts delegates and drops nulls", () => {
    const store = gameStore(stubPersistFactory());

    expect(
      store.contextRowParts({
        title: "501",
        stage: null,
        round: "Round 3",
        value: "141",
      }),
    ).toEqual(["501", "Round 3"]);
    expect(store.contextRowParts(null)).toEqual([]);
  });
});

describe("gameStore shape", () => {
  it("keeps its keys, in order", () => {
    expect(shapeOf(gameStore(stubPersistFactory()))).toMatchSnapshot();
  });

  it("shares no per-instance state between two instances", () => {
    expect(
      sharedStateKeys(
        gameStore(stubPersistFactory()),
        gameStore(stubPersistFactory()),
      ),
    ).toMatchInlineSnapshot(`[]`);
  });
});

describe("game.store module", () => {
  it("exports only the store factory; the v3 migration stays private", async () => {
    expect(Object.keys(await import("@stores/game.store"))).toEqual([
      "gameStore",
    ]);
  });
});
