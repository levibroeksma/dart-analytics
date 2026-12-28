import { EMPTY_LINE, valueCell } from "@lib/stats/replay-presenters/shared";
import { dartExerciseKindOf } from "@lib/stats/section-registry";
import {
  STEP_METRIC_SPECS,
  stepMetrics,
} from "@modules/stats/step-metrics.module";
import type { ReplayPresenter, ReplayStep } from "@lib/types";
import type { DartExerciseKind, EngineFacts } from "@modules/types";

/** No facts to fold: every dart exercise kind's per-turn headline and darts count read off `state` alone (`stepMetrics`'s `numberField` reads), never off `facts` -- only Switching's own "hits" key uses `facts`, and a turn cell never shows it (session() does, over the real facts). */
const NO_FACTS: EngineFacts = { stages: [], turns: [] };

/** Turns a `stepMetrics` key into the label its cell shows ("bestChain" -> "Best Chain"). */
function metricLabel(key: string): string {
  const spaced = key.replace(/([A-Z])/g, " $1");
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

/**
 * The metrics key that counts darts thrown, one entry per dart exercise
 * kind (named explicitly rather than derived from whether `"darts"`
 * happens to be a key of the kind's own spec, so a future kind
 * naming it something else besides `"darts"`/`"throws"` fails this
 * `Record`'s own exhaustiveness check at compile time instead of silently
 * reading `undefined`). Bull Up's own attempts are still one dart each,
 * hence `"throws"`.
 */
const DARTS_METRIC_KEY: Record<DartExerciseKind, string> = {
  "SWITCHING:STANDARD": "darts",
  "SWITCHING:CHAIN": "darts",
  DOUBLE_PATTERN: "darts",
  TARGET_SCORING: "darts",
  SCORE_THRESHOLD: "darts",
  BULLSEYE_CHECKOUT: "darts",
  BULL_UP: "throws",
  CHECKOUT_SEQUENCE: "darts",
  RANDOM_CHECKOUT: "darts",
  HIT_COUNT: "darts",
  SWITCHBLADE: "darts",
  DOUBLES_LOCK: "darts",
  HALVE_IT: "darts",
  DOUBLES_SNAKES_LADDERS: "darts",
  VISIT_PATH: "darts",
  DOUBLES_COUNTDOWN: "darts",
  MARKS_TO_CLOSE: "darts",
  BULL_RUN: "darts",
  CHECKOUT_PYRAMID: "darts",
  SETUP_FINISH: "darts",
  HALVING_DOUBLES: "darts",
  CHECKOUT_TIERS: "darts",
  JDC_CHALLENGE: "darts",
  CLOSE_SEQUENCE: "darts",
  EXACT_TOTAL: "darts",
  CRICKET_NUMBERS: "darts",
  DOUBLE_DOWN: "darts",
  RANDOM_TARGETS: "darts",
};

/** One dart exercise kind's `EngineFacts`, rebuilt from its own replayed turns -- real facts, unlike the per-turn cell's `NO_FACTS` shortcut, since the session line's "hits" (Switching) must be the true count. */
function stepFactsOf(steps: readonly ReplayStep[]): EngineFacts {
  return { stages: [], turns: steps.map((step) => step.turn) };
}

/**
 * One dart exercise kind's replay presenter (D372 decision 11),
 * shared across all nine kinds rather than written per kind: a turn cell
 * shows the running headline and darts thrown, both read straight off
 * `state` after that turn (`stepMetrics` over `NO_FACTS` -- correct because
 * neither field depends on `facts`); the session line shows every one of
 * `stepMetrics`' final metrics, `facts` rebuilt from the real replayed
 * turns so Switching's "hits" is the true count.
 */
function buildStepPresenter(kind: DartExerciseKind): ReplayPresenter {
  const spec = STEP_METRIC_SPECS[kind];
  const dartsKey = DARTS_METRIC_KEY[kind];
  return {
    turn({ after }) {
      const metrics = stepMetrics(kind, after, NO_FACTS);
      return [
        valueCell(metricLabel(spec.headline), metrics[spec.headline] ?? "—"),
        valueCell(metricLabel(dartsKey), metrics[dartsKey]),
      ];
    },
    session(steps) {
      const last = steps.at(-1);
      if (!last) return EMPTY_LINE;
      const metrics = stepMetrics(kind, last.after, stepFactsOf(steps));
      const participantId = last.turn.participantRef;
      return {
        entries: Object.keys(spec.metrics)
          .filter((key) => metrics[key] !== undefined)
          .map((key) => ({
            participantId,
            label: metricLabel(key),
            value: String(metrics[key]),
          })),
        curves: [],
      };
    },
  };
}

/**
 * Each dart exercise kind's replay presenter (D372 decision 11),
 * built once from `STEP_METRIC_SPECS` and `stepMetrics` rather than nine
 * hand-written copies.
 */
export const STEP_REPLAY_PRESENTERS: Record<DartExerciseKind, ReplayPresenter> =
  Object.fromEntries(
    (Object.keys(STEP_METRIC_SPECS) as DartExerciseKind[]).map((kind) => [
      kind,
      buildStepPresenter(kind),
    ]),
  ) as Record<DartExerciseKind, ReplayPresenter>;

/**
 * One non-game session's step presenter, resolved from the session's own
 * exercise type and ruleset version keys (`dartExerciseKindOf`) rather than
 * from a bare type key — a kind is composite wherever one exercise type
 * ships rulesets with different metrics. `null` for a session whose kind
 * this client does not know, which is a degrade (the replay renders without
 * a presenter line), never a throw: a legacy session stored under a key
 * this build has since retired must still open.
 */
export function stepReplayPresenter(session: {
  exerciseTypeKey: string;
  exerciseRulesetVersionKey: string | null;
}): ReplayPresenter | null {
  const kind = dartExerciseKindOf(session);
  return kind === null ? null : STEP_REPLAY_PRESENTERS[kind];
}
