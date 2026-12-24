import type { StageFact, TurnFact } from "@modules/types";
import type {
  Bobs27Snapshot,
  RulesetVersionKey,
  DoublesTrainingSnapshot,
  FiveOhOneSnapshot,
  ScoreTrainingSnapshot,
  Seated,
  SinglesSnapshot,
} from "@lib/types";

/**
 * Any ruleset's camelCase client snapshot, as persisted by `game.store.ts`,
 * plus the seats playing it.
 */
export type ConfigSnapshot = Seated<
  | ScoreTrainingSnapshot
  | Bobs27Snapshot
  | SinglesSnapshot
  | DoublesTrainingSnapshot
  | FiveOhOneSnapshot
>;

/**
 * One open session this device holds: everything the `game` store needs to
 * resume it. The store keeps one per open session, keyed by session id, and at
 * most one per game type (the server's `uq_sessions_single_active`).
 */
export type GameRecord = {
  sessionId: string;
  gameTypeKey: string | null;
  rulesetVersionKey: RulesetVersionKey | null;
  captureModeKey: string | null;
  inputModeKey: string | null;
  configSnapshot: ConfigSnapshot | null;
  templateRef: string | null;
  stages: StageFact[];
  turns: TurnFact[];
  timerRemainingMs: number | null;
  timerStartedAt: string | null;
  timerExpired: boolean;
  timerExpiredAtVisit: number | null;
  timerPaused: boolean;
  idempotencyKey: string | null;
};

/** Where the `game` store's v3 slot is read from and removed: `localStorage` in the browser. */
export type LegacyStorage = Pick<Storage, "getItem" | "removeItem">;
