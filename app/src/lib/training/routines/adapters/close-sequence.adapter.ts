import { CloseSequenceEngine } from "@modules/training/exercises/close-sequence.engine.module";
import { summariseCloseSequence } from "@modules/training/routines/routine-summary.module";
import { dartExerciseAdapter } from "./dart-exercise.adapter";

export const closeSequenceAdapter = dartExerciseAdapter({
  key: "CLOSE_SEQUENCE",
  headerLabel: "Mikko's Megatrain",
  title: "Mikko's Megatrain",
  panel: "close-sequence",
  rulesetKey: "CLOSE_SEQUENCE_V1",
  slot: "closeSequenceEngine",
  engineClass: CloseSequenceEngine,
  summarise: (engine) => summariseCloseSequence(engine.state()),
});
