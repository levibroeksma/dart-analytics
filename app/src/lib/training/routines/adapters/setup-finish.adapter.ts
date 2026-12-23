import { SetupFinishEngine } from "@modules/training/exercises/setup-finish.engine.module";
import { summariseSetupFinish } from "@modules/training/routines/routine-summary.module";
import { dartExerciseAdapter } from "./dart-exercise.adapter";

export const setupFinishAdapter = dartExerciseAdapter({
  key: "SETUP_FINISH",
  headerLabel: "Frustration",
  title: "Frustration",
  panel: "setup-finish",
  rulesetKey: "SETUP_FINISH_V1",
  slot: "setupFinishEngine",
  engineClass: SetupFinishEngine,
  summarise: (engine) => summariseSetupFinish(engine.state()),
});
