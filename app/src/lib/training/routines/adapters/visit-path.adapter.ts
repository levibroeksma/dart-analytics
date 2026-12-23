import { VisitPathEngine } from "@modules/training/exercises/visit-path.engine.module";
import { summariseVisitPath } from "@modules/training/routines/routine-summary.module";
import { dartExerciseAdapter } from "./dart-exercise.adapter";

export const visitPathAdapter = dartExerciseAdapter({
  key: "VISIT_PATH",
  headerLabel: "170 practice",
  title: "170 Practice",
  panel: "visit-path",
  rulesetKey: "VISIT_PATH_V1",
  slot: "visitPathEngine",
  engineClass: VisitPathEngine,
  summarise: (engine) => summariseVisitPath(engine.state()),
});
