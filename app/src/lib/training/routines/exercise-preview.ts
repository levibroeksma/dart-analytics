import { dartLabel } from "@modules/stats/sections/checkout-path.module";
import type {
  DartFact,
  RandomTarget,
  TrackTarget,
  TurnFact,
} from "@modules/types";
import type { PreviewSegment } from "@lib/types";
import {
  targetScoringPoints,
  targetScoringTargetLabel,
} from "@modules/training/exercises/target-scoring.engine.module";
import { boardTargetLabel } from "@modules/game/board-progression.module";
import { switchbladeRoundSlots } from "@modules/training/exercises/switchblade.engine.module";
import { isSingleOf } from "@modules/training/exercises/halving-doubles.engine.module";
import { HALVE_IT_PATH } from "@modules/training/exercises/halve-it.engine.module";
import { JDC_CHALLENGE_VISITS } from "@modules/training/exercises/jdc-challenge.engine.module";
import { drawVisitTargets } from "@modules/training/exercises/random-targets.engine.module";
import { anyRingEitherBull, zoneBucketOf } from "@modules/game/track-policies";
import type {
  DoublePatternConfigData,
  RandomTargetsConfigData,
  SwitchingChainConfigData,
  SwitchingConfigData,
} from "@lib/types";
import type {
  DartJudgement,
  ExerciseEngineSlots,
  ExercisePreviewFamily,
  VisitLabelInput,
} from "./types";

type Captions = (string | undefined)[];

const ENGINE_FAMILIES: readonly [
  keyof ExerciseEngineSlots,
  ExercisePreviewFamily,
][] = [
  ["switchingEngine", "switching"],
  ["doublePatternEngine", "doublePattern"],
  ["targetScoringEngine", "targetScoring"],
  ["switchingChainEngine", "switchingChain"],
  ["scoreThresholdEngine", "freeAim"],
  ["checkoutSequenceEngine", "freeAim"],
  ["randomCheckoutEngine", "freeAim"],
  ["bullseyeCheckoutEngine", "bullseye"],
  ["hitCountEngine", "hitCount"],
  ["switchbladeEngine", "switchblade"],
  ["doublesLockEngine", "doublesLock"],
  ["halveItEngine", "halveIt"],
  ["snakesLaddersEngine", "hitCount"],
  ["visitPathEngine", "hitCount"],
  ["doublesCountdownEngine", "hitCount"],
  ["marksToCloseEngine", "marks"],
  ["bullRunEngine", "marks"],
  ["checkoutPyramidEngine", "freeAim"],
  ["setupFinishEngine", "setupFinish"],
  ["halvingDoublesEngine", "halvingDoubles"],
  ["checkoutTiersEngine", "freeAim"],
  ["jdcChallengeEngine", "jdcChallenge"],
  ["closeSequenceEngine", "hitCount"],
  ["exactTotalEngine", "freeAim"],
  ["cricketNumbersEngine", "marks"],
  ["doubleDownEngine", "freeAim"],
  ["randomTargetsEngine", "randomTargets"],
];

/** The preview family of whichever exercise engine is open, or null. */
export function exerciseFamily(
  engines: ExerciseEngineSlots,
): ExercisePreviewFamily | null {
  return ENGINE_FAMILIES.find(([slot]) => engines[slot] !== null)?.[1] ?? null;
}

function judgeOnTarget(dart: DartFact): DartJudgement {
  return dart.hitTargetNumber === dart.intendedTargetNumber ? "hit" : "miss";
}

function judgeDouble(dart: DartFact): DartJudgement {
  return judgeOnTarget(dart) === "hit" && dart.hitZoneKey === "DOUBLE"
    ? "hit"
    : "miss";
}

function judgeTargetScoring(dart: DartFact): DartJudgement {
  const scored =
    dart.intendedTargetNumber !== null &&
    targetScoringPoints(dart.intendedTargetNumber, dart) !== null;
  return scored ? "hit" : "miss";
}

function judgeFreeAim(dart: DartFact): DartJudgement {
  return dart.hitTargetNumber !== null ? "value" : "miss";
}

function judgeIntendedBed(dart: DartFact): DartJudgement {
  return dart.hitTargetNumber === dart.intendedTargetNumber &&
    dart.hitZoneKey === dart.intendedZoneKey
    ? "hit"
    : "miss";
}

/** The intended bed hits, a single in either single ring. */
function judgeDrawnBed(dart: DartFact): DartJudgement {
  const bed = zoneBucketOf(dart.hitZoneKey) ?? dart.hitZoneKey;
  return judgeIntendedBed({ ...dart, hitZoneKey: bed });
}

function judgeSetupThenBed(dart: DartFact): DartJudgement {
  return dart.intendedZoneKey === null
    ? judgeFreeAim(dart)
    : judgeIntendedBed(dart);
}

/** A Shanghai number (no zone aimed at) hits in any ring, a double only in its bed. */
function judgeNumberOrBed(dart: DartFact): DartJudgement {
  return dart.intendedZoneKey === null
    ? judgeOnTarget(dart)
    : judgeIntendedBed(dart);
}

/** The aimed double hits; its single is a value while it leaves an even score. */
function judgeHalvingDouble(dart: DartFact): DartJudgement {
  const aimed = dart.intendedTargetNumber ?? 0;
  return aimed % 2 === 0 && isSingleOf(aimed, dart)
    ? "value"
    : judgeIntendedBed(dart);
}

function halveItRoundTarget(visitIndex: number): TrackTarget {
  return HALVE_IT_PATH[visitIndex % HALVE_IT_PATH.length];
}

function judgeHalveIt(dart: DartFact, visitIndex: number): DartJudgement {
  return anyRingEitherBull(halveItRoundTarget(visitIndex), dart)
    ? "hit"
    : "miss";
}

const JUDGES: Record<
  ExercisePreviewFamily,
  (dart: DartFact, visitIndex: number) => DartJudgement
> = {
  switching: judgeOnTarget,
  doublePattern: judgeDouble,
  targetScoring: judgeTargetScoring,
  switchingChain: judgeTargetScoring,
  freeAim: judgeFreeAim,
  bullseye: judgeSetupThenBed,
  setupFinish: judgeSetupThenBed,
  halvingDoubles: judgeHalvingDouble,
  hitCount: judgeIntendedBed,
  switchblade: judgeOnTarget,
  doublesLock: judgeDouble,
  halveIt: judgeHalveIt,
  marks: judgeOnTarget,
  jdcChallenge: judgeNumberOrBed,
  randomTargets: judgeDrawnBed,
};

/**
 * Hit, miss or free-aim value for one dart. Each dart carries the target it
 * was thrown at, so no config lookup is needed; Double Pattern additionally
 * requires the double, Target Scoring and Switching Chain share their ring
 * rule (a double is a miss), free-aim exercises have no target (a dart on the
 * board is a value), and Bullseye Checkouts and Frustration judge setup darts
 * as free aim and the finishing dart as a hit only on its bed. Hit Count
 * and Mikko's Megatrain count only the intended bed. SwitchBlade judges on the number, any ring.
 * Doubles Lock judges the intended double only. Halve-It judges against the
 * round's own target (any ring, either bull, or the zone). A1 Routine and
 * Bullseye 500 judge on the number (any bed; 25 for either bull). Halving
 * Doubles judges the aimed double, a single that leaves an even score a value.
 * JDC Challenge judges its numbers in any ring and its doubles in the bed.
 * Random Targets judges the drawn bed, a single in either single ring.
 */
export function judgeDart(
  family: ExercisePreviewFamily,
  dart: DartFact,
  visitIndex = 0,
): DartJudgement {
  return JUDGES[family](dart, visitIndex);
}

function noCaptions(): Captions {
  return [undefined, undefined, undefined];
}

function switchingCaptions(input: VisitLabelInput): Captions {
  const config = input.config as SwitchingConfigData | null;
  return config?.targets.map(String) ?? noCaptions();
}

function doublePatternCaptions(input: VisitLabelInput): Captions {
  const patterns = (input.config as DoublePatternConfigData | null)?.patterns;
  if (!patterns?.length) return noCaptions();
  return patterns[input.visitIndex % patterns.length].map((n) => `D${n}`);
}

function targetScoringCaptions(input: VisitLabelInput): Captions {
  if (input.currentTargetNumber === undefined) return noCaptions();
  const label = targetScoringTargetLabel(input.currentTargetNumber);
  return [label, label, label];
}

function switchingChainCaptions(input: VisitLabelInput): Captions {
  const config = input.config as SwitchingChainConfigData | null;
  if (!config) return noCaptions();
  const start = input.targetIndex - input.dartsInOpenVisit;
  return cycleFrom(config.targets, start, 3).map(targetScoringTargetLabel);
}

function hitCountCaptions(input: VisitLabelInput): Captions {
  const label = input.currentTargetLabel;
  return label === undefined ? noCaptions() : [label, label, label];
}

function setupFinishCaptions(input: VisitLabelInput): Captions {
  return [undefined, undefined, input.currentTargetLabel];
}

function switchbladeCaptions(input: VisitLabelInput): Captions {
  return switchbladeRoundSlots(input.visitIndex).map(boardTargetLabel);
}

function jdcChallengeCaptions(input: VisitLabelInput): Captions {
  return JDC_CHALLENGE_VISITS[input.visitIndex].map(boardTargetLabel);
}

/** A drawn target's label, the outer bull as "25". */
export function randomTargetLabel(target: RandomTarget): string {
  return target.kind === "OUTER_BULL" ? "25" : boardTargetLabel(target);
}

function randomTargetsCaptions(input: VisitLabelInput): Captions {
  const config = input.config as RandomTargetsConfigData | null;
  if (!config) return noCaptions();
  return drawVisitTargets(config, input.visitIndex).map(randomTargetLabel);
}

function halveItCaptions(input: VisitLabelInput): Captions {
  const label = boardTargetLabel(halveItRoundTarget(input.visitIndex));
  return [label, label, label];
}

const CAPTIONS: Partial<
  Record<ExercisePreviewFamily, (input: VisitLabelInput) => Captions>
> = {
  switching: switchingCaptions,
  doublePattern: doublePatternCaptions,
  targetScoring: targetScoringCaptions,
  switchingChain: switchingChainCaptions,
  hitCount: hitCountCaptions,
  switchblade: switchbladeCaptions,
  doublesLock: hitCountCaptions,
  halveIt: halveItCaptions,
  marks: hitCountCaptions,
  setupFinish: setupFinishCaptions,
  halvingDoubles: hitCountCaptions,
  jdcChallenge: jdcChallengeCaptions,
  randomTargets: randomTargetsCaptions,
};

/**
 * One caption per dart slot of the latest visit: the target that slot is
 * thrown at, or `undefined` where the exercise has none (the slot then reads
 * as its dart number).
 */
export function visitLabelsFor(
  family: ExercisePreviewFamily | null,
  input: VisitLabelInput,
): Captions {
  const captions = family ? CAPTIONS[family] : undefined;
  return captions ? captions(input) : noCaptions();
}

/** Most slots or chips one row of the 390px play column fits (D457). */
const WINDOW_SIZE = 6;

/**
 * The `WINDOW_SIZE`-item page of `items` that holds index `focus` (clamped
 * into the list); a list that fits is returned whole. Pages, rather than a
 * sliding window, keep each slot in place until its page is done.
 */
export function windowPage<T>(items: readonly T[], focus: number): T[] {
  const last = Math.max(items.length - 1, 0);
  const index = Math.min(Math.max(focus, 0), last);
  const start = Math.floor(index / WINDOW_SIZE) * WINDOW_SIZE;
  return items.slice(start, start + WINDOW_SIZE);
}

/**
 * Row budget for `chipPage()`: a chip costs twice its length plus a separator,
 * at about 3.9px a unit, and a row holds `CHIP_ROW_BUDGET`: the 180px score
 * column of `ExercisePanelShell` on a 390px phone, less the pill's padding.
 */
const CHIP_ROW_BUDGET = 45;
const CHIP_SEPARATOR_COST = 5;

/**
 * The page of chip `labels` holding index `focus` (clamped into the list),
 * and the focus chip's position in it. A page closes at `maxChips` chips or
 * when the next label would overflow the row, so a wide label (`Any double`)
 * starts the next page instead of spilling out of the column. Five
 * two-character labels fit a page, or four of three characters.
 */
export function chipPage(
  labels: readonly string[],
  focus: number,
  maxChips = WINDOW_SIZE,
): { chips: string[]; index: number } {
  const target = Math.min(Math.max(focus, 0), Math.max(labels.length - 1, 0));
  let start = 0;
  let cost = 0;
  for (const [position, label] of labels.entries()) {
    const labelCost = label.length * 2 + CHIP_SEPARATOR_COST;
    const overflows =
      position - start >= maxChips || cost + labelCost > CHIP_ROW_BUDGET;
    if (position > start && overflows) {
      if (position > target) return page(labels, start, position, target);
      start = position;
      cost = 0;
    }
    cost += labelCost;
  }
  return page(labels, start, labels.length, target);
}

function page(
  labels: readonly string[],
  start: number,
  end: number,
  target: number,
): { chips: string[]; index: number } {
  return { chips: labels.slice(start, end), index: target - start };
}

/** Where index `focus` sits within its `windowPage()` page. */
export function windowIndex(focus: number): number {
  return Math.max(focus, 0) % WINDOW_SIZE;
}

/** `length` items of `items` from `start`, wrapping both ways. */
export function cycleFrom<T>(
  items: readonly T[],
  start: number,
  length: number,
): T[] {
  const size = items.length;
  return Array.from(
    { length },
    (_, i) => items[(((start + i) % size) + size) % size],
  );
}

/**
 * The exercise visit preview: the latest visit's darts, one slot per dart
 * that visit throws. A landed dart is captioned with its zone (`T20`, `25`)
 * unless it missed; an empty slot with the target it will be thrown at. A
 * finished visit stays on screen until the next dart opens a new one. A visit
 * longer than one row shows only the page holding the next (or last) dart.
 * With `captionHits` a hit keeps its slot's caption (`S3`, not `3`).
 */
export function visitPreview(input: {
  turns: readonly TurnFact[];
  visitLabels: (visitIndex: number) => readonly (string | undefined)[];
  judge: (dart: DartFact, index: number, visitIndex: number) => DartJudgement;
  captionHits?: boolean;
}): PreviewSegment[] {
  const visitIndex = Math.max(input.turns.length - 1, 0);
  const darts = input.turns.at(-1)?.darts ?? [];
  const segments = input
    .visitLabels(visitIndex)
    .map((label, index): PreviewSegment => {
      const dart = darts[index];
      if (!dart) return { status: "empty", label };
      const status = input.judge(dart, index, visitIndex);
      if (status === "miss") return { status };
      const caption = input.captionHits ? label : undefined;
      return { status, label: caption ?? dartLabel(dart) };
    });
  return windowPage(segments, darts.length);
}

/** Bull Up's one-slot preview: the throw about to be made. */
export function bullUpPreview(throws: number): PreviewSegment[] {
  return [{ status: "empty", label: `THROW ${throws + 1}` }];
}
