import { configGroupKey } from "@lib/stats/config-group";
import { bestRunOf } from "@modules/game/singles-training.engine.module";
import { bucketFor, closeBuckets } from "./series.module";
import type { SeriesBucket } from "@lib/types";
import type {
  DoublesTrainingSeatState,
  SeatFoldStep,
  SessionSteps,
  SinglesTrainingSeatState,
  TrainingResultMetrics,
} from "@modules/types";

/**
 * `training-result`'s grouping fields (#738), mirroring `section-registry.ts`'s
 * `configSensitive` for this section. Doubles Training has neither
 * `difficulty` nor `scoring_mode`, so both render empty for it and its
 * groups split on ruleset version. `groupFieldsFor` adds the fields only one
 * ruleset version has.
 */
const CONFIG_SENSITIVE = [
  "ruleset_version_key",
  "difficulty",
  "scoring_mode",
] as const;

/**
 * Fields only one ruleset version groups on: Doubles Training V2's Hard and
 * Challenge runs must not blend, nor V3's timed sessions of different lengths,
 * nor Singles Training's 20- and 21-target runs from V4 on. Every other group
 * key keeps the shape clients already hold in their
 * cache.
 */
const VERSION_FIELDS: Readonly<Record<string, readonly string[]>> = {
  DOUBLES_TRAINING_V2: ["mode"],
  DOUBLES_TRAINING_V3: ["mode", "duration_value"],
  SINGLES_V4: ["target_set"],
  SINGLES_V5: ["target_set"],
};

/** The grouping fields of one session. */
function groupFieldsFor(rulesetVersionKey: string): readonly string[] {
  return [...CONFIG_SENSITIVE, ...(VERSION_FIELDS[rulesetVersionKey] ?? [])];
}

type BucketAccumulator = {
  end: string;
  metrics: TrainingResultMetrics;
  sampleSize: number;
};

/**
 * One session's headline, read off the fold's last step (#738): the seat's
 * running `totalPoints` for Singles Training (its best run when timed), the number of different
 * targets hit for Doubles Training, where Challenge can hit one target twice,
 * and every hit of a timed Doubles session, whose targets repeat by design.
 * `null` for a session with no steps or any other game — never a guessed zero.
 */
function headlineOf(session: SessionSteps<unknown>): number | null {
  const last = session.steps.at(-1);
  if (!last) return null;
  if (session.rulesetVersionKey.startsWith("SINGLES_")) {
    return bestRunOf((last as SeatFoldStep<SinglesTrainingSeatState>).after);
  }
  if (session.rulesetVersionKey.startsWith("DOUBLES_TRAINING_")) {
    const { outcomes } = (last as SeatFoldStep<DoublesTrainingSeatState>).after;
    const hits = outcomes.filter((outcome) => outcome.hit);
    return session.rulesetVersionKey === "DOUBLES_TRAINING_V3"
      ? hits.length
      : new Set(hits.map((outcome) => outcome.targetIndex)).size;
  }
  return null;
}

/**
 * Folds Singles and Doubles Training sessions into `training-result` buckets
 * (#738), grouped per config so Hard/Extreme or Accuracy runs never blend
 * with plain ones. `sampleSize` is the number of sessions folded; a bucket
 * with none is not emitted.
 */
export function trainingResultBuckets(
  sessions: readonly SessionSteps<unknown>[],
  ctx: { to: string; now: Date },
): SeriesBucket<TrainingResultMetrics>[] {
  const buckets = new Map<string, BucketAccumulator>();

  for (const session of sessions) {
    const headline = headlineOf(session);
    if (headline === null) continue;

    const bucket = bucketFor(buckets, session, () => ({}));

    const groupKey = configGroupKey(
      groupFieldsFor(session.rulesetVersionKey),
      session,
    );
    const group = bucket.metrics[groupKey] ?? {
      sessions: 0,
      total: 0,
      best: headline,
    };
    group.sessions += 1;
    group.total += headline;
    group.best = Math.max(group.best, headline);
    bucket.metrics[groupKey] = group;
    bucket.sampleSize += 1;
  }

  return closeBuckets(buckets, ctx);
}
