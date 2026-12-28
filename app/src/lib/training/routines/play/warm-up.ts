import {
  dartboardDimPath,
  dartboardHighlightPath,
  sectionRingPaths,
} from "@lib/game/board/board-highlight.module";
import { targetScoringTargetLabel } from "@modules/training/exercises/target-scoring.engine.module";
import { resolveWarmUpPhaseDurations } from "@modules/training/exercises/warm-up.engine.module";
import type {
  RoutinePlayContext,
  SectionRingPaths,
  WarmUpEngineInput,
  WarmUpSectionView,
} from "@lib/types";
import { clock } from "../ready-gate";

/** Warm-Up ring radius: clears the 220mm board face inside `SectionRing`. */
const WARM_UP_RING_RADIUS_MM = 232;

/** The targets of the section in play; none while no warm-up runs. */
const sectionTargets = (ctx: RoutinePlayContext) =>
  ctx.warmUpEngine?.state().targets ?? [];

/** The warm-up step: its elapsed time, its sections and its board. */
export const warmUpMethods = {
  formattedWarmUpElapsed(this: RoutinePlayContext): string {
    return clock(this.warmUpElapsedSeconds);
  },

  warmUpSection(this: RoutinePlayContext): WarmUpSectionView {
    const state = this.warmUpEngine?.state();
    const configuration = this.warmUpConfiguration as WarmUpEngineInput | null;
    if (!state || !configuration) {
      return { name: "", position: "", targets: "", next: "", remaining: "" };
    }
    const endsAt = resolveWarmUpPhaseDurations(configuration)
      .slice(0, state.phaseIndex + 1)
      .reduce((sum, seconds) => sum + seconds, 0);
    return {
      name: state.phaseName,
      position: `SECTION ${state.phaseIndex + 1} OF ${state.phaseCount}`,
      targets: state.targets
        .map((target) => targetScoringTargetLabel(target).toUpperCase())
        .join(" "),
      next: configuration.phases[state.phaseIndex + 1]?.name ?? "Done",
      remaining: clock(Math.max(0, endsAt - this.warmUpElapsedSeconds)),
    };
  },

  warmUpHighlightPath(this: RoutinePlayContext): string {
    return dartboardHighlightPath(sectionTargets(this));
  },

  warmUpDimPath(this: RoutinePlayContext): string {
    return dartboardDimPath(sectionTargets(this));
  },

  warmUpRing(this: RoutinePlayContext): SectionRingPaths {
    const configuration = this.warmUpConfiguration as WarmUpEngineInput | null;
    if (!configuration) return { track: "", fill: "" };
    return sectionRingPaths(
      resolveWarmUpPhaseDurations(configuration),
      this.warmUpElapsedSeconds,
      WARM_UP_RING_RADIUS_MM,
    );
  },

  warmUpRingTrack(this: RoutinePlayContext): string {
    return this.warmUpRing().track;
  },

  warmUpRingFill(this: RoutinePlayContext): string {
    return this.warmUpRing().fill;
  },
};
