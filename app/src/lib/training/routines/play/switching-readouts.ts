import type {
  DoublePatternConfigData,
  RoutinePlayContext,
  SwitchingChainConfigData,
  SwitchingConfigData,
} from "@lib/types";
import { targetScoringTargetLabel } from "@modules/training/exercises/target-scoring.engine.module";
import {
  randomTargetLabel,
  windowIndex,
  windowPage,
} from "../exercise-preview";
import {
  countReadouts,
  pathChipReadouts,
  rateReadouts,
  stateReadouts,
} from "./readouts";

/** The target sequences read from the step's configuration, so they show before the first dart. */
const sequences = {
  /** The Switching step's targets, in throw order, paged around the current one (`windowPage`). */
  switchingSequence(this: RoutinePlayContext): string {
    const config = this.stepConfiguration as SwitchingConfigData | null;
    if (!config) return "";
    const index = this.switchingEngine?.state().targetIndex ?? 0;
    return windowPage(config.targets, index).map(String).join(" ");
  },

  /** The doubles of Double Pattern's current pattern. */
  doublePatternSequence(this: RoutinePlayContext): string {
    const config = this.stepConfiguration as DoublePatternConfigData | null;
    const index = this.doublePatternEngine?.state().patternIndex ?? 0;
    return config?.patterns[index]?.map((n) => `D${n}`).join(" ") ?? "";
  },

  /** Switching Chain's targets, in sequence order. */
  switchingChainSequence(this: RoutinePlayContext): string {
    const config = this.stepConfiguration as SwitchingChainConfigData | null;
    return config?.targets.map(targetScoringTargetLabel).join(" ") ?? "";
  },
};

/** Panel readouts of the exercises that switch between targets or chain hits on them. */
export const switchingReadouts = {
  ...sequences,

  ...countReadouts("switchingEngine", { switchingPoints: "totalPoints" }),
  ...stateReadouts("switchingEngine", "", {
    switchingTargetLabel: (state) => String(state.currentTargetNumber),
  }),
  /** The current target's chip within `switchingSequence()`'s page. */
  ...stateReadouts("switchingEngine", windowIndex(0), {
    switchingChipIndex: (state) => windowIndex(state.targetIndex),
  }),

  ...countReadouts("doublePatternEngine", {
    doublePatternPoints: "totalPoints",
    doublePatternChipIndex: "targetWithinPattern",
  }),
  ...stateReadouts("doublePatternEngine", "", {
    doublePatternLabel: (state) => `D${state.currentDoubleNumber}`,
  }),

  ...countReadouts("targetScoringEngine", {
    targetScoringChain: "currentChain",
    targetScoringBestChain: "bestChain",
  }),
  ...stateReadouts("targetScoringEngine", "", {
    targetScoringTargetLabel: (state) =>
      targetScoringTargetLabel(state.currentTargetNumber),
  }),
  ...stateReadouts("targetScoringEngine", null as number | null, {
    targetScoringMarkToBeat: (state) => state.markToBeat,
  }),

  ...countReadouts("switchingChainEngine", {
    switchingChainChain: "currentChain",
    switchingChainChipIndex: "targetIndex",
    switchingChainBestChain: "bestChain",
  }),
  ...stateReadouts("switchingChainEngine", "", {
    switchingChainTargetLabel: (state) =>
      targetScoringTargetLabel(state.currentTargetNumber),
  }),
  ...stateReadouts("switchingChainEngine", null as number | null, {
    switchingChainMarkToBeat: (state) => state.markToBeat,
  }),

  /** The bed the next dart goes at, "T13", "S3", "25" or "BULL". */
  ...stateReadouts("randomTargetsEngine", "", {
    randomTargetsTargetLabel: (state) =>
      randomTargetLabel(state.targets[state.targetIndex]),
  }),
  ...countReadouts("randomTargetsEngine", {
    randomTargetsHits: "hits",
    randomTargetsPerfect: "perfectVisits",
  }),
  ...rateReadouts("randomTargetsEngine", {
    randomTargetsRate: ["hits", "dartsThrown"],
  }),
  ...pathChipReadouts(
    "randomTargets",
    (ctx) =>
      ctx.randomTargetsEngine?.state().targets.map(randomTargetLabel) ?? [],
    (ctx) => ctx.randomTargetsEngine?.state().targetIndex ?? 0,
  ),
};
