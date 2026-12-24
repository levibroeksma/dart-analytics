import { ExactTotalEngine } from "@modules/training/exercises/exact-total.engine.module";
import { summariseExactTotal } from "@modules/training/routines/routine-summary.module";
import { dartExerciseAdapter } from "./dart-exercise.adapter";

export const exactTotalAdapter = dartExerciseAdapter({
  key: "EXACT_TOTAL",
  headerLabel: "Nine Dart Century",
  title: "Nine Dart Century",
  panel: "exact-total",
  rulesetKey: "EXACT_TOTAL_V1",
  slot: "exactTotalEngine",
  engineClass: ExactTotalEngine,
  summarise: (engine) => summariseExactTotal(engine.state()),
});
