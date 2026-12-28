import type { RoutineStepSummary } from "@modules/types";

/**
 * Which `StepAdapter` a resolved step maps to. The seeded exercise
 * kinds are fixed strings; a GAME step's key is templated on its pinned
 * game ruleset version, since each routine-eligible game gets its own
 * adapter (`ROUTINE_GAME_STEPS`, `services/routines/game-step.ts`).
 * `SWITCHING_CHAIN` is the one exercise key that is not an exercise type
 * key: Switching's Chain config is a second ruleset version of the
 * `SWITCHING` type, so `stepAdapterKey()` resolves it off the step's
 * exercise ruleset version instead.
 */
export type StepAdapterKey =
  | "WARM_UP"
  | "SWITCHING"
  | "SWITCHING_CHAIN"
  | "DOUBLE_PATTERN"
  | "TARGET_SCORING"
  | "SCORE_THRESHOLD"
  | "BULLSEYE_CHECKOUT"
  | "BULL_UP"
  | "CHECKOUT_SEQUENCE"
  | "RANDOM_CHECKOUT"
  | "HIT_COUNT"
  | "SWITCHBLADE"
  | "DOUBLES_LOCK"
  | "HALVE_IT"
  | "DOUBLES_SNAKES_LADDERS"
  | "VISIT_PATH"
  | "DOUBLES_COUNTDOWN"
  | "MARKS_TO_CLOSE"
  | "BULL_RUN"
  | "CHECKOUT_PYRAMID"
  | "SETUP_FINISH"
  | "HALVING_DOUBLES"
  | "CHECKOUT_TIERS"
  | "JDC_CHALLENGE"
  | "CLOSE_SEQUENCE"
  | "EXACT_TOTAL"
  | "CRICKET_NUMBERS"
  | "DOUBLE_DOWN"
  | "RANDOM_TARGETS"
  | `GAME:${string}`;

/** The play page's own `x-if` switch — one template block per panel. A game step's panel is its adapter key. */
export type StepPanel =
  | "warm-up"
  | "switching"
  | "switching-chain"
  | "double-pattern"
  | "target-scoring"
  | "score-threshold"
  | "bullseye-checkout"
  | "bull-up"
  | "checkout-sequence"
  | "random-checkout"
  | "hit-count"
  | "switchblade"
  | "doubles-lock"
  | "halve-it"
  | "doubles-snakes-ladders"
  | "visit-path"
  | "doubles-countdown"
  | "marks-to-close"
  | "bull-run"
  | "checkout-pyramid"
  | "setup-finish"
  | "halving-doubles"
  | "checkout-tiers"
  | "jdc-challenge"
  | "close-sequence"
  | "exact-total"
  | "cricket-numbers"
  | "double-down"
  | "random-targets"
  | `GAME:${string}`;

/** What a game step reports for the routine summary; its step key is the adapter's. */
export type GameStepResult = Omit<RoutineStepSummary, "stepKey">;

/** The keys a stored step or session carries that name the adapter it plays through. */
export type StoredStepKeys = {
  exerciseTypeKey: string;
  exerciseRulesetVersionKey: string | null;
  rulesetVersionKey: string | null;
};
