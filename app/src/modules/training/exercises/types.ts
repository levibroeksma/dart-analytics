import type { HitCountTarget } from "@lib/types";
import type {
  BoardTarget,
  DartZoneKey,
  PassTrackExt,
  TrackTarget,
} from "@modules/types";

/**
 * Warm-Up state, derived on every `state()` call. It carries no elapsed time:
 * an `ExerciseEngine` is deterministic with respect to its inputs,
 * configuration and ruleset (09-Training/01-Routines.md §9), so the clock lives in
 * the caller and transitions arrive as `advance()` calls.
 */
export type WarmUpState = {
  phaseIndex: number;
  phaseName: string;
  targets: readonly number[];
  phaseDurationSeconds: number;
  phaseCount: number;
  status: "IN_PROGRESS" | "COMPLETE";
};

/**
 * Switching state, derived on every `state()` call by replaying `facts()`
 * (`foldSwitchingState`) — nothing here is held as mutable engine state.
 * `targetIndex` is the position in `config.targets` the *next* dart scores
 * against; `currentTargetNumber` is that same target's board number, so a
 * caller never has to index into its own copy of the config to render it.
 */
export type SwitchingState = {
  currentTargetNumber: number;
  targetIndex: number;
  totalPoints: number;
  dartsThrown: number;
  status: "IN_PROGRESS" | "COMPLETE";
};

/**
 * Double Pattern state, derived on every `state()` call by replaying
 * `facts()` (`foldDoublePatternState`), exactly like `SwitchingState`.
 * `patternIndex`/`targetWithinPattern` locate the *next* dart inside
 * `config.patterns`; `currentDoubleNumber` is that double's own board
 * number, e.g. `20` for `D20`.
 */
export type DoublePatternState = {
  patternIndex: number;
  targetWithinPattern: number;
  currentDoubleNumber: number;
  totalPoints: number;
  dartsThrown: number;
  status: "IN_PROGRESS" | "COMPLETE";
};

/**
 * Target Scoring state, derived on every `state()` call by replaying
 * `facts()` (`foldTargetScoringState`), exactly like `SwitchingState`.
 * `targetIndex`/`currentTargetNumber` locate the target the *next* dart is
 * thrown at. `bestChain` and `bestChainByTarget` include the live chain, so
 * a chain cut by the timer still counts; `markToBeat` is the best *finished*
 * chain on the current target this run — `null` until one exists.
 */
export type TargetScoringState = {
  currentTargetNumber: number;
  targetIndex: number;
  currentChain: number;
  bestChain: number;
  markToBeat: number | null;
  bestChainByTarget: { targetNumber: number; bestChain: number }[];
  hits: number;
  dartsThrown: number;
  status: "IN_PROGRESS" | "COMPLETE";
};

/**
 * Switching Chain state, derived by replaying `facts()`
 * (`foldSwitchingChainState`). `targetIndex`/`currentTargetNumber` locate
 * the target the *next* dart is thrown at. `bestChain` includes the live
 * chain; `markToBeat` is the best chain ended by a miss this run — `null`
 * until one exists. `completedSequences` counts hits on the last target,
 * i.e. full passes through the sequence.
 */
export type SwitchingChainState = {
  currentTargetNumber: number;
  targetIndex: number;
  currentChain: number;
  bestChain: number;
  markToBeat: number | null;
  completedSequences: number;
  hits: number;
  dartsThrown: number;
  status: "IN_PROGRESS" | "COMPLETE";
};

/**
 * Score Threshold ("65 or More") state, derived by replaying `facts()`
 * (`foldScoreThresholdState`). A visit is judged once its third dart lands:
 * `visits` counts judged visits, `beats` those reaching `threshold`, and
 * `lastVisitTotal` is the latest judged total — `null` until one exists.
 * `currentVisitTotal`/`dartsInVisit` describe the visit still open.
 */
export type ScoreThresholdState = {
  threshold: number;
  beats: number;
  visits: number;
  lastVisitTotal: number | null;
  currentVisitTotal: number;
  dartsInVisit: number;
  dartsThrown: number;
  status: "IN_PROGRESS" | "COMPLETE";
};

/**
 * Bullseye Checkout ("Bullseye Checkouts") state, derived by replaying
 * `facts()` (`foldBullseyeCheckoutState`). A visit is judged once its third
 * dart lands: `visits` counts judged visits, `checkouts` those whose setup
 * darts total `startScore − 50` and whose third dart hit the inner bull.
 * `lastVisitCheckout` is `null` until a visit is judged. `currentLeft` is
 * `startScore` minus the open visit's darts — negative once the setup
 * overshoots.
 */
export type BullseyeCheckoutState = {
  startScore: number;
  checkouts: number;
  visits: number;
  lastVisitCheckout: boolean | null;
  currentLeft: number;
  dartsInVisit: number;
  dartsThrown: number;
  status: "IN_PROGRESS" | "COMPLETE";
};

/**
 * Visit Path ("170 Practice") state, derived by replaying `facts()`
 * (`foldVisitPathState`). Every visit is one attempt at the fixed path and is
 * judged on its third dart: `checkouts` counts attempts with all three darts
 * on their own target, `twoOfThree` those with at least two. The treble and
 * bull counts cover judged attempts only. `lastAttempt` is the last judged
 * attempt's darts on target (0–3), `null` before the first; `slotHits` is the
 * open visit's darts so far, on target or not.
 */
export type VisitPathState = Record<
  | "attempts"
  | "checkouts"
  | "twoOfThree"
  | "trebleHits"
  | "trebleDarts"
  | "bullseyes"
  | "bullDarts"
  | "dartsInVisit"
  | "dartsThrown",
  number
> & {
  lastAttempt: number | null;
  slotHits: boolean[];
  status: "IN_PROGRESS" | "COMPLETE";
};

/**
 * Doubles Countdown ("420") state, derived by replaying `facts()`
 * (`foldDoublesCountdownState`). `remaining` starts at 420 and drops by each
 * hit's board score, so it can go below zero; `rounds` counts the rounds
 * played (21 once finished), `finishes` is 1 once round 21 closes.
 */
export type DoublesCountdownState = Record<
  "targetIndex" | "remaining" | "rounds" | "finishes" | "hits" | "dartsThrown",
  number
> & {
  currentTarget: BoardTarget;
  status: "IN_PROGRESS" | "COMPLETE";
};

/**
 * Marks to Close ("A1 Routine") state, derived by replaying `facts()`
 * (`foldMarksToCloseState`). `round` is the round in play (the finishing
 * round once `finishes` is 1); `marks` sums `marksPerTarget`, each capped at
 * five; `visitHits` and `dartsInVisit` describe the open visit.
 */
export type MarksToCloseState = Record<
  | "targetIndex"
  | "round"
  | "visits"
  | "marks"
  | "closed"
  | "finishes"
  | "hits"
  | "dartsThrown"
  | "dartsInVisit"
  | "visitHits",
  number
> & {
  marksPerTarget: number[];
  status: "IN_PROGRESS" | "COMPLETE";
};

/**
 * Bull Run ("Bullseye 500") state, derived by replaying `facts()`
 * (`foldBullRunState`). `total` is the board score since the last miss,
 * `bestTotal` the highest it stood (the live total included), `resets` the
 * misses that wiped a total above 0, and `hits` darts in either bull.
 */
export type BullRunState = Record<
  | "total"
  | "bestTotal"
  | "resets"
  | "finishes"
  | "hits"
  | "bullseyes"
  | "dartsThrown",
  number
> & {
  status: "IN_PROGRESS" | "COMPLETE";
};

/**
 * The counters every run of one-visit checkout attempts shares
 * (`checkoutRunExercise`). `finishes` is 1 once the run ended on its own.
 */
export type CheckoutRunState = Record<
  "attempts" | "finishes" | "dartsInVisit" | "dartsThrown",
  number
> & {
  status: "IN_PROGRESS" | "COMPLETE";
};

/**
 * Checkout Pyramid ("Finishing Pyramid") state, derived by replaying
 * `facts()` (`foldCheckoutPyramidState`). `level` is the score the current
 * attempt starts from and `remaining` the open visit's walked score.
 * `highestLevel` is the highest level checked out, 0 before the first.
 * `attempts` counts judged attempts only.
 */
export type CheckoutPyramidState = CheckoutRunState &
  Record<"level" | "remaining" | "highestLevel" | "checkouts", number>;

/**
 * Setup Finish ("Frustration") state, derived by replaying `facts()`
 * (`foldSetupFinishState`). `targetIndex` is the double in play,
 * `pathLength` the number of targets the run clears and
 * `setupTotal` the board score of the open visit's darts. `attempts` counts
 * judged visits, `setups` those whose first two darts made 80, and `cleared`
 * the targets hit after a setup.
 */
export type SetupFinishState = CheckoutRunState &
  Record<
    "targetIndex" | "pathLength" | "setupTotal" | "setups" | "cleared",
    number
  >;

/**
 * A one-visit checkout run that also keeps exercise points: `targetIndex` is
 * the listed target, `remaining` what is left of it, `points` the total and
 * `lastPoints` what the last judged target added to it.
 */
type CheckoutPointsRunState = CheckoutRunState &
  Record<"targetIndex" | "remaining" | "points" | "checkouts", number> & {
    lastPoints: number | null;
  };

/**
 * Halving Doubles state, derived by replaying `facts()`
 * (`foldHalvingDoublesState`). The double in play is half of `remaining`;
 * `points` can be negative.
 */
export type HalvingDoublesState = CheckoutPointsRunState;

/**
 * Checkout Tiers ("Hubbe") state, derived by replaying `facts()`
 * (`foldCheckoutTiersState`). `targetIndex` counts the outshots up from 101.
 */
export type CheckoutTiersState = CheckoutPointsRunState;

/** How an Exact Total attempt ended: on the total, over it, or short after its last dart. */
type ExactTotalResult = "SUCCESS" | "OVER" | "UNDER";

/** Exact Total's Checkout extras: the last judged attempt and the darts of the successful ones. */
export type ExactTotalExt = {
  lastAttempt: ExactTotalResult | null;
  successDarts: number;
};

/**
 * Exact Total ("Nine Dart Century") state, derived by replaying `facts()`
 * (`foldExactTotalState`). `total` is the open attempt's board score and
 * `remaining` what is left to 100; `attemptDart` counts the open attempt's
 * darts. `attempts` counts judged attempts only.
 */
export type ExactTotalState = CheckoutRunState &
  ExactTotalExt &
  Record<"total" | "remaining" | "attemptDart" | "successes", number>;

/** Double Down's Checkout extras: the last judged try, and the failed tries on the outshot in play. */
export type DoubleDownExt = {
  lastAttempt: RandomCheckoutState["lastAttempt"];
  failedTries: number;
};

/**
 * Double Down state, derived by replaying `facts()` (`foldDoubleDownState`).
 * `outshot` is the drawn score in play, `remaining` the open visit's walked
 * score and `currentTry` counts the tries at it from 1. `attempts` counts
 * judged tries only.
 */
export type DoubleDownState = CheckoutRunState &
  Pick<DoubleDownExt, "lastAttempt"> &
  Record<"outshot" | "remaining" | "checkouts" | "currentTry", number>;

/** Cricket Numbers' Track extras: laps, darts on target, and marks on the number in play. */
export type CricketNumbersTrackExt = PassTrackExt &
  Record<"hits" | "targetMarks", number>;

/**
 * Cricket Numbers state, derived by replaying `facts()`
 * (`foldCricketNumbersState`). `marks` counts only marks that closed or are
 * closing a number; `closed` sums every lap and `laps` counts finished ones.
 */
export type CricketNumbersState = Record<
  | "targetIndex"
  | "targetMarks"
  | "marks"
  | "closed"
  | "laps"
  | "hits"
  | "dartsThrown",
  number
> & {
  status: "IN_PROGRESS" | "COMPLETE";
};

/** A Random Targets target: one bed of the board, the outer bull its own bed. */
export type RandomTarget = Exclude<
  TrackTarget,
  { kind: "NUMBER" | "ANY_DOUBLE" | "ANY_TREBLE" }
>;

/** The kinds of bed Random Targets rates apart; both bulls are one. */
export type RandomTargetBed = "single" | "double" | "treble" | "bull";

/** Random Targets' Track extras: hits and darts per kind of bed, darts on the target's number, visits of three hits. */
export type RandomTargetsTrackExt = Record<
  `${RandomTargetBed}${"Hits" | "Darts"}` | "rightNumbers" | "perfectVisits",
  number
>;

/**
 * Random Targets state, derived by replaying `facts()`
 * (`foldRandomTargetsState`). `targets` are the drawn beds of the visit in
 * play and `targetIndex` (0 to 2) the one the next dart goes at.
 */
export type RandomTargetsState = RandomTargetsTrackExt &
  Record<"targetIndex" | "hits" | "dartsThrown", number> & {
    targets: readonly RandomTarget[];
    status: "IN_PROGRESS" | "COMPLETE";
  };

/** The JDC Challenge's three parts: Shanghai 10 to 15, the doubles, Shanghai 15 to 20. */
export type JdcChallengePart = "lowNumbers" | "doubles" | "highNumbers";

/** A JDC Challenge run's counters: points per part, Shanghais, and darts at the doubles. */
type JdcChallengeCounts = Record<
  JdcChallengePart | "shanghais" | "doublesHit" | "doublesThrown",
  number
>;

/** JDC Challenge's Track extras: its counters and the open visit's hit zones. */
export type JdcChallengeTrackExt = JdcChallengeCounts & {
  zones: (DartZoneKey | null)[];
};

/**
 * JDC Challenge state, derived by replaying `facts()`
 * (`foldJdcChallengeState`). `total` sums the parts, Shanghai bonuses
 * included; `targetIndex` is `currentTarget`'s place in the run's targets.
 */
export type JdcChallengeState = JdcChallengeCounts &
  Record<"total" | "targetIndex" | "finishes" | "dartsThrown", number> & {
    currentTarget: BoardTarget;
    status: "IN_PROGRESS" | "COMPLETE";
  };

/**
 * Mikko's Megatrain's Track extras: hits in the run, whether the last dart
 * hit, and `carried`, a last-dart hit the next visit's first dart can complete.
 */
export type CloseSequenceTrackExt = {
  hits: number;
  carried: boolean;
  lastDartHit: boolean;
};

/**
 * Mikko's Megatrain state, derived by replaying `facts()`
 * (`foldCloseSequenceState`). `targetHits` counts the hits towards closing
 * `currentTarget`, a carried one included, and stops at two.
 */
export type CloseSequenceState = Record<
  "targetIndex" | "targetHits" | "closed" | "hits" | "finishes" | "dartsThrown",
  number
> & {
  currentTarget: BoardTarget;
  status: "IN_PROGRESS" | "COMPLETE";
};

/** One throw's outcome in Bull Up Practice. */
export type BullUpTier = "BULLSEYE" | "OUTER_BULL" | "MISS";

/**
 * Bull Up ("Bull Up Practice") state, derived by replaying `facts()`
 * (`foldBullUpState`). Every throw is one dart and is judged when it lands:
 * `bulls` counts bullseyes and outer bulls together. `lastTier` is `null`
 * before the first throw. Rates are derived at display, not held here.
 */
export type BullUpState = {
  throws: number;
  bullseyes: number;
  bulls: number;
  lastTier: BullUpTier | null;
  dartsThrown: number;
  status: "IN_PROGRESS" | "COMPLETE";
};

/**
 * Checkout Sequence ("Catch 40") state, derived by replaying `facts()`
 * (`foldCheckoutSequenceState`). `currentOutshot` is `null` once the last
 * outshot has been attempted. `remaining` is the open visit's walked score.
 * `attemptDart` counts darts used in the open attempt — a busted visit uses
 * all three. `lastAttemptPoints` is `null` until an attempt resolves.
 */
export type CheckoutSequenceState = {
  currentOutshot: number | null;
  remaining: number;
  attemptDart: number;
  points: number;
  checkouts: number;
  attempts: number;
  lastAttemptPoints: number | null;
  dartsInVisit: number;
  dartsThrown: number;
  status: "IN_PROGRESS" | "COMPLETE";
};

/**
 * Random Checkout state, derived by replaying `facts()`
 * (`foldRandomCheckoutState`). One attempt is one visit from `startScore`,
 * drawn from the run's seed; `remaining` is the open visit's walked score.
 * `attempts` counts judged attempts only — one open at expiry is not judged.
 * `lastAttempt` is `null` until an attempt resolves. The checkout rate is
 * derived by consumers, not held here.
 */
export type RandomCheckoutState = {
  startScore: number;
  remaining: number;
  dartsInVisit: number;
  checkouts: number;
  attempts: number;
  lastAttempt: "CHECKOUT" | "FAILED" | null;
  dartsThrown: number;
  status: "IN_PROGRESS" | "COMPLETE";
};

/**
 * Hit Count state, derived by replaying `facts()` (`foldHitCountState`).
 * `currentTarget`/`targetIndex` locate the target the next dart is thrown
 * at; `hitsPerTarget` follows the config's list and sums every pass.
 */
export type HitCountState = {
  currentTarget: HitCountTarget;
  targetIndex: number;
  dartsLeftOnTarget: number;
  hits: number;
  dartsThrown: number;
  hitsPerTarget: { target: HitCountTarget; hits: number }[];
  passes: number;
  status: "IN_PROGRESS" | "COMPLETE";
};

/** One SwitchBlade path slot: a treble, or the bull. */
export type SwitchbladeSlot =
  { kind: "TREBLE"; number: number } | { kind: "BULL" };

/**
 * SwitchBlade state, derived by replaying `facts()` (`foldSwitchbladeState`).
 * `currentSlot`/`slotIndex`/`round` locate the next dart; `roundTotals`
 * sums each round's board points over every pass.
 */
export type SwitchbladeState = {
  currentSlot: SwitchbladeSlot;
  slotIndex: number;
  round: number;
  total: number;
  roundTotals: number[];
  passes: number;
  hits: number;
  dartsThrown: number;
  status: "IN_PROGRESS" | "COMPLETE";
};

/**
 * Doubles Lock state, derived by replaying `facts()` (`foldDoublesLockState`).
 * `currentDouble`/`targetIndex` locate the next dart; `lastLock` is this
 * pass's checkpoint; `bonus` and `locks` sum over every pass; `dartsPerPass`
 * lists each completed pass's darts, `bestPassDarts` the fewest.
 */
export type DoublesLockState = {
  currentDouble: BoardTarget;
  targetIndex: number;
  lastLock: BoardTarget | null;
  bonus: number;
  locks: number;
  passes: number;
  dartsPerPass: number[];
  bestPassDarts: number | null;
  dartsThisPass: number;
  hits: number;
  dartsThrown: number;
  status: "IN_PROGRESS" | "COMPLETE";
};

/**
 * Halve-It state, derived by replaying `facts()` (`foldHalveItState`).
 * `currentTarget`/`targetIndex`/`round` locate the next visit; `total` is the
 * score after every halving; `hitsPerTarget` follows the path and sums every
 * pass.
 */
export type HalveItState = {
  currentTarget: TrackTarget;
  targetIndex: number;
  round: number;
  total: number;
  passes: number;
  halvings: number;
  hits: number;
  dartsThrown: number;
  hitsPerTarget: { target: TrackTarget; hits: number }[];
  status: "IN_PROGRESS" | "COMPLETE";
};

/**
 * Doubles Snakes & Ladders state, derived by replaying `facts()`
 * (`foldSnakesLaddersState`). `levelIndex` locates the next dart;
 * `highestLevelNumber` is 1-21; `finishes` is 1 once three bullseyes land in
 * one visit.
 */
export type SnakesLaddersState = {
  currentLevel: BoardTarget;
  levelIndex: number;
  highestLevel: BoardTarget;
  highestLevelNumber: number;
  rounds: number;
  finishes: number;
  hits: number;
  dartsThrown: number;
  status: "IN_PROGRESS" | "COMPLETE";
};
