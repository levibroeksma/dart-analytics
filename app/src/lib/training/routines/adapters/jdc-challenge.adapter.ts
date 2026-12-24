import { JdcChallengeEngine } from "@modules/training/exercises/jdc-challenge.engine.module";
import { summariseJdcChallenge } from "@modules/training/routines/routine-summary.module";
import { dartExerciseAdapter } from "./dart-exercise.adapter";

export const jdcChallengeAdapter = dartExerciseAdapter({
  key: "JDC_CHALLENGE",
  headerLabel: "JDC Challenge",
  title: "JDC Challenge",
  panel: "jdc-challenge",
  rulesetKey: "JDC_CHALLENGE_V1",
  slot: "jdcChallengeEngine",
  engineClass: JdcChallengeEngine,
  summarise: (engine) => summariseJdcChallenge(engine.state()),
});
