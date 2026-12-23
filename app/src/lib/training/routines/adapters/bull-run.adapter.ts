import { BullRunEngine } from "@modules/training/exercises/bull-run.engine.module";
import { summariseBullRun } from "@modules/training/routines/routine-summary.module";
import { dartExerciseAdapter } from "./dart-exercise.adapter";

export const bullRunAdapter = dartExerciseAdapter({
  key: "BULL_RUN",
  headerLabel: "Bullseye 500",
  title: "Bullseye 500",
  panel: "bull-run",
  rulesetKey: "BULL_RUN_V1",
  slot: "bullRunEngine",
  engineClass: BullRunEngine,
  summarise: (engine) => summariseBullRun(engine.state()),
});
