import { DoubleDownEngine } from "@modules/training/exercises/double-down.engine.module";
import { summariseDoubleDown } from "@modules/training/routines/routine-summary.module";
import { dartExerciseAdapter } from "./dart-exercise.adapter";

export const doubleDownAdapter = dartExerciseAdapter({
  key: "DOUBLE_DOWN",
  headerLabel: "Double Down",
  title: "Double Down",
  panel: "double-down",
  rulesetKey: "DOUBLE_DOWN_V1",
  slot: "doubleDownEngine",
  engineClass: DoubleDownEngine,
  summarise: (engine) => summariseDoubleDown(engine.state()),
});
