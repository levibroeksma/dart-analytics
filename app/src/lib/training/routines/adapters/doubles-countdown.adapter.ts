import { DoublesCountdownEngine } from "@modules/training/exercises/doubles-countdown.engine.module";
import { summariseDoublesCountdown } from "@modules/training/routines/routine-summary.module";
import { dartExerciseAdapter } from "./dart-exercise.adapter";

export const doublesCountdownAdapter = dartExerciseAdapter({
  key: "DOUBLES_COUNTDOWN",
  headerLabel: "420",
  title: "420",
  panel: "doubles-countdown",
  rulesetKey: "DOUBLES_COUNTDOWN_V1",
  slot: "doublesCountdownEngine",
  engineClass: DoublesCountdownEngine,
  summarise: (engine) => summariseDoublesCountdown(engine.state()),
});
