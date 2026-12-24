import { CricketNumbersEngine } from "@modules/training/exercises/cricket-numbers.engine.module";
import { summariseCricketNumbers } from "@modules/training/routines/routine-summary.module";
import { dartExerciseAdapter } from "./dart-exercise.adapter";

export const cricketNumbersAdapter = dartExerciseAdapter({
  key: "CRICKET_NUMBERS",
  headerLabel: "Cricket Numbers",
  title: "Cricket Numbers",
  panel: "cricket-numbers",
  rulesetKey: "CRICKET_NUMBERS_V1",
  slot: "cricketNumbersEngine",
  engineClass: CricketNumbersEngine,
  summarise: (engine) => summariseCricketNumbers(engine.state()),
});
