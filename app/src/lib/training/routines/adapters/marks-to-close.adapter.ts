import { MarksToCloseEngine } from "@modules/training/exercises/marks-to-close.engine.module";
import { summariseMarksToClose } from "@modules/training/routines/routine-summary.module";
import { dartExerciseAdapter } from "./dart-exercise.adapter";

export const marksToCloseAdapter = dartExerciseAdapter({
  key: "MARKS_TO_CLOSE",
  headerLabel: "A1 Routine",
  title: "A1 Routine",
  panel: "marks-to-close",
  rulesetKey: "MARKS_TO_CLOSE_V1",
  slot: "marksToCloseEngine",
  engineClass: MarksToCloseEngine,
  summarise: (engine) => summariseMarksToClose(engine.state()),
});
