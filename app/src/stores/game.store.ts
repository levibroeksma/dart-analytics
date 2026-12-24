import type { PersistFactory } from "@alpinejs/persist";
import type { RulesetVersionKey, SeatFact, SessionModePair } from "@lib/types";
import {
  contextRowParts,
  sessionContextRow,
} from "@modules/game/session-context.module";
import type { EngineFacts, SessionContextRow } from "@modules/types";
import type { ConfigSnapshot, GameRecord, LegacyStorage } from "./types";

/**
 * D91: bumped to 2 — the fact-log shape replaced `RecordedTurn`, so v1 state
 * is discarded. Bumped to 3 — turns gained `participantRef` and the snapshot
 * gained `seats`, so a v2 fact log would upload as turns belonging to nobody.
 * Bumped to 4 — one record per open session instead of a single slot; a v3
 * slot is migrated, not discarded.
 */
const STORE_VERSION = 4;

/** The v3 slot's fields, each persisted under `game.<field>`. */
const LEGACY_VERSION = 3;

/** The per-session fields, read and written on the current record. */
type RecordField = Exclude<keyof GameRecord, "sessionId">;

/** What each per-session field reads as when no record is current. */
const EMPTY_FIELDS: { [K in RecordField]: GameRecord[K] } = {
  gameTypeKey: null,
  rulesetVersionKey: null,
  captureModeKey: null,
  inputModeKey: null,
  configSnapshot: null,
  templateRef: null,
  stages: [],
  turns: [],
  timerRemainingMs: null,
  timerStartedAt: null,
  timerExpired: false,
  timerExpiredAtVisit: null,
  timerPaused: false,
  idempotencyKey: null,
};

const RECORD_FIELDS = Object.keys(EMPTY_FIELDS) as RecordField[];

type Facade = { sessionId: string | null } & {
  [K in RecordField]: GameRecord[K];
};

type StoreState = {
  records: Record<string, GameRecord>;
  currentSessionId: string | null;
};

/** A fresh record for `sessionId`, every other field empty. */
function emptyRecord(sessionId: string): GameRecord {
  return { ...EMPTY_FIELDS, stages: [], turns: [], sessionId };
}

/** Parses one legacy key; a missing or corrupt value reads as undefined. */
function readLegacy(storage: LegacyStorage, field: string): unknown {
  try {
    const raw = storage.getItem(`game.${field}`);
    return raw === null ? undefined : JSON.parse(raw);
  } catch {
    return undefined;
  }
}

/**
 * The v3 slot as a record, or null when it held no session. Every legacy key
 * is removed either way, so the migration runs once.
 */
function migrateLegacySlot(storage: LegacyStorage): GameRecord | null {
  const sessionId = readLegacy(storage, "sessionId");
  const record =
    typeof sessionId === "string" && sessionId !== ""
      ? emptyRecord(sessionId)
      : null;
  for (const field of RECORD_FIELDS) {
    const value = readLegacy(storage, field);
    if (record && value !== undefined && value !== null) {
      (record as Record<string, unknown>)[field] = value;
    }
    storage.removeItem(`game.${field}`);
  }
  storage.removeItem("game.sessionId");
  return record;
}

/**
 * Get/set pairs for every per-session field over `records[currentSessionId]`,
 * so engines and play pages keep reading `$store.game.turns` and friends. A
 * write replaces the record object, so `$persist` sees it; with no current
 * record a write is a no-op. Writing `sessionId` re-keys the current record
 * (play-again adopts its new session this way).
 */
function facadeDescriptors(): PropertyDescriptorMap {
  const descriptors: PropertyDescriptorMap = {};
  for (const field of RECORD_FIELDS) {
    descriptors[field] = {
      enumerable: false,
      get(this: StoreState) {
        const record = this.currentSessionId
          ? this.records[this.currentSessionId]
          : undefined;
        return record ? record[field] : EMPTY_FIELDS[field];
      },
      set(this: StoreState, value: unknown) {
        const id = this.currentSessionId;
        const record = id ? this.records[id] : undefined;
        if (!id || !record) return;
        this.records = { ...this.records, [id]: { ...record, [field]: value } };
      },
    };
  }
  descriptors.sessionId = {
    enumerable: false,
    get(this: StoreState) {
      const id = this.currentSessionId;
      return id && this.records[id] ? id : null;
    },
    set(this: StoreState, next: string | null) {
      const id = this.currentSessionId;
      const record = id ? this.records[id] : undefined;
      if (!id || !record || !next || next === id) return;
      const { [id]: _replaced, ...rest } = this.records;
      this.records = { ...rest, [next]: { ...record, sessionId: next } };
      this.currentSessionId = next;
    },
  };
  return descriptors;
}

/**
 * Game-agnostic session state, one record per open session this device holds:
 * which ruleset is being
 * played, the snapshot of its configuration, and the engine's fact log. The
 * engine owns that log; this store only mirrors it, so `recordFacts` replaces
 * it wholesale rather than appending — the two can never drift.
 *
 * Every per-session field reads the current record (`currentSessionId`).
 * Setup and play select the record for their game type
 * (`reconcileActiveSession`), so starting a 121 no longer erases an open 501.
 *
 * D91: `_v` is compared against `STORE_VERSION` in `init()`. Alpine's
 * `$persist` fields are `Alpine.interceptor` placeholders until
 * `Alpine.store()` resolves them (`initInterceptors`, called before `init()` —
 * see `alpinejs/src/store.js`); reading `this._v` any earlier compares that
 * placeholder object and is never equal. A v3 slot is migrated into the first
 * record; any older version is discarded.
 *
 * @param persist - Must return a fresh Alpine `$persist` instance per call
 *   (D120). Reusing one `persist()` across fields collapses every `.as()` key
 *   onto the last alias (Alpine shares `alias` in the persist closure).
 * @param legacy - Where the v3 slot lives; `localStorage` in the browser.
 */
export function gameStore(
  persist: PersistFactory,
  legacy: LegacyStorage | null = globalThis.localStorage ?? null,
) {
  const store = {
    _v: persist()(STORE_VERSION).as("game._v"),
    records: persist()<Record<string, GameRecord>>({}).as("game.records"),
    currentSessionId: persist()<string | null>(null).as(
      "game.currentSessionId",
    ),
    /** In-flight flag for actions whose button lives outside the page's own
     * Alpine scope (e.g. the exit-modal Confirm button in ExitModal.astro,
     * rendered inside GameLayout's isolated x-data) and so can only reach
     * loading state via $store.game.loading, not a page-local variable. */
    loading: false,

    /**
     * The session's seats, read from the snapshot rather than persisted
     * separately, so `$store.game.seats` and the config the engine was built
     * from can never disagree.
     */
    get seats(): readonly SeatFact[] {
      return (this as unknown as Facade).configSnapshot?.seats ?? [];
    },

    /** Called by Alpine once this store's `$persist` fields have resolved. */
    init() {
      if (this._v === STORE_VERSION) return;
      const migrated =
        this._v === LEGACY_VERSION && legacy ? migrateLegacySlot(legacy) : null;
      this.records = migrated ? { [migrated.sessionId]: migrated } : {};
      this.currentSessionId = migrated?.sessionId ?? null;
      this.loading = false;
      this._v = STORE_VERSION;
    },

    /** This device's record for `gameTypeKey`, or null. */
    recordFor(gameTypeKey: string): GameRecord | null {
      return (
        Object.values(this.records).find(
          (record) => record.gameTypeKey === gameTypeKey,
        ) ?? null
      );
    },

    /** Whether this device holds a record for `sessionId`. */
    holds(sessionId: string): boolean {
      return sessionId in this.records;
    },

    /** Makes `sessionId`'s record current; false when there is none. */
    select(sessionId: string): boolean {
      if (!this.holds(sessionId)) return false;
      this.currentSessionId = sessionId;
      return true;
    },

    /** Forgets `sessionId`'s record; clears the current id when it was current. */
    drop(sessionId: string) {
      if (!this.holds(sessionId)) return;
      const { [sessionId]: _dropped, ...rest } = this.records;
      this.records = rest;
      if (this.currentSessionId === sessionId) this.currentSessionId = null;
    },

    /** Keeps only the records the server still lists as open. */
    dropExcept(sessionIds: readonly string[]) {
      const keep = new Set(sessionIds);
      for (const id of Object.keys(this.records)) {
        if (!keep.has(id)) this.drop(id);
      }
    },

    /**
     * Adds a record for a new session and makes it current. A record of the
     * same game type is replaced (one open session per game type); records of
     * other games are kept.
     */
    startSession(input: {
      gameTypeKey: string;
      rulesetVersionKey: RulesetVersionKey;
      sessionId: string;
      templateRef: string | null;
      configSnapshot: ConfigSnapshot;
      captureModeKey: string;
      inputModeKey: string;
    }) {
      const previous = this.recordFor(input.gameTypeKey);
      if (previous) this.drop(previous.sessionId);
      this.records = {
        ...this.records,
        [input.sessionId]: { ...emptyRecord(input.sessionId), ...input },
      };
      this.currentSessionId = input.sessionId;
    },

    /**
     * Adopts the mode pair the server holds for the ACTIVE session, so a resumed
     * session plays in the mode it was created with rather than whatever the
     * settings screen was last set to. A session that captures no darts holds
     * no pair, and NULL is adopted as-is — these fields are nullable and every
     * play-time consumer already reads them that way.
     */
    setSessionModes(modes: SessionModePair) {
      const facade = this as unknown as Facade;
      facade.captureModeKey = modes.captureModeKey;
      facade.inputModeKey = modes.inputModeKey;
    },

    /** Mirrors the engine's whole fact log; never appends to the previous one. */
    recordFacts(facts: EngineFacts) {
      const facade = this as unknown as Facade;
      facade.stages = [...facts.stages];
      facade.turns = [...facts.turns];
    },

    /**
     * The context row a mid-game sheet shows, folded from the stored fact log.
     * `expectedSessionId` guards a stale persisted log: when given, the fold
     * runs only for that session, else the fallback title or null.
     */
    contextRow(
      expectedSessionId?: string | null,
      fallbackTitle?: string | null,
    ): SessionContextRow | null {
      const facade = this as unknown as Facade;
      return sessionContextRow(
        {
          gameTypeKey: facade.gameTypeKey,
          sessionId: facade.sessionId,
          configSnapshot: facade.configSnapshot,
          facts: { stages: facade.stages, turns: facade.turns },
          timerExpired: facade.timerExpired ?? false,
        },
        { expectedSessionId, fallbackTitle },
      );
    },

    /** The row's left-hand parts, empty ones dropped; read by `InlayRow`. */
    contextRowParts(row: SessionContextRow | null): string[] {
      return contextRowParts(row);
    },

    /** Forgets the current record only; other open games stay resumable. */
    reset() {
      if (this.currentSessionId) this.drop(this.currentSessionId);
      this.currentSessionId = null;
      this.loading = false;
    },
  };
  Object.defineProperties(store, facadeDescriptors());
  return store as typeof store & Facade;
}
