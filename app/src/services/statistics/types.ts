import type { getDb } from "@db/client";
import type {
  AimKey,
  Bucket,
  ContextFilter,
  GameTypeKey,
  IntentZoneKey,
  SeriesBucket,
} from "@lib/types";
import type { RoutineStepScope } from "@modules/types";

export type StatisticsDb = ReturnType<typeof getDb>;

/**
 * Everything a section's `load` might need, resolved once by `getGameSection`
 * before dispatch. Each `load` reads only the fields its reader takes.
 */
export type SectionContext = {
  playerId: string;
  gameTypeKey: GameTypeKey;
  from: string;
  to: string;
  bucket: Bucket;
  tz: string | undefined;
  statuses: string[];
  context: ContextFilter;
  target: { number: number; zone: IntentZoneKey } | null;
  /** The validated `target` on an `intent-inferred` game, kept as its key since `target` cannot hold a wire; `null` on every other game or when no target was sent. */
  inferredAim: AimKey | null;
  /** Narrows every reader this context feeds to one GAME routine step's own sessions; `undefined` for a standalone game page. */
  routineStep?: RoutineStepScope;
  /** The 501 starting score every reader this context feeds is narrowed to; `undefined` on every other game and for a routine step. */
  variation?: number;
};

/** A section's shape function's context: the shared `{ to, now }` plus what the two non-bucketable, un-keyed sections need. */
export type ShapeContext = {
  from: string;
  to: string;
  now: Date;
  target: AimKey | null;
};

/**
 * What a section's `load` resolves to: its rows, plus how many sessions a
 * fold could not replay (phase-4 decision 4) — set only by a `server`
 * section built on `stepsLoad`, and threaded straight into the response by
 * `getGameSection`. Absent for every `sql`-site section, matching the
 * `skippedSessions` field's optional zod schema.
 */
export type SectionLoadResult = {
  rows: readonly unknown[];
  skippedSessions?: number;
};

export type SectionHandler = {
  load: (db: StatisticsDb, ctx: SectionContext) => Promise<SectionLoadResult>;
  shape: (
    rows: readonly unknown[],
    ctx: ShapeContext,
  ) => SeriesBucket<unknown>[];
};
