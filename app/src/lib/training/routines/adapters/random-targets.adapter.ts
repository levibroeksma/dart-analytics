import { RandomTargetsEngine } from "@modules/training/exercises/random-targets.engine.module";
import { summariseRandomTargets } from "@modules/training/routines/routine-summary.module";
import { dartExerciseAdapter } from "./dart-exercise.adapter";

export const randomTargetsAdapter = dartExerciseAdapter({
  key: "RANDOM_TARGETS",
  headerLabel: "Random Targets",
  title: "Random Targets",
  panel: "random-targets",
  rulesetKey: "RANDOM_TARGETS_V1",
  slot: "randomTargetsEngine",
  engineClass: RandomTargetsEngine,
  summarise: (engine) => summariseRandomTargets(engine.state()),
});
