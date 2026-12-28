import { markersForTurns } from "@lib/game/board-input.data";
import type { DartFact } from "@modules/types";
import type {
  BoardMarker,
  DartJudgement,
  PreviewSegment,
  RoutinePlayContext,
} from "@lib/types";
import {
  bullUpPreview,
  exerciseFamily,
  judgeDart,
  visitLabelsFor,
  visitPreview,
} from "../exercise-preview";

/** Context getters that label an engine's current target, tried in order. */
const TARGET_LABEL_GETTERS = [
  "hitCountTargetLabel",
  "doublesLockTargetLabel",
  "snakesLaddersTargetLabel",
  "marksToCloseTargetLabel",
  "bullRunTargetLabel",
  "setupFinishTargetLabel",
  "halvingDoublesTargetLabel",
  "closeSequenceTargetLabel",
  "cricketNumbersTargetLabel",
] as const;

/** The board markers and preview slots of the latest visit. */
export const visitPreviewMethods = {
  visitMarkers(this: RoutinePlayContext): BoardMarker[] {
    const turns = this.activeDartEngine()?.facts().turns ?? [];
    if (turns.at(-1)?.clientKey === this.hiddenTurnKey) return [];
    return markersForTurns(turns);
  },

  /**
   * The latest visit's darts as labelled preview slots. Bull Up Practice
   * shows only the throw about to be made; every other exercise shows one
   * slot per dart of the visit, judged by `judgeExerciseDart()` and
   * captioned by `exerciseVisitLabels()`.
   */
  previewSegments(this: RoutinePlayContext): PreviewSegment[] {
    if (this.bullUpEngine)
      return bullUpPreview(this.bullUpEngine.state().throws);
    const turns = this.activeDartEngine()?.facts().turns ?? [];
    return visitPreview({
      turns,
      visitLabels: (visitIndex) => this.exerciseVisitLabels(visitIndex),
      judge: (dart, _index, visitIndex) =>
        this.judgeExerciseDart(dart, visitIndex),
      captionHits: this.randomTargetsEngine !== null,
    });
  },

  /** Hit, miss or free-aim value for one dart (`judgeDart()`). */
  judgeExerciseDart(
    this: RoutinePlayContext,
    dart: DartFact,
    visitIndex = 0,
  ): DartJudgement {
    return judgeDart(exerciseFamily(this) ?? "switching", dart, visitIndex);
  },

  /** One caption per dart slot of the latest visit (`visitLabelsFor()`). */
  exerciseVisitLabels(
    this: RoutinePlayContext,
    visitIndex: number,
  ): (string | undefined)[] {
    const progress = (
      this.targetScoringEngine ?? this.switchingChainEngine
    )?.state();
    return visitLabelsFor(exerciseFamily(this), {
      config: this.stepConfiguration,
      visitIndex,
      currentTargetNumber: progress?.currentTargetNumber,
      currentTargetLabel: TARGET_LABEL_GETTERS.map((getter) =>
        this[getter](),
      ).find(Boolean),
      targetIndex: progress?.targetIndex ?? 0,
      dartsInOpenVisit:
        this.activeDartEngine()?.facts().turns.at(-1)?.darts.length ?? 0,
    });
  },
};
