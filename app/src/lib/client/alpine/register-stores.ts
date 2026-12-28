import type { Alpine } from "alpinejs";
import type { Persist } from "@alpinejs/persist";
import type { DeviceRecordsAccess } from "@lib/types";
import { activeSessionsStore } from "@stores/active-sessions.store";
import { authStore } from "@stores/auth.store";
import { boardInputStore } from "@stores/board-input.store";
import { checkoutAnswersStore } from "@stores/checkout-answers.store";
import { checkoutHintsStore } from "@stores/checkout-hints.store";
import { gameStore } from "@stores/game.store";
import { profileStore } from "@stores/profile.store";
import { replayStore } from "@stores/replay.store";
import { routineStatsStore } from "@stores/routine-stats.store";
import { settingsStore } from "@stores/settings.store";
import { statsVariationStore } from "@stores/stats-variation.store";
import { trainingSessionStore } from "@stores/training-session.store";
import { x01QualityStore } from "@stores/x01-quality.store";

/**
 * Drops the device records the server no longer lists as open. Only records
 * held when the fetch began are judged, so a game started while it was in
 * flight is kept.
 */
function syncDeviceRecords(Alpine: Alpine) {
  return () => {
    const game = Alpine.store("game") as ReturnType<typeof gameStore>;
    const held = Object.keys(game.records);
    return (listed: string[]) => {
      const open = new Set(listed);
      for (const id of held) if (!open.has(id)) game.drop(id);
    };
  };
}

function deviceRecords(Alpine: Alpine): DeviceRecordsAccess {
  const game = () => Alpine.store("game") as ReturnType<typeof gameStore>;
  return {
    records: () => game().records,
    drop: (sessionId) => game().drop(sessionId),
  };
}

export function registerStores(Alpine: Alpine) {
  Alpine.store("auth", authStore());
  Alpine.store("settings", settingsStore());
  Alpine.store("profile", profileStore());
  Alpine.store("routineStats", routineStatsStore());
  Alpine.store("replay", replayStore());
  Alpine.store("trainingSession", trainingSessionStore());
  Alpine.store(
    "activeSessions",
    activeSessionsStore(syncDeviceRecords(Alpine), deviceRecords(Alpine)),
  );
  Alpine.store("x01Quality", x01QualityStore());
  /**
   * Alpine's `$persist` getter returns a fresh persist() per access —
   * required so each store field gets its own `.as()` alias closure.
   */
  const persist = () => (Alpine as unknown as { $persist: Persist }).$persist;
  Alpine.store("game", gameStore(persist));
  Alpine.store("boardInput", boardInputStore(persist));
  Alpine.store("checkoutAnswers", checkoutAnswersStore(persist));
  Alpine.store("checkoutHints", checkoutHintsStore(persist));
  Alpine.store("statsVariation", statsVariationStore(persist));
}
