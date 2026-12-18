// @vitest-environment jsdom
import { describe, it, expect, beforeAll } from "vitest";
import Alpine from "alpinejs";
import persist, { type Persist } from "@alpinejs/persist";
import { gameStore } from "@stores/game.store";

/**
 * The façade under real Alpine: `$persist` resolves the three persisted
 * fields, the getters stay getters, and every record write lands in
 * localStorage under `game.records`.
 */
describe("gameStore under Alpine", () => {
  beforeAll(() => {
    localStorage.clear();
    localStorage.setItem("game._v", "3");
    localStorage.setItem("game.sessionId", '"S9"');
    localStorage.setItem("game.gameTypeKey", '"X01"');
    localStorage.setItem("game.turns", "[]");
    Alpine.plugin(persist);
    Alpine.store(
      "game",
      gameStore(() => (Alpine as unknown as { $persist: Persist }).$persist),
    );
  });

  type Store = ReturnType<typeof gameStore>;
  const store = () => Alpine.store("game") as Store;

  it("migrates the v3 slot on registration", () => {
    expect(store().sessionId).toBe("S9");
    expect(store().gameTypeKey).toBe("X01");
    expect(localStorage.getItem("game.sessionId")).toBeNull();
  });

  it("persists a field write on the current record", async () => {
    store().idempotencyKey = "k1";
    await Alpine.nextTick();
    const records = JSON.parse(localStorage.getItem("game.records") ?? "{}");
    expect(records.S9.idempotencyKey).toBe("k1");
    expect(
      JSON.parse(localStorage.getItem("game.currentSessionId") ?? "null"),
    ).toBe("S9");
  });

  it("keeps the first record when another game starts", async () => {
    store().startSession({
      gameTypeKey: "CRICKET",
      rulesetVersionKey: "CRICKET_V1",
      sessionId: "S2",
      templateRef: null,
      configSnapshot: { seats: [] } as never,
      captureModeKey: "RECREATIONAL",
      inputModeKey: "QUICK_SCORE",
    });
    await Alpine.nextTick();
    const records = JSON.parse(localStorage.getItem("game.records") ?? "{}");
    expect(Object.keys(records).sort()).toEqual(["S2", "S9"]);
    expect(store().sessionId).toBe("S2");
  });
});
