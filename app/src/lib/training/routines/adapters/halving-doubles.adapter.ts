import { HalvingDoublesEngine } from "@modules/training/exercises/halving-doubles.engine.module";
import { summariseHalvingDoubles } from "@modules/training/routines/routine-summary.module";
import { dartExerciseAdapter } from "./dart-exercise.adapter";

export const halvingDoublesAdapter = dartExerciseAdapter({
  key: "HALVING_DOUBLES",
  headerLabel: "Halving Doubles",
  title: "Halving Doubles",
  panel: "halving-doubles",
  rulesetKey: "HALVING_DOUBLES_V1",
  slot: "halvingDoublesEngine",
  engineClass: HalvingDoublesEngine,
  summarise: (engine) => summariseHalvingDoubles(engine.state()),
});
