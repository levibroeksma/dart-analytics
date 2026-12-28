import { currentStepMethods } from "./current-step";
import { routineHeaderMethods } from "./header";
import { openRoutineMethods } from "./open-routine";
import { pauseStateMethods } from "./pause-state";
import { routineReadyMethods } from "./ready";
import { routineEndMethods } from "./routine-end";
import { sessionClockMethods } from "./session-clock";
import { stepFactsMethods } from "./step-facts";
import { stepFinishMethods } from "./step-finish";
import { stepStartMethods } from "./step-start";
import { stepTimerMethods } from "./step-timers";
import { warmUpMethods } from "./warm-up";

/** The routine's course from its first step to its last, whatever each step plays. */
export const routineFlowMethods = {
  ...openRoutineMethods,
  ...routineReadyMethods,
  ...currentStepMethods,
  ...routineHeaderMethods,
  ...pauseStateMethods,
  ...stepStartMethods,
  ...sessionClockMethods,
  ...stepTimerMethods,
  ...warmUpMethods,
  ...stepFactsMethods,
  ...stepFinishMethods,
  ...routineEndMethods,
};
